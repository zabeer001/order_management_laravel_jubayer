<?php

use App\Models\CompanySetting;
use App\Models\Customer;
use App\Models\DeliveryChallan;
use App\Models\Invoice;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\ProformaInvoice;
use App\Models\User;

it('exports every invoice in the selected period with related order documents', function () {
    $user = User::factory()->create(['status' => 'active']);
    CompanySetting::create(['usd_to_bdt_rate' => 125]);
    $customer = Customer::create(['name' => 'Invoice Export Customer']);
    $order = Order::create([
        'customer_id' => $customer->id,
        'order_number' => 'ORD-INV-1',
        'order_date' => '2026-06-01',
        'delivery_date' => '2026-07-01',
        'po_number' => 'PO-INV',
        'work_order_number' => 'WO-INV',
        'reference_number' => 'REF-INV',
        'currency' => 'USD',
        'pp_qty' => 12,
        'yarn_qty' => 8,
        'material_amount' => 500,
        'status' => 'cancelled',
        'delivery_status' => 'delivered',
    ]);
    OrderItem::create([
        'order_id' => $order->id,
        'item_code' => 'ITEM-INV',
        'item_name' => 'Invoice Locket',
        'description' => 'Gold finish',
        'item_type' => 'Metal',
        'currency' => 'USD',
        'quantity' => 100,
        'unit_price' => 2.5,
        'line_total' => 250,
    ]);
    $pi = ProformaInvoice::create([
        'customer_id' => $customer->id,
        'order_id' => $order->id,
        'pi_number' => 'PI-INV-1',
        'pi_date' => '2026-06-05',
    ]);
    DeliveryChallan::create([
        'customer_id' => $customer->id,
        'order_id' => $order->id,
        'proforma_invoice_id' => $pi->id,
        'challan_number' => 'DC-INV-1',
        'challan_date' => '2026-06-20',
        'delivery_qty' => 25,
    ]);
    $invoice = Invoice::create([
        'customer_id' => $customer->id,
        'proforma_invoice_id' => $pi->id,
        'invoice_number' => 'INV-IN-PERIOD',
        'invoice_date' => '2026-07-15',
        'currency' => 'USD',
        'total_amount' => 1000,
        'lc_no' => 'LC-100',
        'lc_submission_date' => '2026-07-18',
        'status' => 'cancelled',
        'payment_status' => 'unpaid',
    ]);
    Payment::create([
        'invoice_id' => $invoice->id,
        'payment_date' => '2026-07-20',
        'paid_amount' => 250,
    ]);
    Payment::create([
        'invoice_id' => $invoice->id,
        'payment_date' => '2026-08-05',
        'paid_amount' => 100,
    ]);
    $invoice->orders()->attach($order->id);
    Invoice::create([
        'customer_id' => $customer->id,
        'invoice_number' => 'INV-OTHER-STATUS',
        'invoice_date' => '2026-07-20',
        'status' => 'void',
        'payment_status' => 'paid',
    ]);
    $bdtInvoice = Invoice::create([
        'customer_id' => $customer->id,
        'invoice_number' => 'INV-BDT-AS-IS',
        'invoice_date' => '2026-07-22',
        'currency' => 'BDT',
        'total_amount' => 54321,
    ]);
    Payment::create([
        'invoice_id' => $bdtInvoice->id,
        'payment_date' => '2026-07-23',
        'paid_amount' => 12345,
    ]);
    Invoice::create([
        'customer_id' => $customer->id,
        'invoice_number' => 'INV-OUTSIDE-PERIOD',
        'invoice_date' => '2026-08-01',
    ]);

    $content = $this->actingAs($user, 'api')
        ->get('/api/invoices/export/period?date_from=2026-07-01&date_to=2026-07-31')
        ->assertOk()
        ->assertHeader('content-type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        ->streamedContent();

    expect($content)
        ->toContain('<th>Order No</th>')
        ->toContain('<th>Delivery Challan No</th>')
        ->toContain('<th>Invoice No</th>')
        ->toContain('<th>Invoice Currency</th>')
        ->toContain('<th>Invoice Total (BDT Conversion)</th>')
        ->toContain('<th>Invoice Total (USD)</th>')
        ->toContain('<th>Paid Amount (BDT Conversion)</th>')
        ->toContain('<th>Paid Amount (USD)</th>')
        ->toContain('<th>Due Amount (BDT Conversion)</th>')
        ->toContain('<th>Due Amount (USD)</th>')
        ->toContain('<th>LC Submission Date</th>')
        ->toContain('ORD-INV-1')
        ->toContain('Invoice Locket - Gold finish')
        ->toContain('PO-INV / WO-INV / REF-INV')
        ->toContain('DC-INV-1')
        ->toContain('PI-INV-1')
        ->toContain('INV-IN-PERIOD')
        ->toContain('LC-100')
        ->toContain('<td>125000</td>')
        ->toContain('<td>43750</td>')
        ->toContain('<td>81250</td>')
        ->toContain('<td>350</td>')
        ->toContain('<td>650</td>')
        ->toContain('INV-BDT-AS-IS')
        ->toContain('<td>54321</td>')
        ->toContain('<td>12345</td>')
        ->toContain('<td>41976</td>')
        ->toContain('INV-OTHER-STATUS')
        ->not->toContain('INV-OUTSIDE-PERIOD');

    $dueContent = $this->actingAs($user, 'api')
        ->get('/api/invoices/export/period?date_from=2026-07-01&date_to=2026-07-31&payment_filter=due')
        ->assertOk()
        ->streamedContent();

    expect($dueContent)
        ->toContain('<th>Due Amount (BDT Conversion)</th>')
        ->toContain('<th>Due Amount (USD)</th>')
        ->toContain('INV-IN-PERIOD')
        ->toContain('INV-BDT-AS-IS')
        ->not->toContain('INV-OTHER-STATUS');

    $paidContent = $this->actingAs($user, 'api')
        ->get('/api/invoices/export/period?date_from=2026-07-01&date_to=2026-07-31&payment_filter=paid')
        ->assertOk()
        ->streamedContent();

    expect($paidContent)
        ->not->toContain('<th>Due Amount (BDT Conversion)</th>')
        ->not->toContain('<th>Due Amount (USD)</th>')
        ->toContain('INV-OTHER-STATUS')
        ->not->toContain('INV-BDT-AS-IS')
        ->not->toContain('INV-IN-PERIOD');
});

it('requires a valid invoice date period', function () {
    $user = User::factory()->create(['status' => 'active']);

    $this->actingAs($user, 'api')
        ->getJson('/api/invoices/export/period?date_from=2026-07-31&date_to=2026-07-01')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('date_to');
});

it('requires a supported invoice export payment filter', function () {
    $user = User::factory()->create(['status' => 'active']);

    $this->actingAs($user, 'api')
        ->getJson('/api/invoices/export/period?date_from=2026-07-01&date_to=2026-07-31&payment_filter=overdue')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('payment_filter');
});
