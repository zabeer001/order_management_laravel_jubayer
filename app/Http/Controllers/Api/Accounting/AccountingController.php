<?php

namespace App\Http\Controllers\Api\Accounting;

use App\Http\Controllers\Controller;
use App\Services\Accounting\AccountingService;
use App\Services\Accounting\GeneralLedgerService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

class AccountingController extends Controller
{
    public function __construct(private AccountingService $accounting, private GeneralLedgerService $ledger)
    {
        $this->middleware(['auth:api', 'active_account']);
    }

    private function rulesForLines(bool $expense): array
    {
        return [
            'lines' => ['required', 'array', 'min:1', 'max:200'],
            'lines.*.item_id' => ['nullable', 'integer', 'exists:accounting_items,id'],
            'lines.*.head_id' => [$expense ? 'required' : 'nullable', 'integer', 'exists:accounting_heads,id'],
            'lines.*.description' => ['nullable', 'string', 'max:255'],
            'lines.*.quantity' => ['required', 'numeric', 'decimal:0,4', 'gt:0', 'max:999999999'],
            'lines.*.rate' => ['required', 'numeric', 'decimal:0,2', 'gt:0', 'max:999999999'],
        ];
    }

    private function filters(Request $request): array
    {
        return $request->validate([
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
            'supplier_id' => ['nullable', 'integer', 'exists:suppliers,id'],
            'account_id' => ['nullable', 'integer', 'exists:ledger_accounts,id'],
            'status' => ['nullable', Rule::in(['open', 'settled', 'unpaid', 'partially_paid', 'paid', 'pending', 'cleared', 'cancelled', 'billed'])],
            'year' => ['nullable', 'integer', 'between:2000,2100'],
            'month' => ['nullable', 'integer', 'between:1,12'],
            'page' => ['nullable', 'integer', 'min:1'],
            'search' => ['nullable', 'string', 'max:100'],
        ]);
    }

    public function bootstrap()
    {
        $bills = DB::table('accounting_documents')->where('type', 'bill')->get()->map(fn ($d) => $this->accounting->document($d->id));
        $advances = DB::table('accounting_payments')->where('kind', 'advance')->where('status', 'cleared')->get()->map(function ($p) {
            $p->available = AccountingService::money($this->accounting->available($p->id));

            return $p;
        });

        return response()->json(['data' => [
            'accounts' => DB::table('ledger_accounts')->orderBy('code')->get(),
            'items' => DB::table('accounting_items')->orderBy('name')->get(),
            'heads' => DB::table('accounting_heads')->orderBy('id')->get(),
            'suppliers' => DB::table('suppliers')->orderBy('company_name')->get(['id', 'company_name']),
            'purchase_orders' => DB::table('accounting_documents')->where('type', 'purchase_order')->get(),
            'bills' => $bills, 'advances' => $advances,
        ]]);
    }

    public function catalog(Request $request, string $catalog)
    {
        abort_unless(in_array($catalog, ['items', 'heads']), 404);
        $filters = $this->filters($request);

        return response()->json(['data' => DB::table('accounting_'.$catalog)
            ->when($filters['search'] ?? null, fn ($q, $search) => $q->where('name', 'like', '%'.$search.'%'))
            ->orderBy('id')->paginate(25)]);
    }

    public function saveCatalog(Request $request, string $catalog, ?int $id = null)
    {
        abort_unless(in_array($catalog, ['items', 'heads']), 404);
        $table = 'accounting_'.$catalog;
        if ($id) {
            abort_unless(DB::table($table)->where('id', $id)->exists(), 404);
        }
        $rules = ['name' => ['required', 'string', 'max:255']];
        if ($catalog === 'items') {
            $rules += ['code' => ['required', 'string', 'max:100', Rule::unique($table)->ignore($id)],
                'category' => ['required', 'string', 'max:100'], 'unit' => ['required', 'string', 'max:50']];
        } else {
            $rules['name'][] = Rule::unique($table)->ignore($id);
            $rules['group'] = ['required', Rule::in(['raw_material', 'factory_overhead', 'administration'])];
        }
        $data = $request->validate($rules);
        DB::transaction(function () use ($table, $catalog, $id, $data) {
            if ($id) {
                $old = DB::table($table)->where('id', $id)->lockForUpdate()->first();
                if ($catalog === 'heads' && (DB::table('accounting_lines')->where('head_id', $id)->exists()
                    || DB::table('ledger_entries')->whereIn('account_id', DB::table('ledger_accounts')->where('head_id', $id)->select('id'))->exists())) {
                    $this->accounting->check($old->group === $data['group'], 'group', 'A used expense head cannot change reporting group.');
                }
                DB::table($table)->where('id', $id)->update($data + ['updated_at' => now()]);
            } else {
                $id = DB::table($table)->insertGetId($data + ['created_at' => now(), 'updated_at' => now()]);
            }
            if ($catalog === 'heads') {
                $accountId = $this->ledger->headAccount($id);
                DB::table('ledger_accounts')->where('id', $accountId)->update(['name' => $data['name'], 'reporting_group' => $data['group'], 'updated_at' => now()]);
            }
        });

        return response()->json(['message' => 'Saved.'], $id ? 200 : 201);
    }

    public function documents(Request $request, string $type)
    {
        abort_unless(in_array($type, ['purchase_order', 'bill', 'iou']), 404);
        $f = $this->filters($request);
        $rows = DB::table('accounting_documents')->where('type', $type)
            ->when($f['from'] ?? null, fn ($q, $v) => $q->where('date', '>=', $v))
            ->when($f['to'] ?? null, fn ($q, $v) => $q->where('date', '<=', $v))
            ->when($f['supplier_id'] ?? null, fn ($q, $v) => $q->where('supplier_id', $v))
            ->when($f['search'] ?? null, fn ($q, $v) => $q->where('number', 'like', '%'.$v.'%'))
            ->orderByDesc('date')->orderByDesc('id')->get()->map(fn ($d) => $this->accounting->document($d->id));
        if (! empty($f['status'])) {
            $rows = $rows->where('status', $f['status'])->values();
        }
        if ($request->boolean('export') && $type === 'iou') {
            $export = [['Voucher', 'Date', 'Recipient', 'Advance', 'Status', 'Settlement date', 'Returned', 'Reimbursement', 'Expense head', 'Item / description', 'Quantity', 'Rate', 'Expense amount']];
            foreach ($rows as $d) {
                foreach ($d['lines']->isEmpty() ? [null] : $d['lines'] as $line) {
                    $export[] = [$d['number'], $d['date'], $d['recipient'], $d['amount'], $d['status'], $d['settled_date'], $d['status'] === 'settled' ? $d['returned'] : 0, $d['reimbursement'], $line?->head_name, $line?->description, $line?->quantity, $line?->rate, $line?->amount];
                }
            }

            return $this->excel($export, 'iou-vouchers');
        }
        $page = (int) ($f['page'] ?? 1);

        return response()->json(['data' => ['data' => $rows->forPage($page, 25)->values(), 'current_page' => $page, 'last_page' => max(1, (int) ceil($rows->count() / 25)), 'total' => $rows->count()]]);
    }

    public function showDocument(int $id)
    {
        return response()->json(['data' => $this->accounting->document($id)]);
    }

    public function storeDocument(Request $request, string $type)
    {
        abort_unless(in_array($type, ['purchase_order', 'bill', 'iou']), 404);
        $rules = [
            'number' => ['required', 'string', 'max:100', 'unique:accounting_documents,number'],
            'date' => ['required', 'date_format:Y-m-d'],
            'supplier_id' => [$type === 'iou' ? 'prohibited' : 'required', 'integer', 'exists:suppliers,id'],
            'purchase_order_id' => [$type === 'bill' ? 'nullable' : 'prohibited', 'integer', 'exists:accounting_documents,id'],
            'remarks' => ['nullable', 'string', 'max:5000'],
        ];
        if ($type === 'iou') {
            $rules['recipient'] = ['required', 'string', 'max:255'];
            $rules['amount'] = ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:999999999.99'];
            $rules['date'][] = 'before_or_equal:today';
        } else {
            $rules += $this->rulesForLines($type === 'bill');
        }
        $data = $request->validate($rules);
        $id = DB::transaction(function () use ($data, $type, $request) {
            if ($type !== 'iou') {
                DB::table('suppliers')->where('id', $data['supplier_id'])->lockForUpdate()->first();
            }
            if (! empty($data['purchase_order_id'])) {
                $po = DB::table('accounting_documents')->where('id', $data['purchase_order_id'])->lockForUpdate()->first();
                $this->accounting->check($po->type === 'purchase_order' && $po->supplier_id == $data['supplier_id'], 'purchase_order_id', 'Select a purchase order for the same supplier.');
                $this->accounting->check($data['date'] >= $po->date, 'date', 'Bill date cannot precede the purchase order.');
            }
            $lines = $type === 'iou' ? [] : $this->accounting->lines($data['lines']);
            $amount = $type === 'iou' ? $data['amount'] : AccountingService::money(array_sum(array_map(fn ($l) => AccountingService::cents($l['amount']), $lines)));
            $id = DB::table('accounting_documents')->insertGetId([
                'type' => $type, 'number' => $data['number'], 'date' => $data['date'], 'supplier_id' => $data['supplier_id'] ?? null,
                'purchase_order_id' => $data['purchase_order_id'] ?? null, 'recipient' => $data['recipient'] ?? null,
                'amount' => $amount, 'remarks' => $data['remarks'] ?? null, 'status' => 'open', 'created_by' => $request->user()->id,
                'created_at' => now(), 'updated_at' => now(),
            ]);
            foreach ($lines as $line) {
                DB::table('accounting_lines')->insert($line + ['document_id' => $id]);
            }
            $this->ledger->document($id);
            if ($type === 'iou') {
                $this->accounting->cash(['date' => $data['date'], 'kind' => 'iou_issue', 'direction' => 'out', 'amount' => $amount, 'reference' => $data['number'], 'document_id' => $id], $request->user()->id);
            }

            return $id;
        });

        return response()->json(['data' => $this->accounting->document($id)], 201);
    }

    public function settle(Request $request, int $id)
    {
        $data = $request->validate(['settled_date' => ['required', 'date_format:Y-m-d', 'before_or_equal:today'],
            'returned_amount' => ['required', 'numeric', 'decimal:0,2', 'min:0', 'max:999999999.99'],
            'reimbursement_amount' => ['required', 'numeric', 'decimal:0,2', 'min:0', 'max:999999999.99'],
            ...array_replace($this->rulesForLines(true), ['lines' => ['present', 'array', 'max:200']])]);
        DB::transaction(function () use ($id, $data, $request) {
            $doc = DB::table('accounting_documents')->where('id', $id)->lockForUpdate()->first();
            abort_unless($doc && $doc->type === 'iou', 404);
            $this->accounting->check($doc->status === 'open', 'status', 'This advance has already been settled.');
            $this->accounting->check($data['settled_date'] >= $doc->date, 'settled_date', 'Settlement cannot precede the advance.');
            $lines = $this->accounting->lines($data['lines']);
            $spent = array_sum(array_map(fn ($l) => AccountingService::cents($l['amount']), $lines));
            $delta = AccountingService::cents($doc->amount) - $spent;
            $this->accounting->check(AccountingService::cents($data['returned_amount']) === max(0, $delta) && AccountingService::cents($data['reimbursement_amount']) === max(0, -$delta), 'returned_amount', 'Expenses, returned cash and reimbursements must reconcile with the issued advance.');
            foreach ($lines as $line) {
                DB::table('accounting_lines')->insert($line + ['document_id' => $id]);
            }
            if ($delta !== 0) {
                $this->accounting->cash(['date' => $data['settled_date'], 'kind' => $delta > 0 ? 'iou_return' : 'iou_reimbursement',
                    'direction' => $delta > 0 ? 'in' : 'out', 'amount' => AccountingService::money(abs($delta)), 'reference' => $doc->number, 'document_id' => $id], $request->user()->id);
            }
            DB::table('accounting_documents')->where('id', $id)->update(['status' => 'settled', 'settled_date' => $data['settled_date'], 'updated_at' => now()]);
            $this->ledger->document($id);
        });

        return response()->json(['data' => $this->accounting->document($id)]);
    }

    public function payments(Request $request)
    {
        $f = $this->filters($request);

        return response()->json(['data' => DB::table('accounting_payments as p')->join('suppliers as s', 's.id', '=', 'p.supplier_id')
            ->leftJoin('accounting_documents as b', 'b.id', '=', 'p.bill_id')
            ->when($f['from'] ?? null, fn ($q, $v) => $q->where('p.date', '>=', $v))
            ->when($f['to'] ?? null, fn ($q, $v) => $q->where('p.date', '<=', $v))
            ->when($f['supplier_id'] ?? null, fn ($q, $v) => $q->where('p.supplier_id', $v))
            ->when($f['status'] ?? null, fn ($q, $v) => $q->where('p.status', $v))
            ->select('p.*', 's.company_name as supplier_name', 'b.number as bill_number')->orderByDesc('p.id')->paginate(25)]);
    }

    public function storePayment(Request $request)
    {
        $data = $request->validate([
            'supplier_id' => ['required', 'integer', 'exists:suppliers,id'],
            'kind' => ['required', Rule::in(['payment', 'advance', 'refund'])],
            'bill_id' => ['required_if:kind,payment', 'prohibited_unless:kind,payment', 'nullable', 'integer', 'exists:accounting_documents,id'],
            'advance_id' => ['required_if:kind,refund', 'prohibited_unless:kind,refund', 'nullable', 'integer', 'exists:accounting_payments,id'],
            'date' => ['required', 'date_format:Y-m-d'],
            'amount' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:999999999.99'],
            'method' => ['required', Rule::in(['cash', 'bank', 'mobile', 'cheque'])],
            'reference' => ['nullable', 'string', 'max:255', 'required_if:method,cheque'],
            'cheque_date' => ['required_if:method,cheque', 'nullable', 'date_format:Y-m-d', 'after_or_equal:date'],
            'remarks' => ['nullable', 'string', 'max:5000'],
        ]);
        $id = DB::transaction(function () use ($data, $request) {
            DB::table('suppliers')->where('id', $data['supplier_id'])->lockForUpdate()->first();
            $this->validatePaymentBalance($data);
            $pending = $data['method'] === 'cheque';
            $this->accounting->check($pending || $data['date'] <= now()->toDateString(), 'date', 'Completed payments cannot have a future date.');

            $id = DB::table('accounting_payments')->insertGetId($data + [
                'status' => $pending ? 'pending' : 'cleared', 'cleared_date' => $pending ? null : $data['date'],
                'created_by' => $request->user()->id, 'created_at' => now(), 'updated_at' => now(),
            ]);
            $this->ledger->payment($id);

            return $id;
        });

        return response()->json(['data' => DB::table('accounting_payments')->find($id)], 201);
    }

    private function validatePaymentBalance(array $data): void
    {
        $amount = AccountingService::cents($data['amount']);
        if ($data['kind'] === 'payment') {
            $bill = DB::table('accounting_documents')->where('id', $data['bill_id'])->lockForUpdate()->first();
            $this->accounting->check($bill && $bill->type === 'bill' && $bill->supplier_id == $data['supplier_id'], 'bill_id', 'Select a bill for the same supplier.');
            $this->accounting->check($data['date'] >= $bill->date, 'date', 'Payment cannot precede the bill.');
            $this->accounting->check($amount <= AccountingService::cents($bill->amount) - $this->accounting->paid($bill->id, true), 'amount', 'Payment exceeds the unreserved bill balance.');
        }
        if ($data['kind'] === 'refund') {
            $advance = DB::table('accounting_payments')->where('id', $data['advance_id'])->lockForUpdate()->first();
            $this->accounting->check($advance && $advance->supplier_id == $data['supplier_id'] && $data['date'] >= $advance->cleared_date, 'advance_id', 'Select a cleared advance for the same supplier dated on or before the refund.');
            $this->accounting->check($amount <= $this->accounting->available($data['advance_id']), 'amount', 'Refund exceeds the available advance.');
        }
    }

    public function paymentStatus(Request $request, int $id)
    {
        $data = $request->validate(['status' => ['required', Rule::in(['cleared', 'cancelled'])],
            'cleared_date' => ['required_if:status,cleared', 'nullable', 'date_format:Y-m-d', 'before_or_equal:today']]);
        DB::transaction(function () use ($data, $id) {
            $initial = DB::table('accounting_payments')->find($id);
            abort_unless($initial, 404);
            DB::table('suppliers')->where('id', $initial->supplier_id)->lockForUpdate()->first();
            $p = DB::table('accounting_payments')->where('id', $id)->lockForUpdate()->first();
            $this->accounting->check($p->status === 'pending', 'status', 'Only pending cheques may be cleared or cancelled.');
            if ($data['status'] === 'cleared') {
                $this->accounting->check($data['cleared_date'] >= $p->date && $data['cleared_date'] >= $p->cheque_date, 'cleared_date', 'Clearance cannot precede the cheque date.');
            }
            DB::table('accounting_payments')->where('id', $id)->update(['status' => $data['status'],
                'cleared_date' => $data['status'] === 'cleared' ? $data['cleared_date'] : null, 'updated_at' => now()]);
            $this->ledger->payment($id);
        });

        return response()->json(['message' => 'Cheque status updated.']);
    }

    public function adjust(Request $request)
    {
        $data = $request->validate(['advance_id' => ['required', 'integer', 'exists:accounting_payments,id'],
            'bill_id' => ['required', 'integer', 'exists:accounting_documents,id'], 'date' => ['required', 'date_format:Y-m-d', 'before_or_equal:today'],
            'amount' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:999999999.99']]);
        DB::transaction(function () use ($data, $request) {
            $advance = DB::table('accounting_payments')->find($data['advance_id']);
            DB::table('suppliers')->where('id', $advance->supplier_id)->lockForUpdate()->first();
            $advance = DB::table('accounting_payments')->where('id', $advance->id)->lockForUpdate()->first();
            $bill = DB::table('accounting_documents')->where('id', $data['bill_id'])->lockForUpdate()->first();
            $this->accounting->check($bill->type === 'bill' && $bill->supplier_id === $advance->supplier_id, 'bill_id', 'The advance and bill must belong to the same supplier.');
            $this->accounting->check($data['date'] >= $bill->date && $data['date'] >= $advance->cleared_date, 'date', 'Adjustment cannot precede the bill or advance clearance.');
            $cents = AccountingService::cents($data['amount']);
            $this->accounting->check($cents <= $this->accounting->available($advance->id), 'amount', 'Adjustment exceeds available advance.');
            $this->accounting->check($cents <= AccountingService::cents($bill->amount) - $this->accounting->paid($bill->id, true), 'amount', 'Adjustment exceeds the unreserved bill balance.');
            $id = DB::table('accounting_adjustments')->insertGetId($data + ['created_by' => $request->user()->id, 'created_at' => now(), 'updated_at' => now()]);
            $this->ledger->adjustment($id);
        });

        return response()->json(['message' => 'Advance adjusted.'], 201);
    }

    public function sales(Request $request)
    {
        $f = $this->filters($request);

        return response()->json(['data' => DB::table('accounting_sales')->when($f['year'] ?? null, fn ($q, $v) => $q->where('year', $v))
            ->when($f['month'] ?? null, fn ($q, $v) => $q->where('month', $v))->orderByDesc('year')->orderByDesc('month')->paginate(25)]);
    }

    public function saveSales(Request $request)
    {
        $data = $request->validate(['year' => ['required', 'integer', 'between:2000,2100'], 'month' => ['required', 'integer', 'between:1,12'],
            'category' => ['required', Rule::in(['hook', 'wax_yarn', 'lock_string'])], 'amount' => ['required', 'numeric', 'decimal:0,2', 'min:0', 'max:999999999.99']]);
        DB::transaction(function () use ($data, $request) {
            DB::table('accounting_sales')->upsert([$data + ['created_at' => now(), 'updated_at' => now()]], ['year', 'month', 'category'], ['amount', 'updated_at']);
            $sale = DB::table('accounting_sales')->where('year', $data['year'])->where('month', $data['month'])->where('category', $data['category'])->lockForUpdate()->first();
            $this->ledger->sales($sale->id, $request->user()->id);
        });

        return response()->json(['message' => 'Monthly sales saved.']);
    }

    public function cashEntries(Request $request)
    {
        $f = $this->filters($request);

        return response()->json(['data' => DB::table('accounting_cash_entries')
            ->when($f['from'] ?? null, fn ($q, $v) => $q->where('date', '>=', $v))
            ->when($f['to'] ?? null, fn ($q, $v) => $q->where('date', '<=', $v))->orderByDesc('date')->orderByDesc('id')->paginate(25)]);
    }

    public function storeCash(Request $request)
    {
        $data = $request->validate(['date' => ['required', 'date_format:Y-m-d', 'before_or_equal:today'],
            'kind' => ['required', Rule::in(['receipt', 'opening_balance'])], 'direction' => ['required', Rule::in(['in', 'out'])],
            'amount' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:999999999.99'], 'reference' => ['required', 'string', 'max:255']]);
        $this->accounting->check($data['kind'] === 'opening_balance' || $data['direction'] === 'in', 'direction', 'Cash receipts must be inflows.');
        $this->accounting->cash($data, $request->user()->id);

        return response()->json(['message' => 'Cash entry recorded.'], 201);
    }

    public function report(Request $request, string $report)
    {
        abort_unless(in_array($report, ['profit-loss', 'cash-flow', 'ledger', 'supplier-ledger', 'trial-balance']), 404);
        $f = $this->filters($request);
        $from = $f['from'] ?? now()->startOfMonth()->toDateString();
        $to = $f['to'] ?? now()->toDateString();
        $this->accounting->check($to >= $from, 'to', 'End date must be on or after the start date.');
        $data = match ($report) {
            'profit-loss' => $this->accounting->profitLoss((int) ($f['year'] ?? now()->year)),
            'cash-flow' => $this->accounting->cashFlow($from, $to),
            'trial-balance' => $this->ledger->trialBalance($from, $to),
            'ledger' => $this->ledger->ledger($from, $to, isset($f['account_id']) ? (int) $f['account_id'] : null, isset($f['supplier_id']) ? (int) $f['supplier_id'] : null),
            'supplier-ledger' => $this->accounting->ledger(isset($f['supplier_id']) ? (int) $f['supplier_id'] : null, $from, $to),
        };
        $data['from'] = $from;
        $data['to'] = $to;
        if ($request->boolean('export')) {
            $rows = [[$report === 'profit-loss' ? 'Profit & Loss / '.$data['year'] : ($report === 'ledger' ? 'General Ledger' : ucwords(str_replace('-', ' ', $report))).' / '.$from.' to '.$to], ['Currency: BDT']];
            if ($report === 'profit-loss') {
                $rows[] = ['Metric', ...array_map(fn ($m) => date('M', mktime(0, 0, 0, $m, 1)), range(1, 12))];
                foreach ($this->profitRows($data) as $label => $values) {
                    $rows[] = [$label, ...$values];
                }
            } else {
                foreach ($data as $key => $value) {
                    if (! is_array($value) && ! in_array($key, ['from', 'to'])) {
                        $rows[] = [ucwords(str_replace('_', ' ', $key)), $value];
                    }
                }
                $rows[] = match ($report) {
                    'ledger' => ['Date', 'Journal', 'Account code', 'Account', 'Source', 'Reference', 'Description', 'Debit', 'Credit', 'Balance', 'Side'],
                    'trial-balance' => ['Code', 'Account', 'Type', 'Opening debit', 'Opening credit', 'Period debit', 'Period credit', 'Closing debit', 'Closing credit'],
                    'supplier-ledger' => ['Supplier', 'Date', 'Type', 'Reference', 'Debit', 'Credit', 'Balance'],
                    default => ['Date', 'Type', 'Reference', 'Inflow', 'Outflow'],
                };
                foreach ($data['rows'] as $r) {
                    $rows[] = match ($report) {
                        'ledger' => [$r['date'], $r['journal_id'], $r['code'], $r['account'], $r['source_type'], $r['reference'], $r['description'] ?? $r['journal_description'], $r['debit'], $r['credit'], $r['balance'], $r['balance_side']],
                        'trial-balance' => array_values(array_diff_key($r, ['account_id' => true])),
                        'supplier-ledger' => [$r['supplier'], $r['date'], $r['type'], $r['reference'], $r['debit'], $r['credit'], $r['balance']],
                        default => array_values($r),
                    };
                }
            }

            return $this->excel($rows, $report);
        }

        return response()->json(['data' => $data]);
    }

    private function profitRows(array $data): array
    {
        $rows = [];
        foreach (['hook', 'wax_yarn', 'lock_string'] as $category) {
            $rows[ucwords(str_replace('_', ' ', $category)).' sales'] = array_map(fn ($m) => $m['sales'][$category], $data['months']);
        }
        foreach (['total_sales', 'raw_material', 'factory_overhead', 'total_cost', 'gross_profit', 'administration', 'net_profit', 'raw_material_ratio'] as $key) {
            $rows[ucwords(str_replace('_', ' ', $key)).($key === 'raw_material_ratio' ? ' (%)' : '')] = array_column($data['months'], $key);
        }
        foreach (array_keys($data['months'][0]['heads']) as $head) {
            $rows[$head] = array_map(fn ($m) => $m['heads'][$head], $data['months']);
        }

        return $rows;
    }

    private function excel(array $rows, string $name)
    {
        return response()->streamDownload(function () use ($rows) {
            $spreadsheet = new Spreadsheet;
            $sheet = $spreadsheet->getActiveSheet();
            foreach ($rows as $r => $row) {
                foreach ($row as $c => $value) {
                    // Explicit strings prevent references and user descriptions from becoming formulas.
                    $sheet->setCellValueExplicit([$c + 1, $r + 1], (string) ($value ?? ''), DataType::TYPE_STRING);
                }
            }
            $sheet->getStyle('1:1')->getFont()->setBold(true);
            foreach (range('A', 'M') as $column) {
                $sheet->getColumnDimension($column)->setAutoSize(true);
            }
            (new Xlsx($spreadsheet))->save('php://output');
            $spreadsheet->disconnectWorksheets();
        }, $name.'.xlsx', ['Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);
    }
}
