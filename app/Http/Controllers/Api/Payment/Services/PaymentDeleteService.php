<?php

namespace App\Http\Controllers\Api\Payment\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Invoice;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;

class PaymentDeleteService
{
    use ApiResponse;

    public function __construct(private readonly PaymentBalanceService $balanceService)
    {
    }

    public function handle(Payment $payment): JsonResponse
    {
        $invoice = $payment->invoice;

        $payment->delete();

        if ($invoice instanceof Invoice) {
            $this->balanceService->syncInvoiceAndRelatedProforma($invoice);
        }

        return $this->successResponse(null, 'Payment deleted successfully.');
    }
}
