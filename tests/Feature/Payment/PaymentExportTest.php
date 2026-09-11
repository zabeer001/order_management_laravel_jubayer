<?php

use App\Models\Customer;
use App\Models\DeliveryChallan;
use App\Models\Invoice;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\ProformaInvoice;
use App\Models\User;

it('exports payments in the selected period with all related documents', function () {
    $user = User::factory()->create(['status' => 'active']);
    $customer = Customer::create(['name' => 'Payment Export Customer']);
    $order = Order::create([
        'customer_id' => $customer->id,
        'order_number' => 'ORD-PAY-1',
        'order_date' => '2026-06-01',
        'delivery_date' => '2026-07-01',
        'po_number' => 'PO-PAY',
        'work_order_number' => 'WO-PAY',
        'reference_number' => 'REF-PAY',
        'currency' => 'USD',
        'pp_qty' => 12,
        'yarn_qty' => 8,
        'material_amount' => 500,
        'status' => 'cancelled',
        'delivery_status' => 'delivered',
    ]);
    OrderItem::create([
        'order_id' => $order->id,
        'item_code' => 'ITEM-PAY',
        'item_name' => 'Payment Locket',
        'description' => 'Silver finish',
        'item_type' => 'Metal',
        'currency' => 'USD',
        'quantity' => 100,
        'unit_price' => 2.5,
        'line_total' => 250,
    ]);
    $pi = ProformaInvoice::create([
        'customer_id' => $customer->id,
        'order_id' => $order->id,
        'pi_number' => 'PI-PAY-1',
        'pi_date' => '2026-06-05',
    ]);
    DeliveryChallan::create([
        'customer_id' => $customer->id,
        'order_id' => $order->id,
        'proforma_invoice_id' => $pi->id,
        'challan_number' => 'DC-PAY-1',
        'challan_date' => '2026-06-20',
        'delivery_qty' => 25,
    ]);
    $invoice = Invoice::create([
        'customer_id' => $customer->id,
        'proforma_invoice_id' => $pi->id,
        'invoice_number' => 'INV-PAY-1',
        'invoice_date' => '2026-07-15',
        'currency' => 'USD',
        'lc_no' => 'LC-PAY-1',
        'lc_submission_date' => '2026-07-18',
        'status' => 'cancelled',
        'payment_status' => 'unpaid',
    ]);
    $invoice->orders()->attach($order->id);
    Payment::create([
        'invoice_id' => $invoice->id,
        'proforma_invoice_id' => $pi->id,
        'payment_date' => '2026-07-25',
        'payment_method' => 'Bank Transfer',
        'reference_number' => 'PAY-REF-1',
        'paid_amount' => 100,
    ]);
    Payment::create([
        'invoice_id' => $invoice->id,
        'payment_date' => '2026-08-01',
        'payment_method' => 'Cash',
        'reference_number' => 'PAY-OUTSIDE',
        'paid_amount' => 50,
    ]);

    $content = $this->actingAs($user, 'api')
        ->get('/api/payments/export/period?date_from=2026-07-01&date_to=2026-07-31')
        ->assertOk()
        ->assertHeader('content-type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        ->streamedContent();

    expect($content)
        ->toContain('<th>Order No</th>')
        ->toContain('<th>Document Submission Date</th>')
        ->toContain('<th>Payment Date</th>')
        ->toContain('<th>Payment Reference No</th>')
        ->toContain('<th>Invoice Currency</th>')
        ->toContain('<th>Payment Amount (BDT)</th>')
        ->toContain('<th>Payment Amount (USD)</th>')
        ->toContain('ORD-PAY-1')
        ->toContain('Payment Locket - Silver finish')
        ->toContain('DC-PAY-1')
        ->toContain('PI-PAY-1')
        ->toContain('INV-PAY-1')
        ->toContain('LC-PAY-1')
        ->toContain('Bank Transfer')
        ->toContain('PAY-REF-1')
        ->toContain('<td>USD</td>')
        ->toContain('<td>100.0000000000</td>')
        ->not->toContain('PAY-OUTSIDE');
});

it('requires a valid payment date period', function () {
    $user = User::factory()->create(['status' => 'active']);

    $this->actingAs($user, 'api')
        ->getJson('/api/payments/export/period?date_from=2026-07-31&date_to=2026-07-01')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('date_to');
});
