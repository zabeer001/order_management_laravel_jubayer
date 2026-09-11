<?php

namespace App\Http\Controllers\Api\Order\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Order;
use Illuminate\Http\JsonResponse;

class OrderDeleteService
{
    use ApiResponse;

    public function handle(Order $order): JsonResponse
    {
        $order->delete();

        return $this->successResponse(null, 'Order deleted successfully.');
    }
}
