<?php

namespace App\Http\Controllers\Api\ProformaInvoice\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Http\Controllers\Api\Payment\Services\PaymentBalanceService;
use App\Models\ProformaInvoice;
use App\Services\ProformaInvoices\ProformaInvoiceAmountService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProformaInvoiceUpdateService
{
    use ApiResponse;

    public function __construct(
        private readonly PaymentBalanceService $balanceService,
        private readonly ProformaInvoiceWeightService $weightService,
        private readonly ProformaInvoiceAmountService $amountService,
    ) {
    }

    public function handle(Request $request, ProformaInvoice $proformaInvoice): JsonResponse
    {
        $validated = $request->validate($this->rules($proformaInvoice));
        $orderIds = $this->normalizeOrderIds($validated);
        $oldOrders = $proformaInvoice->orders()->get()->push($proformaInvoice->order)->filter()->unique('id')->values();
        $validated['bank_document_charge'] = array_key_exists('bank_document_charge', $validated)
            ? $validated['bank_document_charge']
            : $proformaInvoice->bank_document_charge;
        $validated['freight_courier_charge'] = array_key_exists('freight_courier_charge', $validated)
            ? $validated['freight_courier_charge']
            : $proformaInvoice->freight_courier_charge;
        $validated['total_weight'] = $this->weightService->calculate($orderIds);

        DB::transaction(function () use ($proformaInvoice, $validated, $orderIds): void {
            $proformaInvoiceData = Arr::except(
                $this->amountService->applyOrderTotals($validated, $orderIds),
                ['order_ids']
            );
            $proformaInvoice->update($proformaInvoiceData);
            $proformaInvoice->orders()->sync($orderIds);
        });

        $newOrders = $proformaInvoice->fresh()->orders()->get();
        $oldOrders->merge($newOrders)->unique('id')->each(fn ($order) => $this->balanceService->syncOrderProformaTotals($order));

        return $this->successResponse($proformaInvoice->fresh()->load(['customer', 'order', 'orders']), 'Proforma invoice updated successfully.');
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(ProformaInvoice $proformaInvoice): array
    {
        return [
            'order_id' => ['required', 'integer', 'exists:orders,id', Rule::unique('proforma_invoices', 'order_id')->ignore($proformaInvoice->id)],
            'order_ids' => ['nullable', 'array', 'min:1'],
            'order_ids.*' => ['integer', 'distinct', 'exists:orders,id'],
            'customer_id' => ['required', 'integer', 'exists:customers,id'],
            'pi_number' => ['nullable', 'string', 'max:255', Rule::unique('proforma_invoices', 'pi_number')->ignore($proformaInvoice->id)],
            'pi_date' => ['nullable', 'date'],
            'pi_expire_date' => ['nullable', 'date'],
            'delivery_date' => ['nullable', 'date'],
            'currency' => ['nullable', 'string', 'max:20'],
            'payment_type' => ['nullable', 'string', 'max:255'],
            'brand' => ['nullable', 'string', 'max:255'],
            'coordinator' => ['nullable', 'string', 'max:255'],
            'shipment_method' => ['nullable', 'string', 'max:255'],
            'shipping_terms' => ['nullable', 'string', 'max:255'],
            'country_of_origin' => ['nullable', 'string', 'max:255'],
            'conversion_rate' => ['nullable', 'numeric', 'min:0'],
            'subtotal' => ['nullable', 'numeric', 'min:0'],
            'bank_document_charge' => ['nullable', 'numeric', 'min:0'],
            'freight_courier_charge' => ['nullable', 'numeric', 'min:0'],
            'grand_total' => ['nullable', 'numeric', 'min:0'],
            'total_weight' => ['nullable', 'numeric', 'min:0'],
            'amount_in_words' => ['nullable', 'string'],
            'remarks' => ['nullable', 'string'],
            'terms_text' => ['nullable', 'string'],
            'status' => ['nullable', 'string', 'max:50'],
        ];
    }

    /**
     * @param array<string, mixed> $validated
     * @return array<int, int>
     */
    private function normalizeOrderIds(array $validated): array
    {
        $orderIds = collect($validated['order_ids'] ?? [])
            ->push($validated['order_id'])
            ->map(fn ($orderId) => (int) $orderId)
            ->filter()
            ->unique()
            ->values()
            ->all();

        return $orderIds === [] ? [(int) $validated['order_id']] : $orderIds;
    }

}
