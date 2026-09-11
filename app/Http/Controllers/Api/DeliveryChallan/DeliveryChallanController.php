<?php

namespace App\Http\Controllers\Api\DeliveryChallan;

use App\Http\Controllers\Api\DeliveryChallan\Services\DeliveryChallanDeleteService;
use App\Http\Controllers\Api\DeliveryChallan\Services\DeliveryChallanExportService;
use App\Http\Controllers\Api\DeliveryChallan\Services\DeliveryChallanIndexService;
use App\Http\Controllers\Api\DeliveryChallan\Services\DeliveryChallanShowService;
use App\Http\Controllers\Api\DeliveryChallan\Services\DeliveryChallanStoreService;
use App\Http\Controllers\Api\DeliveryChallan\Services\DeliveryChallanUpdateService;
use App\Http\Controllers\Controller;
use App\Models\DeliveryChallan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DeliveryChallanController extends Controller
{
    public function __construct()
    {
        $this->middleware(['auth:api', 'active_account']);
        $this->middleware('throttle:60,1');
    }

    public function index(Request $request, DeliveryChallanIndexService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function exportOrderChallans(Request $request, DeliveryChallanExportService $service): StreamedResponse
    {
        return $service->handle($request);
    }

    public function store(Request $request, DeliveryChallanStoreService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function show(DeliveryChallan $deliveryChallan, DeliveryChallanShowService $service): JsonResponse
    {
        return $service->handle($deliveryChallan);
    }

    public function update(Request $request, DeliveryChallan $deliveryChallan, DeliveryChallanUpdateService $service): JsonResponse
    {
        return $service->handle($request, $deliveryChallan);
    }

    public function destroy(DeliveryChallan $deliveryChallan, DeliveryChallanDeleteService $service): JsonResponse
    {
        return $service->handle($deliveryChallan);
    }
}
