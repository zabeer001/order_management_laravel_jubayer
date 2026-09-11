<?php

namespace App\Http\Controllers\Api\DeliveryChallan\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\DeliveryChallan;
use App\Services\DeliveryChallans\VariantInventoryService;
use Illuminate\Http\JsonResponse;

class DeliveryChallanShowService
{
    use ApiResponse;

    public function __construct(private readonly VariantInventoryService $inventoryService)
    {
    }

    public function handle(DeliveryChallan $deliveryChallan): JsonResponse
    {
        $deliveryChallan->load([
            'customer',
            'order.items.styles',
            'proformaInvoice.customer',
            'creator:id,name,email',
            'variantLines.variant',
        ]);
        $deliveryChallan->setAttribute(
            'variant_inventory',
            $this->inventoryService->forOrder($deliveryChallan->order)
        );

        return $this->successResponse($deliveryChallan, 'Delivery challan fetched successfully.');
    }
}
