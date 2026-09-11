<?php

use App\Models\Customer;
use App\Models\DeliveryChallan;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProformaInvoice;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

it('exports challans for orders regardless of order or delivery status', function () {
    $user = User::create([
        'name' => 'Order Export User',
        'email' => fake()->unique()->safeEmail(),
        'role' => 'user',
        'status' => 'active',
        'email_verified_at' => now(),
        'password' => Hash::make('password'),
    ]);
    $customer = Customer::create(['name' => 'Export Customer']);

    $activeOrder = Order::create([
        'customer_id' => $customer->id,
        'order_number' => 'ORD-ACTIVE',
        'production_order_number' => 'PROD-ACTIVE',
        'order_date' => '2026-07-01',
        'delivery_date' => '2026-08-01',
        'po_number' => 'PO-1',
        'work_order_number' => 'WO-1',
        'reference_number' => 'REF-1',
        'currency' => 'USD',
        'pp_qty' => 12,
        'yarn_qty' => 8,
        'material_amount' => 500,
        'status' => 'processing',
        'delivery_status' => 'partial',
    ]);
    OrderItem::create([
        'order_id' => $activeOrder->id,
        'item_code' => 'ITEM-1',
        'item_name' => 'Locket',
        'description' => 'Silver finish',
        'item_type' => 'Metal',
        'currency' => 'USD',
        'quantity' => 100,
        'unit_price' => 2.5,
        'line_total' => 250,
    ]);
    $proformaInvoice = ProformaInvoice::create([
        'order_id' => $activeOrder->id,
        'customer_id' => $customer->id,
        'pi_number' => 'PI-1',
        'pi_date' => '2026-07-05',
    ]);
    DeliveryChallan::create([
        'customer_id' => $customer->id,
        'order_id' => $activeOrder->id,
        'proforma_invoice_id' => $proformaInvoice->id,
        'challan_number' => 'DC-1',
        'challan_date' => '2026-07-20',
        'delivery_qty' => 25,
    ]);

    foreach ([
        ['order_number' => 'ORD-CANCELLED', 'status' => 'cancelled', 'delivery_status' => 'pending'],
        ['order_number' => 'ORD-DELIVERED', 'status' => 'processing', 'delivery_status' => 'delivered'],
    ] as $index => $attributes) {
        $order = Order::create(['customer_id' => $customer->id, ...$attributes]);
        DeliveryChallan::create([
            'customer_id' => $customer->id,
            'order_id' => $order->id,
            'challan_number' => 'DC-STATUS-'.($index + 1),
            'challan_date' => '2026-07-21',
            'delivery_qty' => 1,
        ]);
    }

    $response = $this->actingAs($user, 'api')->get('/api/delivery-challans/export/order-challans');

    $response->assertOk()
        ->assertHeader('content-type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

    $csv = $response->streamedContent();

    expect($csv)
        ->toContain('th{background:#dc2626;color:#fff;font-weight:bold}')
        ->toContain('<th>Order Number</th>')
        ->toContain('<th>Order Received Date</th>')
        ->toContain('<th>Currency</th>')
        ->toContain('<th>Amount (BDT)</th>')
        ->toContain('<th>Amount (USD)</th>')
        ->toContain('<th>Material Amount (USD)</th>')
        ->toContain('ORD-ACTIVE')
        ->not->toContain('PROD-ACTIVE')
        ->toContain('Locket - Silver finish')
        ->toContain('PO-1 / WO-1 / REF-1')
        ->toContain('DC-1')
        ->toContain('2026-07-20')
        ->toContain('PI-1')
        ->toContain('2026-07-05')
        ->toContain('ORD-CANCELLED')
        ->toContain('ORD-DELIVERED');
});

it('filters the export by customer and challan date', function () {
    $user = User::factory()->create(['status' => 'active']);
    $includedCustomer = Customer::create(['name' => 'Included Customer']);
    $excludedCustomer = Customer::create(['name' => 'Excluded Customer']);

    foreach ([
        [$includedCustomer, 'ORD-IN-RANGE', '2026-07-15'],
        [$includedCustomer, 'ORD-OUT-OF-RANGE', '2026-06-30'],
        [$excludedCustomer, 'ORD-WRONG-CUSTOMER', '2026-07-15'],
    ] as [$customer, $orderNumber, $challanDate]) {
        $order = Order::create([
            'customer_id' => $customer->id,
            'order_number' => $orderNumber,
            'status' => 'processing',
            'delivery_status' => 'partial',
        ]);
        DeliveryChallan::create([
            'customer_id' => $customer->id,
            'order_id' => $order->id,
            'challan_number' => "DC-{$orderNumber}",
            'challan_date' => $challanDate,
            'delivery_qty' => 1,
        ]);
    }

    $response = $this->actingAs($user, 'api')->get(
        "/api/delivery-challans/export/order-challans?customer_id={$includedCustomer->id}&challan_date_from=2026-07-01&challan_date_to=2026-07-31"
    );

    $csv = $response->assertOk()->streamedContent();

    expect($csv)
        ->toContain('ORD-IN-RANGE')
        ->not->toContain('ORD-OUT-OF-RANGE')
        ->not->toContain('ORD-WRONG-CUSTOMER');
});
