<?php

namespace App\Http\Controllers\Api\Invoice;

use App\Http\Controllers\Api\Invoice\Services\InvoiceDeleteService;
use App\Http\Controllers\Api\Invoice\Services\InvoiceExportService;
use App\Http\Controllers\Api\Invoice\Services\InvoiceIndexService;
use App\Http\Controllers\Api\Invoice\Services\InvoiceShowService;
use App\Http\Controllers\Api\Invoice\Services\InvoiceStoreService;
use App\Http\Controllers\Api\Invoice\Services\InvoiceUpdateService;
use App\Http\Controllers\Controller;
use App\Models\Invoice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class InvoiceController extends Controller
{
    public function __construct()
    {
        $this->middleware(['auth:api', 'active_account']);
        $this->middleware('throttle:60,1');
    }

    public function index(Request $request, InvoiceIndexService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function export(Request $request, InvoiceExportService $service): StreamedResponse
    {
        return $service->handle($request);
    }

    public function store(Request $request, InvoiceStoreService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function show(Invoice $invoice, InvoiceShowService $service): JsonResponse
    {
        return $service->handle($invoice);
    }

    public function update(Request $request, Invoice $invoice, InvoiceUpdateService $service): JsonResponse
    {
        return $service->handle($request, $invoice);
    }

    public function destroy(Invoice $invoice, InvoiceDeleteService $service): JsonResponse
    {
        return $service->handle($invoice);
    }
}
