<?php

namespace App\Http\Controllers\Api\ProformaInvoice\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Http\Controllers\Api\Payment\Services\PaymentBalanceService;
use App\Models\ProformaInvoice;
use App\Models\CompanySetting;
use Illuminate\Http\JsonResponse;

class ProformaInvoiceShowService
{
    use ApiResponse;

    public function __construct(private readonly PaymentBalanceService $balanceService)
    {
    }

    public function handle(ProformaInvoice $proformaInvoice): JsonResponse
    {
        $this->balanceService->syncProformaInvoiceTotals($proformaInvoice);

        $proformaInvoice->refresh();
        $proformaInvoice->load([
            'customer',
            'order',
            'orders.customer',
            'orders.items.styles',
            'invoices.customer',
            'invoices.orders',
            'invoices.payments',
            'payments.invoice:id,invoice_number,currency,total_amount,payment_status',
            'creator:id,name,email',
            'items',
        ]);
        $proformaInvoice->setAttribute('company_setting', CompanySetting::query()->first());

        return $this->successResponse($proformaInvoice, 'Proforma invoice fetched successfully.');
    }
}
