<?php

namespace App\Http\Controllers\Api\Payment\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Invoice;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PaymentStoreService
{
    use ApiResponse;

    public function __construct(private readonly PaymentBalanceService $balanceService)
    {
    }

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate($this->rules());

        $payment = DB::transaction(function () use ($request, $validated): Payment {
            $invoice = $this->balanceService->assertPayable((int) $validated['invoice_id'], (float) ($validated['paid_amount'] ?? 0));
            $validated['proforma_invoice_id'] = $this->get_proforma_invoice_id((int) $validated['invoice_id']);
            $validated['created_by'] = $request->user()?->id;

            $payment = Payment::create($validated);
            $this->balanceService->syncInvoiceAndRelatedProforma($invoice);

            return $payment;
        });

        return $this->successResponse($payment->load(['invoice.customer', 'proformaInvoice.customer', 'creator:id,name']), 'Payment created successfully.', 201);
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(): array
    {
        return [
            'invoice_id' => ['required', 'integer', 'exists:invoices,id'],
            'payment_date' => ['nullable', 'date'],
            'paid_amount' => ['nullable', 'numeric', 'min:0'],
            'amount_in_words' => ['nullable', 'string'],
            'payment_method' => ['nullable', 'string', 'max:255'],
            'payment_note' => ['nullable', 'string'],
            'reference_number' => ['nullable', 'string', 'max:255'],
        ];
    }

    private function get_proforma_invoice_id(int $invoiceId): ?int
    {
        $invoice = Invoice::query()->findOrFail($invoiceId);

        return $invoice->proforma_invoice_id ? (int) $invoice->proforma_invoice_id : null;
    }
}
