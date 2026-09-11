<?php

namespace App\Http\Controllers\Api\RawMaterialPurchase\Services\Concerns;

use App\Models\RawMaterialPurchase;
use Illuminate\Validation\Rule;

trait HandlesRawMaterialPurchase
{
    /**
     * @return array<string, mixed>
     */
    private function rules(?RawMaterialPurchase $purchase = null): array
    {
        $purchaseId = $purchase?->id;

        return [
            'supplier_id' => ['required', 'integer', 'exists:suppliers,id'],
            'order_id' => ['nullable', 'integer', 'exists:orders,id'],
            'purchase_number' => ['nullable', 'string', 'max:255', Rule::unique('raw_material_purchases', 'purchase_number')->ignore($purchaseId)],
            'source_type' => ['nullable', 'string', Rule::in(['local_purchase', 'import'])],
            'payment_mode' => ['nullable', 'string', Rule::in(['cash', 'lc'])],
            'lc_type' => ['nullable', Rule::in(['own_lc'])],
            'purchase_date' => ['nullable', 'date'],
            'currency' => ['nullable', 'string', Rule::in(['BDT', 'USD'])],
            'exchange_rate' => ['nullable', 'numeric', 'min:0'],
            'tax_amount' => ['nullable', 'numeric', 'min:0'],
            'shipping_cost' => ['nullable', 'numeric', 'min:0'],
            'customs_cost' => ['nullable', 'numeric', 'min:0'],
            'other_cost' => ['nullable', 'numeric', 'min:0'],
            'status' => ['nullable', 'string', 'max:50'],
            'remarks' => ['nullable', 'string'],
            'lc_number' => ['nullable', 'string', 'max:255'],
            'lc_bank_name' => ['nullable', 'string', 'max:255'],
            'lc_opening_date' => ['nullable', 'date'],
            'lc_value' => ['nullable', 'numeric', 'min:0'],
            'lc_currency' => ['nullable', 'string', Rule::in(['BDT', 'USD'])],
            'lc_margin_amount' => ['nullable', 'numeric', 'min:0'],
            'lc_charges' => ['nullable', 'numeric', 'min:0'],
            'shipment_date' => ['nullable', 'date'],
            'expected_arrival_date' => ['nullable', 'date'],
            'import_document_number' => ['nullable', 'string', 'max:255'],
            'expiry_date' => ['nullable', 'date'],
            'last_shipment_date' => ['nullable', 'date'],
            'items' => ['nullable', 'array'],
            'items.*.raw_material_id' => ['required', 'integer', 'exists:raw_materials,id'],
            'items.*.received_quantity' => ['nullable', 'numeric', 'min:0'],
            'items.*.description' => ['nullable', 'string'],
            'items.*.unit' => ['nullable', 'string', 'max:50'],
            'items.*.quantity' => ['nullable', 'numeric', 'min:0'],
            'items.*.remarks' => ['nullable', 'string'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function normalizeItem(array $item): array
    {
        return [
            'raw_material_id' => $item['raw_material_id'],
            'received_quantity' => (float) ($item['received_quantity'] ?? 0),
            'description' => $item['description'] ?? null,
            'unit' => $item['unit'] ?? null,
            'quantity' => (float) ($item['quantity'] ?? 0),
            'remarks' => $item['remarks'] ?? null,
        ];
    }

    private function recalculatePurchaseCosts(RawMaterialPurchase $purchase): void
    {
        $purchase->load('items');

        $extraCost = (float) $purchase->tax_amount
            + (float) $purchase->shipping_cost
            + (float) $purchase->customs_cost
            + (float) $purchase->other_cost
            + (float) $purchase->lc_charges;

        $purchase->forceFill([
            'subtotal' => 0,
            'grand_total' => round($extraCost, 2),
        ])->save();
    }

    /**
     * @return array<int, string>
     */
    private function relations(): array
    {
        return [
            'supplier',
            'order:id,order_number,customer_id',
            'items.rawMaterial',
            'creator:id,name',
        ];
    }
}
