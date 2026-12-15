<?php

use App\Models\Supplier;
use App\Models\User;
use App\Services\Accounting\GeneralLedgerService;
use Illuminate\Support\Facades\DB;

beforeEach(function () {
    $this->actingAs(User::factory()->create(['role' => 'admin']), 'api');
    $this->date = now()->toDateString();
    $this->cash = DB::table('ledger_accounts')->where('code', '1000')->value('id');
    $this->bank = DB::table('ledger_accounts')->where('code', '1010')->value('id');
    $this->expense = DB::table('ledger_accounts')->where('reporting_group', 'administration')->value('id');
});

function glVoucher($test, array $lines, string $reference = 'JV-TEST'): array
{
    return ['date' => $test->date, 'reference' => $reference, 'description' => 'Test journal', 'lines' => $lines];
}

it('rejects unbalanced journals and invalid debit credit lines without writing anything', function () {
    $this->postJson('/api/accounting/journals', glVoucher($this, [
        ['account_id' => $this->expense, 'debit' => 100, 'credit' => 0], ['account_id' => $this->cash, 'debit' => 0, 'credit' => 99],
    ]))->assertUnprocessable();
    $this->postJson('/api/accounting/journals', glVoucher($this, [
        ['account_id' => $this->expense, 'debit' => 100, 'credit' => 1], ['account_id' => $this->cash, 'debit' => 0, 'credit' => 99],
    ]))->assertUnprocessable();
    expect(DB::table('ledger_journals')->count())->toBe(0);
    expect(DB::table('ledger_entries')->count())->toBe(0);
});

it('posts balanced journals into account ledgers trial balance profit loss and cash flow', function () {
    $id = $this->postJson('/api/accounting/journals', glVoucher($this, [
        ['account_id' => $this->expense, 'debit' => 125.50, 'credit' => 0], ['account_id' => $this->cash, 'debit' => 0, 'credit' => 125.50],
    ]))->assertCreated()->json('data.id');
    $this->getJson("/api/accounting/journals/{$id}")->assertOk()->assertJsonCount(2, 'data.lines');
    $this->getJson('/api/accounting/journals')->assertOk()->assertJsonPath('data.total', 1);
    $this->getJson("/api/accounting/reports/ledger?from={$this->date}&to={$this->date}&account_id={$this->cash}")->assertOk()
        ->assertJsonPath('data.closing_balance', '125.50')->assertJsonPath('data.closing_side', 'Cr');
    $this->getJson("/api/accounting/reports/trial-balance?from={$this->date}&to={$this->date}")->assertOk()
        ->assertJsonPath('data.balanced', true)->assertJsonPath('data.total_debits', '125.50')->assertJsonPath('data.total_credits', '125.50');
    $this->getJson('/api/accounting/reports/profit-loss?year='.now()->year)->assertJsonPath('data.months.'.(now()->month - 1).'.net_profit', '-125.50');
    $this->getJson("/api/accounting/reports/cash-flow?from={$this->date}&to={$this->date}")->assertJsonPath('data.total_outflows', '125.50');
    $this->get('/api/accounting/reports/ledger?export=1')->assertOk()->assertDownload('ledger.xlsx');
    $this->get('/api/accounting/reports/trial-balance?export=1')->assertOk()->assertDownload('trial-balance.xlsx');
});

it('reverses manual vouchers once while retaining original entries and audit history', function () {
    $id = $this->postJson('/api/accounting/journals', glVoucher($this, [
        ['account_id' => $this->expense, 'debit' => 100, 'credit' => 0], ['account_id' => $this->cash, 'debit' => 0, 'credit' => 100],
    ]))->assertCreated()->json('data.id');
    $reverse = $this->postJson("/api/accounting/journals/{$id}/reverse", ['date' => $this->date, 'reason' => 'Incorrect voucher'])->assertCreated()->json('data.id');
    $this->postJson("/api/accounting/journals/{$id}/reverse", ['date' => $this->date, 'reason' => 'Duplicate'])->assertUnprocessable();
    $this->getJson("/api/accounting/journals/{$id}")->assertJsonPath('data.reversed_by', $reverse);
    expect(DB::table('ledger_entries')->count())->toBe(4);
    $this->getJson("/api/accounting/reports/trial-balance?from={$this->date}&to={$this->date}")->assertJsonPath('data.total_debits', '0.00')->assertJsonPath('data.total_credits', '0.00');
});

it('posts all automatic sources once and excludes purchase orders pending and cancelled cheques', function () {
    $supplier = Supplier::create(['company_name' => 'GL supplier']);
    $head = DB::table('accounting_heads')->where('group', 'raw_material')->value('id');
    $payload = ['number' => 'PO-GL', 'date' => $this->date, 'supplier_id' => $supplier->id, 'lines' => [['head_id' => $head, 'quantity' => 1, 'rate' => 900]]];
    $this->postJson('/api/accounting/documents/purchase_order', $payload)->assertCreated();
    expect(DB::table('ledger_journals')->count())->toBe(0);
    $payload['number'] = 'B-GL';
    $bill = $this->postJson('/api/accounting/documents/bill', $payload)->assertCreated()->json('data.id');
    $advance = $this->postJson('/api/accounting/payments', ['kind' => 'advance', 'date' => $this->date, 'amount' => 300, 'method' => 'bank', 'supplier_id' => $supplier->id])->assertCreated()->json('data.id');
    $this->postJson('/api/accounting/adjustments', ['advance_id' => $advance, 'bill_id' => $bill, 'date' => $this->date, 'amount' => 300])->assertCreated();
    $cheque = $this->postJson('/api/accounting/payments', ['kind' => 'payment', 'date' => $this->date, 'amount' => 600, 'method' => 'cheque', 'supplier_id' => $supplier->id, 'bill_id' => $bill, 'reference' => 'CH-GL', 'cheque_date' => $this->date])->assertCreated()->json('data.id');
    expect(DB::table('ledger_journals')->count())->toBe(3);
    $this->patchJson("/api/accounting/payments/{$cheque}/status", ['status' => 'cancelled'])->assertOk();
    expect(DB::table('ledger_journals')->count())->toBe(3);
    // Simulate historical source records that existed before the journal tables.
    DB::table('ledger_entries')->delete();
    DB::table('ledger_journals')->delete();
    app(GeneralLedgerService::class)->backfill();
    app(GeneralLedgerService::class)->backfill();
    expect(DB::table('ledger_journals')->count())->toBe(3);
    $auto = DB::table('ledger_journals')->where('source_type', 'bill')->value('id');
    $this->postJson("/api/accounting/journals/{$auto}/reverse", ['date' => $this->date, 'reason' => 'Invalid direct reversal'])->assertUnprocessable();
});

it('keeps monthly sales corrections balanced without rewriting previous journals', function () {
    $sale = ['year' => now()->year, 'month' => now()->month, 'category' => 'hook', 'amount' => 1000];
    $this->postJson('/api/accounting/sales', $sale)->assertOk();
    $sale['amount'] = 700;
    $this->postJson('/api/accounting/sales', $sale)->assertOk();
    $this->postJson('/api/accounting/sales', $sale)->assertOk();
    app(GeneralLedgerService::class)->backfill();
    expect(DB::table('ledger_journals')->count())->toBe(2);
    $this->getJson('/api/accounting/reports/profit-loss?year='.now()->year)->assertJsonPath('data.months.'.(now()->month - 1).'.total_sales', '700.00');
    $sale['amount'] = 0;
    $this->postJson('/api/accounting/sales', $sale)->assertOk();
    $this->getJson('/api/accounting/reports/profit-loss?year='.now()->year)->assertJsonPath('data.months.'.(now()->month - 1).'.total_sales', '0.00');
});

it('carries account opening balances forward and excludes internal cash transfers', function () {
    $equity = DB::table('ledger_accounts')->where('code', '3000')->value('id');
    $payload = glVoucher($this, [['account_id' => $this->cash, 'debit' => 1000, 'credit' => 0], ['account_id' => $equity, 'debit' => 0, 'credit' => 1000]]);
    $payload['date'] = now()->subDay()->toDateString();
    $this->postJson('/api/accounting/journals', $payload)->assertCreated();
    $this->postJson('/api/accounting/journals', glVoucher($this, [['account_id' => $this->bank, 'debit' => 400, 'credit' => 0], ['account_id' => $this->cash, 'debit' => 0, 'credit' => 400]], 'TRANSFER'))->assertCreated();
    $this->getJson("/api/accounting/reports/ledger?from={$this->date}&to={$this->date}&account_id={$this->cash}")->assertJsonPath('data.opening_balance', '1000.00')->assertJsonPath('data.closing_balance', '600.00');
    $this->getJson("/api/accounting/reports/cash-flow?from={$this->date}&to={$this->date}")->assertJsonPath('data.opening_balance', '1000.00')->assertJsonPath('data.total_inflows', '0.00')->assertJsonPath('data.total_outflows', '0.00')->assertJsonPath('data.closing_balance', '1000.00');
    $this->postJson('/api/accounting/accounts', ['code' => '1050', 'name' => 'Petty cash', 'type' => 'asset', 'is_cash' => true])->assertCreated();
    $this->postJson('/api/accounting/accounts', ['code' => '2050', 'name' => 'Invalid cash liability', 'type' => 'liability', 'is_cash' => true])->assertUnprocessable();
});


it('rolls back the source transaction when its ledger posting fails', function () {
    DB::table('ledger_accounts')->where('code', '2000')->delete();
    $supplier = Supplier::create(['company_name' => 'Atomic supplier']);
    $head = DB::table('accounting_heads')->value('id');
    $this->postJson('/api/accounting/documents/bill', [
        'number' => 'ATOMIC-BILL', 'date' => $this->date, 'supplier_id' => $supplier->id,
        'lines' => [['head_id' => $head, 'description' => 'Expense', 'quantity' => 1, 'rate' => 100]],
    ])->assertUnprocessable();
    expect(DB::table('accounting_documents')->count())->toBe(0);
    expect(DB::table('accounting_lines')->count())->toBe(0);
    expect(DB::table('ledger_journals')->count())->toBe(0);
});
