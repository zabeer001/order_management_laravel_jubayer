<?php

namespace App\Http\Controllers\Api\ProformaInvoice;

use App\Http\Controllers\Api\ProformaInvoice\Services\ProformaInvoiceDeleteService;
use App\Http\Controllers\Api\ProformaInvoice\Services\ProformaInvoiceIndexService;
use App\Http\Controllers\Api\ProformaInvoice\Services\ProformaInvoiceShowService;
use App\Http\Controllers\Api\ProformaInvoice\Services\ProformaInvoiceStoreService;
use App\Http\Controllers\Api\ProformaInvoice\Services\ProformaInvoiceUpdateService;
use App\Http\Controllers\Controller;
use App\Models\ProformaInvoice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProformaInvoiceController extends Controller
{
    public function __construct()
    {
        $this->middleware(['auth:api', 'active_account']);
        $this->middleware('throttle:60,1');
    }

    public function index(Request $request, ProformaInvoiceIndexService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function store(Request $request, ProformaInvoiceStoreService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function show(ProformaInvoice $proformaInvoice, ProformaInvoiceShowService $service): JsonResponse
    {
        return $service->handle($proformaInvoice);
    }

    public function update(Request $request, ProformaInvoice $proformaInvoice, ProformaInvoiceUpdateService $service): JsonResponse
    {
        return $service->handle($request, $proformaInvoice);
    }

    public function destroy(ProformaInvoice $proformaInvoice, ProformaInvoiceDeleteService $service): JsonResponse
    {
        return $service->handle($proformaInvoice);
    }
}
