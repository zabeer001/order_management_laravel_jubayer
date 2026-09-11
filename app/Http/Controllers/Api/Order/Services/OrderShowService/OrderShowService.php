<?php

namespace App\Http\Controllers\Api\Order\Services\OrderShowService;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\CompanySetting;
use App\Models\Order;
use App\Services\DeliveryChallans\VariantInventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Validator;

class OrderShowService
{
    use ApiResponse;

    public function __construct(private readonly VariantInventoryService $inventoryService)
    {
    }

    public function handle(Order $order): JsonResponse
    {
        $this->validateOrderId($order);

        $order->load([
            'customer',
            'creator:id,name,email',
            'items.styles',
            'proformaInvoice',
            'deliveryChallans.variantLines',
            'rawMaterialPurchases.supplier',
            'rawMaterialPurchases.items.rawMaterial',
            'invoice.orders:id,invoice_id,order_number,status,delivery_status',
            'invoice.payments.creator:id,name',
            'invoice.creator:id,name',
            'invoices.orders:id,order_number,status,delivery_status',
            'invoices.payments.creator:id,name',
            'invoices.creator:id,name',
        ]);
        $order->setAttribute('variant_delivery_inventory', $this->inventoryService->forOrder($order));
        $order->setAttribute('company_setting', CompanySetting::query()->first());

        return $this->successResponse(
            OrderShowResource::make($order)->resolve(),
            'Order fetched successfully.'
        );
    }

    private function validateOrderId(Order $order): void
    {
        Validator::make(
            [
                'id' => $order->id,
            ],
            [
                'id' => [
                    'required',
                    'integer',
                    'min:1',
                    'max:999999999',
                ],
            ]
        )->validate();
        // order/hackingstrin
    }
}
