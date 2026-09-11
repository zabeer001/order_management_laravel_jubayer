<?php

namespace App\Http\Controllers\Api\Payment;

use App\Http\Controllers\Api\Payment\Services\PaymentDeleteService;
use App\Http\Controllers\Api\Payment\Services\PaymentExportService;
use App\Http\Controllers\Api\Payment\Services\PaymentIndexService;
use App\Http\Controllers\Api\Payment\Services\PaymentShowService;
use App\Http\Controllers\Api\Payment\Services\PaymentStoreService;
use App\Http\Controllers\Api\Payment\Services\PaymentUpdateService;
use App\Http\Controllers\Controller;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PaymentController extends Controller
{
    public function __construct()
    {
        $this->middleware(['auth:api', 'active_account']);
        $this->middleware('throttle:60,1');
    }

    public function index(Request $request, PaymentIndexService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function export(Request $request, PaymentExportService $service): StreamedResponse
    {
        return $service->handle($request);
    }

    public function store(Request $request, PaymentStoreService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function show(Payment $payment, PaymentShowService $service): JsonResponse
    {
        return $service->handle($payment);
    }

    public function update(Request $request, Payment $payment, PaymentUpdateService $service): JsonResponse
    {
        return $service->handle($request, $payment);
    }

    public function destroy(Payment $payment, PaymentDeleteService $service): JsonResponse
    {
        return $service->handle($payment);
    }
}
