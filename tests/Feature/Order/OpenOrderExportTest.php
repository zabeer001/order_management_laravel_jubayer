<?php

use App\Models\Customer;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\User;

it('exports open orders with order columns and excludes cancelled and delivered orders', function () {
    $user = User::factory()->create(['status' => 'active']);
    $customer = Customer::create(['name' => 'Open Order Customer']);
    $openOrder = Order::create([
        'customer_id' => $customer->id,
        'order_number' => 'ORD-OPEN',
        'production_order_number' => 'PROD-OPEN',
        'order_date' => '2026-07-01',
        'delivery_date' => '2026-08-01',
        'po_number' => 'PO-10',
        'work_order_number' => 'WO-10',
        'reference_number' => 'REF-10',
        'currency' => 'USD',
        'pp_qty' => 12,
        'yarn_qty' => 8,
        'material_amount' => 500,
        'status' => 'processing',
        'delivery_status' => 'partial',
    ]);
    OrderItem::create([
        'order_id' => $openOrder->id,
        'item_code' => 'ITEM-10',
        'item_name' => 'Locket',
        'description' => 'Silver finish',
        'item_type' => 'Metal',
        'currency' => 'USD',
        'quantity' => 100,
        'unit_price' => 2.5,
        'line_total' => 250,
    ]);

    foreach ([
        ['order_number' => 'ORD-CANCELLED', 'status' => 'cancelled', 'delivery_status' => 'pending'],
        ['order_number' => 'ORD-DELIVERED', 'status' => 'processing', 'delivery_status' => 'delivered'],
    ] as $attributes) {
        Order::create(['customer_id' => $customer->id, ...$attributes]);
    }

    $content = $this->actingAs($user, 'api')
        ->get('/api/orders/export/open-orders')
        ->assertOk()
        ->assertHeader('content-type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        ->streamedContent();

    expect($content)
        ->toContain('<th>Order Number</th>')
        ->toContain('<th>Order Received Date</th>')
        ->toContain('<th>Currency</th>')
        ->toContain('<th>Amount (BDT)</th>')
        ->toContain('<th>Amount (USD)</th>')
        ->toContain('<th>Material Amount (USD)</th>')
        ->not->toContain('<th>Delivery Challan No</th>')
        ->toContain('ORD-OPEN')
        ->not->toContain('PROD-OPEN')
        ->toContain('Open Order Customer')
        ->toContain('Locket - Silver finish')
        ->toContain('PO-10 / WO-10 / REF-10')
        ->toContain('<td>USD</td>')
        ->not->toContain('ORD-CANCELLED')
        ->not->toContain('ORD-DELIVERED');
});
