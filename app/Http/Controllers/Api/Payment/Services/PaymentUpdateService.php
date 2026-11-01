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
            $oldProformaInvoice = $payment->proformaInvoice;
            $paidAmount = (float) ($validated['paid_amount'] ?? 0);
            $newInvoice = null;

            if (! empty($validated['invoice_id'])) {
                $newInvoice = $this->balanceService->assertPayable((int) $validated['invoice_id'], $paidAmount, $payment->id);
                $validated['proforma_invoice_id'] ??= $newInvoice->proforma_invoice_id;
            } else {
                $validated['invoice_id'] = null;
            }

            if (empty($validated['proforma_invoice_id'])) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'proforma_invoice_id' => ['A proforma invoice is required.'],
                ]);
            }

            $newProformaInvoice = $this->balanceService->assertProformaPayable((int) $validated['proforma_invoice_id'], $paidAmount, $payment->id);

            if ($newInvoice) {
                if ((int) $newInvoice->proforma_invoice_id !== $newProformaInvoice->id) {
                    throw \Illuminate\Validation\ValidationException::withMessages([
                        'invoice_id' => ['The selected invoice does not belong to the selected proforma invoice.'],
                    ]);
                }
            }

            $payment->update($validated);
            $this->balanceService->syncProformaInvoiceAndOrders($newProformaInvoice);

            if ($newInvoice) {
                $this->balanceService->syncInvoiceAndRelatedProforma($newInvoice);
            }

            if ($oldInvoice && $oldInvoice->id !== $newInvoice?->id) {
                $this->balanceService->syncInvoiceAndRelatedProforma($oldInvoice);
            }

            if ($oldProformaInvoice && $oldProformaInvoice->id !== $newProformaInvoice->id) {
                $this->balanceService->syncProformaInvoiceAndOrders($oldProformaInvoice);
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
            'invoice_id' => ['nullable', 'required_without:proforma_invoice_id', 'integer', 'exists:invoices,id'],
            'proforma_invoice_id' => ['nullable', 'required_without:invoice_id', 'integer', 'exists:proforma_invoices,id'],
            'payment_date' => ['nullable', 'date'],
            'paid_amount' => ['nullable', 'numeric', 'min:0'],
            'amount_in_words' => ['nullable', 'string'],
            'payment_method' => ['nullable', 'string', 'max:255'],
            'payment_note' => ['nullable', 'string'],
            'reference_number' => ['nullable', 'string', 'max:255'],
        ];
    }
}
