<?php

namespace App\Http\Controllers\Api\Payment\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PaymentUpdateService
{
    use ApiResponse;

    public function __construct(private readonly PaymentBalanceService $balanceService)
    {
    }

    public function handle(Request $request, Payment $payment): JsonResponse
    {
        $validated = $request->validate($this->rules());

        $payment = DB::transaction(function () use ($payment, $validated): Payment {
            $oldInvoice = $payment->invoice;
            $newInvoice = $this->balanceService->assertPayable((int) $validated['invoice_id'], (float) ($validated['paid_amount'] ?? 0), $payment->id);
            $validated['proforma_invoice_id'] = $newInvoice->proforma_invoice_id;

            $payment->update($validated);
            $this->balanceService->syncInvoiceAndRelatedProforma($newInvoice);

            if ($oldInvoice && $oldInvoice->id !== $newInvoice->id) {
                $this->balanceService->syncInvoiceAndRelatedProforma($oldInvoice);
            }

            return $payment;
        });

        return $this->successResponse($payment->fresh()->load(['invoice.customer', 'proformaInvoice.customer', 'creator:id,name']), 'Payment updated successfully.');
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
}
