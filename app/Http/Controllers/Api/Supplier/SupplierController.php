<?php

namespace App\Http\Controllers\Api\Supplier;

use App\Http\Controllers\Api\Supplier\Services\SupplierDeleteService;
use App\Http\Controllers\Api\Supplier\Services\SupplierIndexService;
use App\Http\Controllers\Api\Supplier\Services\SupplierShowService;
use App\Http\Controllers\Api\Supplier\Services\SupplierStoreService;
use App\Http\Controllers\Api\Supplier\Services\SupplierUpdateService;
use App\Http\Controllers\Controller;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupplierController extends Controller
{
    public function __construct()
    {
        $this->middleware(['auth:api', 'active_account']);
        $this->middleware('throttle:60,1');
    }

    public function index(Request $request, SupplierIndexService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function store(Request $request, SupplierStoreService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function show(Supplier $supplier, SupplierShowService $service): JsonResponse
    {
        return $service->handle($supplier);
    }

    public function update(Request $request, Supplier $supplier, SupplierUpdateService $service): JsonResponse
    {
        return $service->handle($request, $supplier);
    }

    public function destroy(Supplier $supplier, SupplierDeleteService $service): JsonResponse
    {
        return $service->handle($supplier);
    }
}
