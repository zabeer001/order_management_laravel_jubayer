<?php

namespace App\Http\Controllers\Api\Payment\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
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
            $paidAmount = (float) ($validated['paid_amount'] ?? 0);
            $invoice = null;

            if (! empty($validated['invoice_id'])) {
                $invoice = $this->balanceService->assertPayable((int) $validated['invoice_id'], $paidAmount);
                $validated['proforma_invoice_id'] ??= $invoice->proforma_invoice_id;
            } else {
                $validated['invoice_id'] = null;
            }

            if (empty($validated['proforma_invoice_id'])) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'proforma_invoice_id' => ['A proforma invoice is required.'],
                ]);
            }

            $proformaInvoice = $this->balanceService->assertProformaPayable((int) $validated['proforma_invoice_id'], $paidAmount);

            if ($invoice) {
                if ((int) $invoice->proforma_invoice_id !== $proformaInvoice->id) {
                    throw \Illuminate\Validation\ValidationException::withMessages([
                        'invoice_id' => ['The selected invoice does not belong to the selected proforma invoice.'],
                    ]);
                }
            }

            $validated['created_by'] = $request->user()?->id;

            $payment = Payment::create($validated);
            $this->balanceService->syncProformaInvoiceAndOrders($proformaInvoice);

            if ($invoice) {
                $this->balanceService->syncInvoiceAndRelatedProforma($invoice);
            }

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
