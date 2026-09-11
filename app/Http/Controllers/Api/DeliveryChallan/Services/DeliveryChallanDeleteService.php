<?php

namespace App\Http\Controllers\Api\DeliveryChallan\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\DeliveryChallan;
use App\Models\Order;
use App\Services\DeliveryChallans\VariantInventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DeliveryChallanDeleteService
{
    use ApiResponse;

    public function __construct(private readonly VariantInventoryService $inventoryService)
    {
    }

    public function handle(DeliveryChallan $deliveryChallan): JsonResponse
    {
        DB::transaction(function () use ($deliveryChallan): void {
            $order = Order::query()->lockForUpdate()->find($deliveryChallan->order_id);
            $deliveryChallan->delete();

            if ($order) {
                $this->inventoryService->syncOrderDeliveryStatus($order);
            }
        });

        return $this->successResponse(null, 'Delivery challan deleted successfully.');
    }
}
