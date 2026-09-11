<?php

namespace App\Http\Controllers\Api\RawMaterial;

use App\Http\Controllers\Api\RawMaterial\Services\RawMaterialDeleteService;
use App\Http\Controllers\Api\RawMaterial\Services\RawMaterialIndexService;
use App\Http\Controllers\Api\RawMaterial\Services\RawMaterialShowService;
use App\Http\Controllers\Api\RawMaterial\Services\RawMaterialStoreService;
use App\Http\Controllers\Api\RawMaterial\Services\RawMaterialUpdateService;
use App\Http\Controllers\Controller;
use App\Models\RawMaterial;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RawMaterialController extends Controller
{
    public function __construct()
    {
        $this->middleware(['auth:api', 'active_account']);
        $this->middleware('throttle:60,1');
    }

    public function index(Request $request, RawMaterialIndexService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function store(Request $request, RawMaterialStoreService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function show(RawMaterial $rawMaterial, RawMaterialShowService $service): JsonResponse
    {
        return $service->handle($rawMaterial);
    }

    public function update(Request $request, RawMaterial $rawMaterial, RawMaterialUpdateService $service): JsonResponse
    {
        return $service->handle($request, $rawMaterial);
    }

    public function destroy(RawMaterial $rawMaterial, RawMaterialDeleteService $service): JsonResponse
    {
        return $service->handle($rawMaterial);
    }
}
