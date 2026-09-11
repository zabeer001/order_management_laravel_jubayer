<?php

namespace App\Http\Controllers\Api\RawMaterialPurchase;

use App\Http\Controllers\Api\RawMaterialPurchase\Services\RawMaterialPurchaseDeleteService;
use App\Http\Controllers\Api\RawMaterialPurchase\Services\RawMaterialPurchaseIndexService;
use App\Http\Controllers\Api\RawMaterialPurchase\Services\RawMaterialPurchaseShowService;
use App\Http\Controllers\Api\RawMaterialPurchase\Services\RawMaterialPurchaseStoreService;
use App\Http\Controllers\Api\RawMaterialPurchase\Services\RawMaterialPurchaseUpdateService;
use App\Http\Controllers\Controller;
use App\Models\RawMaterialPurchase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RawMaterialPurchaseController extends Controller
{
    public function __construct()
    {
        $this->middleware(['auth:api', 'active_account']);
        $this->middleware('throttle:60,1');
    }

    public function index(Request $request, RawMaterialPurchaseIndexService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function store(Request $request, RawMaterialPurchaseStoreService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function show(RawMaterialPurchase $rawMaterialPurchase, RawMaterialPurchaseShowService $service): JsonResponse
    {
        return $service->handle($rawMaterialPurchase);
    }

    public function update(Request $request, RawMaterialPurchase $rawMaterialPurchase, RawMaterialPurchaseUpdateService $service): JsonResponse
    {
        return $service->handle($request, $rawMaterialPurchase);
    }

    public function destroy(RawMaterialPurchase $rawMaterialPurchase, RawMaterialPurchaseDeleteService $service): JsonResponse
    {
        return $service->handle($rawMaterialPurchase);
    }
}
