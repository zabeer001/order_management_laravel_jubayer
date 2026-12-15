<?php

namespace App\Services\Accounting;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class GeneralLedgerService
{
    public function __construct(private AccountingService $accounting) {}

    private function account(string $code): int
    {
        return (int) DB::table('ledger_accounts')->where('code', $code)->value('id');
    }

    public function headAccount(int $id): int
    {
        $head = DB::table('accounting_heads')->find($id);
        DB::table('ledger_accounts')->insertOrIgnore(['code' => 'EXP-'.str_pad((string) $id, 5, '0', STR_PAD_LEFT),
            'name' => $head->name, 'type' => 'expense', 'reporting_group' => $head->group, 'head_id' => $id, 'is_system' => true,
            'created_at' => now(), 'updated_at' => now()]);

        return (int) DB::table('ledger_accounts')->where('head_id', $id)->value('id');
    }

    private function line(string $code, int $debit, int $credit = 0, ?int $supplier = null): array
    {
        return ['account_id' => $this->account($code), 'debit' => AccountingService::money($debit), 'credit' => AccountingService::money($credit), 'supplier_id' => $supplier];
    }

    public function post(string $key, string $type, ?int $sourceId, string $date, string $reference, string $description, int $user, array $lines, ?int $reversalOf = null): int
    {
        return DB::transaction(function () use ($key, $type, $sourceId, $date, $reference, $description, $user, $lines, $reversalOf) {
            if ($existing = DB::table('ledger_journals')->where('source_key', $key)->value('id')) {
                return (int) $existing;
            }
            $debit = $credit = 0;
            $this->accounting->check(count($lines) >= 2, 'lines', 'A journal needs at least two lines.');
            foreach ($lines as $line) {
                $d = AccountingService::cents($line['debit'] ?? 0);
                $c = AccountingService::cents($line['credit'] ?? 0);
                $this->accounting->check($d >= 0 && $c >= 0 && (($d > 0) !== ($c > 0)), 'lines', 'Each line must contain either a debit or a credit.');
                $this->accounting->check(DB::table('ledger_accounts')->where('id', $line['account_id'])->exists(), 'lines', 'Select an existing account.');
                $debit += $d;
                $credit += $c;
            }
            $this->accounting->check($debit === $credit && $debit > 0, 'lines', 'Total debits must equal total credits.');
            $id = DB::table('ledger_journals')->insertGetId(['source_key' => $key, 'source_type' => $type, 'source_id' => $sourceId,
                'date' => $date, 'reference' => $reference, 'description' => $description, 'created_by' => $user, 'reversal_of' => $reversalOf,
                'created_at' => now(), 'updated_at' => now()]);
            foreach ($lines as $line) {
                DB::table('ledger_entries')->insert(['journal_id' => $id, 'account_id' => $line['account_id'], 'supplier_id' => $line['supplier_id'] ?? null,
                    'description' => $line['description'] ?? null, 'debit' => AccountingService::money(AccountingService::cents($line['debit'] ?? 0)),
                    'credit' => AccountingService::money(AccountingService::cents($line['credit'] ?? 0))]);
            }

            return $id;
        });
    }

    public function document(int $id): void
    {
        $d = DB::table('accounting_documents')->find($id);
        if ($d->type === 'purchase_order' || ($d->type === 'iou' && $d->status !== 'settled')) {
            return;
        }
        $lines = [];
        $total = 0;
        foreach (DB::table('accounting_lines')->where('document_id', $id)->get() as $line) {
            $amount = AccountingService::cents($line->amount);
            $total += $amount;
            $lines[] = ['account_id' => $this->headAccount($line->head_id), 'debit' => $line->amount, 'credit' => 0, 'description' => $line->description, 'supplier_id' => $d->supplier_id];
        }
        if (! $total) {
            return;
        }
        $lines[] = $this->line($d->type === 'bill' ? '2000' : '1300', 0, $total, $d->supplier_id);
        $this->post($d->type.':'.$id, $d->type, $id, $d->type === 'bill' ? $d->date : $d->settled_date, $d->number,
            $d->type === 'bill' ? 'Supplier bill' : 'IOU expenses: '.$d->recipient, $d->created_by, $lines);
    }

    public function cash(int $id): void
    {
        $c = DB::table('accounting_cash_entries')->find($id);
        $amount = AccountingService::cents($c->amount);
        $contra = match ($c->kind) {
            'opening_balance' => '3000', 'receipt' => '2100', default => '1300'
        };
        $in = $c->direction === 'in';
        $this->post('cash:'.$id, $c->kind, $id, $c->date, $c->reference, ucwords(str_replace('_', ' ', $c->kind)), $c->created_by,
            [$this->line('1000', $in ? $amount : 0, $in ? 0 : $amount), $this->line($contra, $in ? 0 : $amount, $in ? $amount : 0)]);
    }

    public function payment(int $id): void
    {
        $p = DB::table('accounting_payments')->find($id);
        if ($p->status !== 'cleared') {
            return;
        }
        $amount = AccountingService::cents($p->amount);
        $cash = match ($p->method) {
            'bank', 'cheque' => '1010', 'mobile' => '1020', default => '1000'
        };
        $contra = $p->kind === 'payment' ? '2000' : '1200';
        $refund = $p->kind === 'refund';
        $this->post('payment:'.$id, $p->kind, $id, $p->cleared_date, $p->reference ?? 'PAY-'.$id, 'Supplier '.$p->kind, $p->created_by,
            [$this->line($contra, $refund ? 0 : $amount, $refund ? $amount : 0, $p->supplier_id), $this->line($cash, $refund ? $amount : 0, $refund ? 0 : $amount, $p->supplier_id)]);
    }

    public function adjustment(int $id): void
    {
        $a = DB::table('accounting_adjustments')->find($id);
        $supplier = DB::table('accounting_documents')->where('id', $a->bill_id)->value('supplier_id');
        $amount = AccountingService::cents($a->amount);
        $this->post('adjustment:'.$id, 'advance_adjustment', $id, $a->date, 'ADJ-'.$id, 'Apply supplier advance to bill', $a->created_by,
            [$this->line('2000', $amount, 0, $supplier), $this->line('1200', 0, $amount, $supplier)]);
    }

    public function sales(int $id, int $user): void
    {
        // The sales row is locked by the caller. Corrections append the difference, preserving history.
        $s = DB::table('accounting_sales')->where('id', $id)->lockForUpdate()->first();
        $revenue = (int) DB::table('ledger_accounts')->where('sales_category', $s->category)->value('id');
        $posted = DB::table('ledger_entries as e')->join('ledger_journals as j', 'j.id', '=', 'e.journal_id')
            ->where('j.source_type', 'sales')->where('j.source_id', $id)->where('e.account_id', $revenue)->get();
        $net = $posted->sum(fn ($e) => AccountingService::cents($e->credit) - AccountingService::cents($e->debit));
        $delta = AccountingService::cents($s->amount) - $net;
        if (! $delta) {
            return;
        }
        $lines = [$this->line('1100', max(0, $delta), max(0, -$delta)),
            ['account_id' => $revenue, 'debit' => AccountingService::money(max(0, -$delta)), 'credit' => AccountingService::money(max(0, $delta))]];
        $date = Carbon::create($s->year, $s->month, 1)->toDateString();
        $this->post('sales:'.$id.':'.Str::uuid(), 'sales', $id, $date, 'SALES-'.$s->year.'-'.$s->month.'-'.$s->category, 'Monthly sales summary / correction', $user, $lines);
    }

    public function backfill(): void
    {
        DB::transaction(function () {
            foreach (DB::table('accounting_heads')->get() as $h) {
                $this->headAccount($h->id);
            }
            foreach (DB::table('accounting_documents')->get() as $d) {
                $this->document($d->id);
            }
            foreach (DB::table('accounting_cash_entries')->get() as $c) {
                $this->cash($c->id);
            }
            foreach (DB::table('accounting_payments')->get() as $p) {
                $this->payment($p->id);
            }
            foreach (DB::table('accounting_adjustments')->get() as $a) {
                $this->adjustment($a->id);
            }
            $user = DB::table('users')->min('id');
            if ($user) {
                foreach (DB::table('accounting_sales')->get() as $s) {
                    $this->sales($s->id, $user);
                }
            }
        });
    }

    public function entries()
    {
        return DB::table('ledger_entries as e')->join('ledger_journals as j', 'j.id', '=', 'e.journal_id')
            ->join('ledger_accounts as a', 'a.id', '=', 'e.account_id')->leftJoin('suppliers as s', 's.id', '=', 'e.supplier_id')
            ->select('e.*', 'j.date', 'j.reference', 'j.description as journal_description', 'j.source_type', 'j.source_id', 'j.reversal_of', 'a.code', 'a.name as account', 'a.type as account_type', 'a.reporting_group', 'a.sales_category', 'a.is_cash', 's.company_name as supplier');
    }

    public function ledger(string $from, string $to, ?int $account = null, ?int $supplier = null): array
    {
        $entries = $this->entries()->where('j.date', '<=', $to)->when($account, fn ($q) => $q->where('e.account_id', $account))
            ->when($supplier, fn ($q) => $q->where('e.supplier_id', $supplier))->orderBy('j.date')->orderBy('j.id')->orderBy('e.id')->get();
        $opening = $debit = $credit = 0;
        $balances = [];
        $rows = [];
        foreach ($entries as $entry) {
            $d = AccountingService::cents($entry->debit);
            $c = AccountingService::cents($entry->credit);
            $balances[$entry->account_id] = ($balances[$entry->account_id] ?? 0) + $d - $c;
            if ($entry->date < $from) {
                $opening += $d - $c;

                continue;
            }
            $debit += $d;
            $credit += $c;
            $balance = $balances[$entry->account_id];
            $rows[] = (array) $entry + ['balance' => AccountingService::money(abs($balance)), 'balance_side' => $balance >= 0 ? 'Dr' : 'Cr'];
        }

        return ['opening_balance' => AccountingService::money(abs($opening)), 'opening_side' => $opening >= 0 ? 'Dr' : 'Cr',
            'total_debits' => AccountingService::money($debit), 'total_credits' => AccountingService::money($credit),
            'closing_balance' => AccountingService::money(abs($opening + $debit - $credit)), 'closing_side' => $opening + $debit - $credit >= 0 ? 'Dr' : 'Cr', 'rows' => $rows];
    }

    public function supplierLedger(?int $supplier, string $from, string $to): array
    {
        $entries = $this->entries()->whereIn('a.code', ['2000', '1200'])->whereNotNull('e.supplier_id')
            ->where('j.date', '<=', $to)->when($supplier, fn ($q) => $q->where('e.supplier_id', $supplier))
            ->orderBy('j.date')->orderBy('j.id')->orderBy('e.id')->get();
        $opening = $balance = 0;
        $rows = [];
        foreach ($entries as $e) {
            $balance += AccountingService::cents($e->credit) - AccountingService::cents($e->debit);
            if ($e->date < $from) {
                $opening = $balance;

                continue;
            }
            $rows[] = ['supplier_id' => $e->supplier_id, 'supplier' => $e->supplier, 'date' => $e->date,
                'type' => $e->source_type, 'reference' => $e->reference, 'debit' => $e->debit, 'credit' => $e->credit,
                'balance' => AccountingService::money($balance)];
        }

        return ['opening_balance' => AccountingService::money($opening), 'closing_balance' => AccountingService::money($balance), 'rows' => $rows];
    }

    public function trialBalance(string $from, string $to): array
    {
        $entries = $this->entries()->where('j.date', '<=', $to)->get()->groupBy('account_id');
        $rows = [];
        $totalDebit = $totalCredit = 0;
        foreach (DB::table('ledger_accounts')->orderBy('code')->get() as $a) {
            $opening = $debit = $credit = 0;
            foreach ($entries[$a->id] ?? [] as $e) {
                $d = AccountingService::cents($e->debit);
                $c = AccountingService::cents($e->credit);
                if ($e->date < $from) {
                    $opening += $d - $c;
                } else {
                    $debit += $d;
                    $credit += $c;
                }
            }
            $closing = $opening + $debit - $credit;
            $totalDebit += max(0, $closing);
            $totalCredit += max(0, -$closing);
            $rows[] = ['account_id' => $a->id, 'code' => $a->code, 'account' => $a->name, 'type' => $a->type,
                'opening_debit' => AccountingService::money(max(0, $opening)), 'opening_credit' => AccountingService::money(max(0, -$opening)),
                'period_debit' => AccountingService::money($debit), 'period_credit' => AccountingService::money($credit),
                'closing_debit' => AccountingService::money(max(0, $closing)), 'closing_credit' => AccountingService::money(max(0, -$closing))];
        }

        return ['total_debits' => AccountingService::money($totalDebit), 'total_credits' => AccountingService::money($totalCredit), 'balanced' => $totalDebit === $totalCredit, 'rows' => $rows];
    }

    public function cashFlow(string $from, string $to): array
    {
        $entries = $this->entries()->where('a.is_cash', true)->where('j.date', '<=', $to)->orderBy('j.date')->orderBy('j.id')->get()->groupBy('journal_id');
        $opening = $in = $out = 0;
        $rows = [];
        foreach ($entries as $group) {
            $net = $group->sum(fn ($e) => AccountingService::cents($e->debit) - AccountingService::cents($e->credit));
            $entry = $group->first();
            if ($entry->date < $from) {
                $opening += $net;

                continue;
            }
            if (! $net) {
                continue;
            } // Transfers between cash accounts are not external cash movements.
            $in += max(0, $net);
            $out += max(0, -$net);
            $rows[] = ['date' => $entry->date, 'kind' => $entry->source_type, 'reference' => $entry->reference,
                'inflow' => AccountingService::money(max(0, $net)), 'outflow' => AccountingService::money(max(0, -$net))];
        }

        return ['opening_balance' => AccountingService::money($opening), 'total_inflows' => AccountingService::money($in),
            'total_outflows' => AccountingService::money($out), 'closing_balance' => AccountingService::money($opening + $in - $out), 'rows' => $rows];
    }

    public function profitLoss(int $year): array
    {
        $entries = $this->entries()->whereIn('a.type', ['revenue', 'expense'])->whereBetween('j.date', ["$year-01-01", "$year-12-31"])->get();
        $expenseAccounts = DB::table('ledger_accounts')->where('type', 'expense')->orderBy('code')->get();
        $months = [];
        for ($month = 1; $month <= 12; $month++) {
            $sales = ['hook' => 0, 'wax_yarn' => 0, 'lock_string' => 0];
            $groups = ['raw_material' => 0, 'factory_overhead' => 0, 'administration' => 0];
            $heads = array_fill_keys($expenseAccounts->pluck('name')->all(), 0);
            $totalSales = 0;
            foreach ($entries as $e) {
                if ((int) substr($e->date, 5, 2) !== $month) {
                    continue;
                }
                $net = AccountingService::cents($e->debit) - AccountingService::cents($e->credit);
                if ($e->account_type === 'revenue') {
                    $totalSales -= $net;
                    if (isset($sales[$e->sales_category])) {
                        $sales[$e->sales_category] -= $net;
                    }
                } else {
                    $groups[$e->reporting_group ?? 'administration'] += $net;
                    $heads[$e->account] = ($heads[$e->account] ?? 0) + $net;
                }
            }
            $cost = $groups['raw_material'] + $groups['factory_overhead'];
            $months[] = ['month' => $month, 'sales' => array_map(AccountingService::money(...), $sales), 'total_sales' => AccountingService::money($totalSales),
                ...array_map(AccountingService::money(...), $groups), 'heads' => array_map(AccountingService::money(...), $heads), 'total_cost' => AccountingService::money($cost),
                'gross_profit' => AccountingService::money($totalSales - $cost), 'net_profit' => AccountingService::money($totalSales - $cost - $groups['administration']),
                'raw_material_ratio' => $totalSales === 0 ? null : round($groups['raw_material'] / $totalSales * 100, 2)];
        }

        return ['year' => $year, 'months' => $months];
    }
}
