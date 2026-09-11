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

class ProformaInvoiceStoreService
{
    use ApiResponse;

    public function __construct(
        private readonly PaymentBalanceService $balanceService,
        private readonly ProformaInvoiceWeightService $weightService,
        private readonly ProformaInvoiceAmountService $amountService,
    ) {
    }

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate($this->rules());
        $orderIds = $this->normalizeOrderIds($validated);
        $validated['created_by'] = $request->user()?->id;
        $validated['total_weight'] = $this->weightService->calculate($orderIds);

        $proformaInvoice = DB::transaction(function () use ($validated, $orderIds): ProformaInvoice {
            $proformaInvoiceData = Arr::except(
                $this->amountService->applyOrderTotals($validated, $orderIds),
                ['order_ids']
            );
            $proformaInvoice = ProformaInvoice::create($proformaInvoiceData);
            $proformaInvoice->orders()->sync($orderIds);

            return $proformaInvoice;
        });

        $proformaInvoice->orders()->get()->each(fn ($order) => $this->balanceService->syncOrderProformaTotals($order));

        return $this->successResponse($proformaInvoice->load(['customer', 'order', 'orders']), 'Proforma invoice created successfully.', 201);
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(): array
    {
        return [
            'order_id' => ['required', 'integer', 'exists:orders,id', Rule::unique('proforma_invoices', 'order_id')],
            'order_ids' => ['nullable', 'array', 'min:1'],
            'order_ids.*' => ['integer', 'distinct', 'exists:orders,id'],
            'customer_id' => ['required', 'integer', 'exists:customers,id'],
            'pi_number' => ['nullable', 'string', 'max:255', Rule::unique('proforma_invoices', 'pi_number')],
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
