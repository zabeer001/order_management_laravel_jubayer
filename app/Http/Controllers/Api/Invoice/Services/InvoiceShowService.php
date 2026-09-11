<?php

namespace App\Http\Controllers\Api\Invoice\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\CompanySetting;
use App\Models\Invoice;
use Illuminate\Http\JsonResponse;

class InvoiceShowService
{
    use ApiResponse;

    public function handle(Invoice $invoice): JsonResponse
    {
        $invoice->load([
            'customer',
            'proformaInvoice.customer',
            'proformaInvoice.order',
            'proformaInvoice.orders.customer',
            'proformaInvoice.orders.items.styles',
            'creator:id,name,email',
            'orders.customer',
            'orders.items.styles',
            'items',
            'payments',
        ]);
        $paidTotal = (float) $invoice->payments->sum('paid_amount');
        $totalAmount = (float) ($invoice->total_amount ?? 0);

        $invoice->setAttribute('paid_total', round($paidTotal, 2));
        $invoice->setAttribute('due_total', round(max($totalAmount - $paidTotal, 0), 2));
        $invoice->setAttribute('company_setting', CompanySetting::query()->first());

        return $this->successResponse($invoice, 'Invoice fetched successfully.');
    }
}
