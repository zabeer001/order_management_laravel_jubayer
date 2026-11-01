<?php

namespace App\Http\Controllers\Api\Payment\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\ProformaInvoice;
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
        $proformaInvoice = $payment->proformaInvoice;

        $payment->delete();

        if ($invoice instanceof Invoice) {
            $this->balanceService->syncInvoiceAndRelatedProforma($invoice);
        }

        if ($proformaInvoice instanceof ProformaInvoice) {
            $this->balanceService->syncProformaInvoiceAndOrders($proformaInvoice);
        }

        return $this->successResponse(null, 'Payment deleted successfully.');
    }
}
