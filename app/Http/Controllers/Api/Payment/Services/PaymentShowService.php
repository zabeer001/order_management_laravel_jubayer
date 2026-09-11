<?php

namespace App\Http\Controllers\Api\Payment\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;

class PaymentShowService
{
    use ApiResponse;

    public function handle(Payment $payment): JsonResponse
    {
        $payment->load([
            'invoice.customer',
            'proformaInvoice.customer',
            'creator:id,name,email',
        ]);

        return $this->successResponse($payment, 'Payment fetched successfully.');
    }
}
