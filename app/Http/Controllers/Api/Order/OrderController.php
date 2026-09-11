<?php

namespace App\Http\Controllers\Api\Order;

use App\Http\Controllers\Api\Order\Services\OrderDeleteService;
use App\Http\Controllers\Api\Order\Services\OrderIndexService\OrderIndexService;
use App\Http\Controllers\Api\Order\Services\OrderShowService\OrderShowService;
use App\Http\Controllers\Api\Order\Services\OrderStoreService;
use App\Http\Controllers\Api\Order\Services\OrderUpdateService;
use App\Http\Controllers\Api\Order\Services\OpenOrderExportService;
use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class OrderController extends Controller
{
    public function __construct()
    {
        $this->middleware(['auth:api', 'active_account']);
        $this->middleware('throttle:60,1');
    }

    public function index(Request $request, OrderIndexService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function exportOpenOrders(OpenOrderExportService $service): StreamedResponse
    {
        return $service->handle();
    }

    public function show(Order $order, OrderShowService $service): JsonResponse
    {
        return $service->handle($order);
    }

    public function store(Request $request, OrderStoreService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function update(Request $request, Order $order, OrderUpdateService $service): JsonResponse
    {
        return $service->handle($request, $order);
    }

    public function destroy(Order $order, OrderDeleteService $service): JsonResponse
    {
        return $service->handle($order);
    }
}
