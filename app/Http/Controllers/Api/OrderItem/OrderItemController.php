<?php

namespace App\Http\Controllers\Api\OrderItem;

use App\Http\Controllers\Api\OrderItem\Services\OrderItemStoreService;
use App\Http\Controllers\Api\OrderItem\Services\OrderItemUpdateService;
use App\Http\Controllers\Controller;
use App\Models\OrderItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderItemController extends Controller
{
    public function __construct()
    {
        $this->middleware(['auth:api', 'active_account']);
        $this->middleware('throttle:60,1');
    }

    public function store(Request $request, OrderItemStoreService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function update(Request $request, OrderItem $orderItem, OrderItemUpdateService $service): JsonResponse
    {
        return $service->handle($request, $orderItem);
    }
}
