<?php

namespace App\Http\Controllers\Api\Accounting;

use App\Http\Controllers\Controller;
use App\Services\Accounting\AccountingService;
use App\Services\Accounting\GeneralLedgerService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class GeneralLedgerController extends Controller
{
    public function __construct(private GeneralLedgerService $ledger, private AccountingService $accounting)
    {
        $this->middleware(['auth:api', 'active_account']);
    }

    public function accounts()
    {
        return response()->json(['data' => DB::table('ledger_accounts')->orderBy('code')->get()]);
    }

    public function storeAccount(Request $request)
    {
        $data = $request->validate(['code' => ['required', 'string', 'max:40', 'unique:ledger_accounts,code'],
            'name' => ['required', 'string', 'max:255', 'unique:ledger_accounts,name'],
            'type' => ['required', Rule::in(['asset', 'liability', 'equity', 'revenue', 'expense'])],
            'reporting_group' => ['required_if:type,expense', 'nullable', Rule::in(['raw_material', 'factory_overhead', 'administration'])],
            'is_cash' => ['required', 'boolean']]);
        $this->accounting->check(! $data['is_cash'] || $data['type'] === 'asset', 'is_cash', 'Cash and bank accounts must be assets.');
        if ($data['type'] !== 'expense') {
            $data['reporting_group'] = null;
        }
        $id = DB::table('ledger_accounts')->insertGetId($data + ['created_at' => now(), 'updated_at' => now()]);

        return response()->json(['data' => DB::table('ledger_accounts')->find($id)], 201);
    }

    public function journals(Request $request)
    {
        $f = $request->validate(['from' => ['nullable', 'date_format:Y-m-d'], 'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'], 'page' => ['nullable', 'integer', 'min:1']]);
        $query = DB::table('ledger_journals as j')->leftJoin('ledger_entries as e', 'e.journal_id', '=', 'j.id')
            ->when($f['from'] ?? null, fn ($q, $v) => $q->where('j.date', '>=', $v))
            ->when($f['to'] ?? null, fn ($q, $v) => $q->where('j.date', '<=', $v))
            ->select('j.*')->selectRaw('SUM(e.debit) as total_debit, SUM(e.credit) as total_credit')
            ->groupBy('j.id')->orderByDesc('j.date')->orderByDesc('j.id');
        $rows = $query->paginate(25);
        $rows->getCollection()->transform(function ($journal) {
            $journal->reversed_by = DB::table('ledger_journals')->where('reversal_of', $journal->id)->value('id');

            return $journal;
        });

        return response()->json(['data' => $rows]);
    }

    public function show(int $id)
    {
        $journal = DB::table('ledger_journals')->find($id);
        abort_unless($journal, 404);
        $journal->lines = $this->ledger->entries()->where('j.id', $id)->orderBy('e.id')->get();
        $journal->reversed_by = DB::table('ledger_journals')->where('reversal_of', $id)->value('id');

        return response()->json(['data' => $journal]);
    }

    public function store(Request $request)
    {
        $data = $request->validate(['date' => ['required', 'date_format:Y-m-d', 'before_or_equal:today'], 'reference' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string', 'max:5000'], 'lines' => ['required', 'array', 'min:2', 'max:200'],
            'lines.*.account_id' => ['required', 'integer', 'exists:ledger_accounts,id'], 'lines.*.supplier_id' => ['nullable', 'integer', 'exists:suppliers,id'],
            'lines.*.description' => ['nullable', 'string', 'max:255'],
            'lines.*.debit' => ['required', 'numeric', 'decimal:0,2', 'min:0', 'max:999999999.99'],
            'lines.*.credit' => ['required', 'numeric', 'decimal:0,2', 'min:0', 'max:999999999.99']]);
        $id = $this->ledger->post('manual:'.Str::uuid(), 'manual', null, $data['date'], $data['reference'], $data['description'], $request->user()->id, $data['lines']);

        return response()->json(['data' => ['id' => $id]], 201);
    }

    public function reverse(Request $request, int $id)
    {
        $data = $request->validate(['date' => ['required', 'date_format:Y-m-d', 'before_or_equal:today'], 'reason' => ['required', 'string', 'max:2000']]);
        $newId = DB::transaction(function () use ($id, $data, $request) {
            $journal = DB::table('ledger_journals')->where('id', $id)->lockForUpdate()->first();
            abort_unless($journal, 404);
            $this->accounting->check($journal->source_type === 'manual' && ! $journal->reversal_of, 'journal', 'Only original manual journals can be reversed here. Correct automatic entries through their source transaction.');
            $this->accounting->check(! DB::table('ledger_journals')->where('reversal_of', $id)->exists(), 'journal', 'This journal has already been reversed.');
            $this->accounting->check($data['date'] >= $journal->date, 'date', 'Reversal date cannot precede the original journal.');
            $lines = DB::table('ledger_entries')->where('journal_id', $id)->get()->map(fn ($l) => ['account_id' => $l->account_id, 'supplier_id' => $l->supplier_id, 'description' => $l->description, 'debit' => $l->credit, 'credit' => $l->debit])->all();

            return $this->ledger->post('reversal:'.$id, 'reversal', $id, $data['date'], 'REV-'.$id, $data['reason'], $request->user()->id, $lines, $id);
        });

        return response()->json(['data' => ['id' => $newId]], 201);
    }
}
