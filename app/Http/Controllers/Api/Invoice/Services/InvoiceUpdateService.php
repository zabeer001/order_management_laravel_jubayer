<?php

namespace App\Http\Controllers\Api\Invoice\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Http\Controllers\Api\Payment\Services\PaymentBalanceService;
use App\Models\Invoice;
use App\Models\ProformaInvoice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class InvoiceUpdateService
{
    use ApiResponse;

    public function __construct(private readonly PaymentBalanceService $balanceService)
    {
    }

    public function handle(Request $request, Invoice $invoice): JsonResponse
    {
        $validated = $request->validate($this->rules($invoice));

        $invoice->update($validated);
        $this->balanceService->syncInvoiceAndRelatedProforma($invoice);

        if ($invoice->proforma_invoice_id) {
            $this->balanceService->syncProformaInvoiceTotals(ProformaInvoice::findOrFail($invoice->proforma_invoice_id));
        }

        return $this->successResponse($invoice->fresh()->load(['customer', 'proformaInvoice']), 'Invoice updated successfully.');
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(Invoice $invoice): array
    {
        return [
            'customer_id' => ['required', 'integer', 'exists:customers,id'],
            'proforma_invoice_id' => ['nullable', 'integer', 'exists:proforma_invoices,id'],
            'invoice_number' => ['nullable', 'string', 'max:255', Rule::unique('invoices', 'invoice_number')->ignore($invoice->id)],
            'lc_no' => ['nullable', 'string', 'max:255'],
            'lc_submission_date' => ['nullable', 'date'],
            'document_type' => ['nullable', 'string', 'max:255'],
            'invoice_date' => ['nullable', 'date'],
            'currency' => ['nullable', 'string', Rule::in(['BDT', 'USD'])],
            'payment_type' => ['nullable', 'string', 'max:255'],
            'conversion_rate' => ['nullable', 'numeric', 'min:0'],
            'total_amount' => ['nullable', 'numeric', 'min:0'],
            'amount_in_words' => ['nullable', 'string'],
            'remarks' => ['nullable', 'string'],
            'terms_text' => ['nullable', 'string'],
            'payment_status' => ['nullable', 'string', 'max:50'],
            'status' => ['nullable', 'string', 'max:50'],
        ];
    }
}
