<?php

use App\Models\Supplier;
use App\Models\User;
use Illuminate\Support\Facades\DB;

beforeEach(function () {
    $this->actingAs(User::factory()->create(['role' => 'admin']), 'api');
    $this->supplier = Supplier::create(['company_name' => 'Accounting supplier']);
    $this->head = DB::table('accounting_heads')->where('group', 'raw_material')->value('id');
    $this->date = now()->toDateString();
});

function accountingBill($test, string $number = 'B-001', int $amount = 1000, ?int $supplier = null): int
{
    return $test->postJson('/api/accounting/documents/bill', [
        'number' => $number, 'date' => $test->date, 'supplier_id' => $supplier ?? $test->supplier->id,
        'lines' => [['description' => 'Hook', 'head_id' => $test->head, 'quantity' => 1, 'rate' => $amount]],
    ])->assertCreated()->json('data.id');
}

it('reserves pending cheques without treating them as cash or paid bills', function () {
    $bill = accountingBill($this);
    $payment = $this->postJson('/api/accounting/payments', [
        'kind' => 'payment', 'bill_id' => $bill, 'supplier_id' => $this->supplier->id,
        'date' => $this->date, 'amount' => 600, 'method' => 'cheque', 'reference' => 'CHQ-01', 'cheque_date' => $this->date,
    ])->assertCreated()->json('data.id');
    $this->getJson("/api/accounting/document/{$bill}")->assertJsonPath('data.due', '1000.00');
    $this->getJson("/api/accounting/reports/cash-flow?from={$this->date}&to={$this->date}")->assertJsonPath('data.total_outflows', '0.00');
    $this->postJson('/api/accounting/payments', ['kind' => 'payment', 'bill_id' => $bill, 'supplier_id' => $this->supplier->id, 'date' => $this->date, 'amount' => 500, 'method' => 'cash'])->assertUnprocessable();
    $this->patchJson("/api/accounting/payments/{$payment}/status", ['status' => 'cleared', 'cleared_date' => $this->date])->assertOk();
    $this->getJson("/api/accounting/document/{$bill}")->assertJsonPath('data.due', '400.00')->assertJsonPath('data.status', 'partially_paid');
    $this->getJson("/api/accounting/reports/cash-flow?from={$this->date}&to={$this->date}")->assertJsonPath('data.total_outflows', '600.00');
    $this->patchJson("/api/accounting/payments/{$payment}/status", ['status' => 'cleared', 'cleared_date' => $this->date])->assertUnprocessable();
});

it('adjusts advances once without duplicating cash and prevents cross supplier or excess allocations', function () {
    $bill = accountingBill($this);
    $advance = $this->postJson('/api/accounting/payments', ['kind' => 'advance', 'supplier_id' => $this->supplier->id, 'date' => $this->date, 'amount' => 800, 'method' => 'cash'])->assertCreated()->json('data.id');
    $this->postJson('/api/accounting/adjustments', ['advance_id' => $advance, 'bill_id' => $bill, 'date' => $this->date, 'amount' => 600])->assertCreated();
    $this->postJson('/api/accounting/adjustments', ['advance_id' => $advance, 'bill_id' => $bill, 'date' => $this->date, 'amount' => 300])->assertUnprocessable();
    $other = Supplier::create(['company_name' => 'Other supplier']);
    $otherBill = accountingBill($this, 'B-OTHER', 1000, $other->id);
    $this->postJson('/api/accounting/adjustments', ['advance_id' => $advance, 'bill_id' => $otherBill, 'date' => $this->date, 'amount' => 100])->assertUnprocessable();
    $this->getJson("/api/accounting/reports/cash-flow?from={$this->date}&to={$this->date}")->assertJsonPath('data.total_outflows', '800.00');
    $this->getJson("/api/accounting/reports/supplier-ledger?supplier_id={$this->supplier->id}&from={$this->date}&to={$this->date}")->assertJsonPath('data.closing_balance', '200.00');
    $this->getJson("/api/accounting/document/{$bill}")->assertJsonPath('data.due', '400.00');
    $this->postJson('/api/accounting/payments', ['kind' => 'refund', 'advance_id' => $advance, 'supplier_id' => $this->supplier->id, 'date' => $this->date, 'amount' => 200, 'method' => 'cash'])->assertCreated();
    $this->getJson("/api/accounting/reports/cash-flow?from={$this->date}&to={$this->date}")->assertJsonPath('data.total_inflows', '200.00');
});

it('reconciles IOUs and recognizes expenses only after settlement', function () {
    $id = $this->postJson('/api/accounting/documents/iou', ['number' => 'IOU-1', 'date' => $this->date, 'recipient' => 'Employee', 'amount' => 1000])->assertCreated()->json('data.id');
    $settlement = ['settled_date' => $this->date, 'returned_amount' => 100, 'reimbursement_amount' => 0,
        'lines' => [['head_id' => $this->head, 'description' => 'Hook expenses', 'quantity' => 2, 'rate' => 400]]];
    $this->postJson("/api/accounting/document/{$id}/settle", $settlement)->assertUnprocessable();
    $settlement['returned_amount'] = 200;
    $this->postJson("/api/accounting/document/{$id}/settle", $settlement)->assertOk()->assertJsonPath('data.status', 'settled');
    $this->postJson("/api/accounting/document/{$id}/settle", $settlement)->assertUnprocessable();
    $this->getJson("/api/accounting/reports/cash-flow?from={$this->date}&to={$this->date}")->assertJsonPath('data.total_outflows', '1000.00')->assertJsonPath('data.total_inflows', '200.00');
    $this->getJson('/api/accounting/reports/profit-loss?year='.now()->year)->assertJsonPath('data.months.'.(now()->month - 1).'.raw_material', '800.00');
});

it('calculates annual profit and loss with sales categories and unpaid expenses', function () {
    accountingBill($this, 'EXPENSE', 1000);
    $this->postJson('/api/accounting/sales', ['year' => now()->year, 'month' => now()->month, 'category' => 'hook', 'amount' => 5000])->assertOk();
    $this->postJson('/api/accounting/sales', ['year' => now()->year, 'month' => now()->month, 'category' => 'hook', 'amount' => 6000])->assertOk();
    $prefix = 'data.months.'.(now()->month - 1).'.';
    $this->getJson('/api/accounting/reports/profit-loss?year='.now()->year)->assertOk()->assertJsonCount(12, 'data.months')->assertJsonPath($prefix.'total_sales', '6000.00')->assertJsonPath($prefix.'gross_profit', '5000.00')->assertJsonPath($prefix.'net_profit', '5000.00')->assertJsonPath($prefix.'raw_material_ratio', 16.67);
    $this->getJson("/api/accounting/reports/cash-flow?from={$this->date}&to={$this->date}")->assertJsonPath('data.total_outflows', '0.00');
});

it('carries historical cash into opening balances and exports reports', function () {
    $this->postJson('/api/accounting/cash-entries', ['date' => now()->subDay()->toDateString(), 'kind' => 'opening_balance', 'direction' => 'in', 'amount' => 1000, 'reference' => 'Opening'])->assertCreated();
    $this->postJson('/api/accounting/cash-entries', ['date' => $this->date, 'kind' => 'receipt', 'direction' => 'in', 'amount' => 200, 'reference' => 'Receipt'])->assertCreated();
    $this->getJson("/api/accounting/reports/cash-flow?from={$this->date}&to={$this->date}")->assertJsonPath('data.opening_balance', '1000.00')->assertJsonPath('data.closing_balance', '1200.00');
    foreach (['profit-loss', 'cash-flow', 'ledger'] as $report) {
        $response = $this->get('/api/accounting/reports/'.$report.'?export=1')->assertOk()->assertDownload($report.'.xlsx');
        expect(substr($response->streamedContent(), 0, 2))->toBe('PK');
    }
    $this->get('/api/accounting/documents/iou?export=1')->assertOk()->assertDownload('iou-vouchers.xlsx');
});

it('validates purchase order suppliers and protects routes from unauthenticated access', function () {
    $po = $this->postJson('/api/accounting/documents/purchase_order', ['number' => 'PO-1', 'date' => $this->date, 'supplier_id' => $this->supplier->id, 'lines' => [['description' => 'Supplies', 'quantity' => 2, 'rate' => 50]]])->assertCreated()->json('data.id');
    $other = Supplier::create(['company_name' => 'Wrong supplier']);
    $this->postJson('/api/accounting/documents/bill', ['number' => 'WRONG', 'date' => $this->date, 'supplier_id' => $other->id, 'purchase_order_id' => $po, 'lines' => [['head_id' => $this->head, 'description' => 'Supplies', 'quantity' => 1, 'rate' => 50]]])->assertUnprocessable();
    auth('api')->forgetUser();
    $this->getJson('/api/accounting/bootstrap')->assertUnauthorized();
});

it('settles unused advances through a full return and reimburses overspent advances', function () {
    $first = $this->postJson('/api/accounting/documents/iou', ['number' => 'RETURN', 'date' => $this->date, 'recipient' => 'Employee', 'amount' => 500])->assertCreated()->json('data.id');
    $this->postJson("/api/accounting/document/{$first}/settle", ['settled_date' => $this->date, 'returned_amount' => 500, 'reimbursement_amount' => 0, 'lines' => []])->assertOk();
    $second = $this->postJson('/api/accounting/documents/iou', ['number' => 'EXCESS', 'date' => $this->date, 'recipient' => 'Employee', 'amount' => 500])->assertCreated()->json('data.id');
    $this->postJson("/api/accounting/document/{$second}/settle", ['settled_date' => $this->date, 'returned_amount' => 0, 'reimbursement_amount' => 100, 'lines' => [['head_id' => $this->head, 'quantity' => 1, 'rate' => 600]]])->assertOk();
    $this->getJson("/api/accounting/reports/cash-flow?from={$this->date}&to={$this->date}")->assertJsonPath('data.total_outflows', '1100.00')->assertJsonPath('data.total_inflows', '500.00');
});
