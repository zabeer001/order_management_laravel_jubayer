<?php

namespace App\Http\Controllers\Api\DeliveryChallan\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\DeliveryChallan;
use App\Models\Order;
use App\Services\DeliveryChallans\VariantInventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class DeliveryChallanUpdateService
{
    use ApiResponse;

    public function __construct(private readonly VariantInventoryService $inventoryService) {}

    public function handle(Request $request, DeliveryChallan $deliveryChallan): JsonResponse
    {
        $validated = $request->validate($this->rules($deliveryChallan));
        $variantLines = $validated['variant_lines'] ?? [];
        unset($validated['variant_lines']);
        $originalOrderId = $deliveryChallan->order_id;

        DB::transaction(function () use ($deliveryChallan, $validated, $variantLines, $originalOrderId): void {
            $order = Order::query()->lockForUpdate()->findOrFail($validated['order_id']);
            $validated['proforma_invoice_id'] = $this->resolveProformaInvoiceId($validated, $order);
            $this->validateRelationships($validated, $order);
            $deliveryChallan->update($validated);
            $this->inventoryService->syncLines($deliveryChallan, $variantLines);
            $this->inventoryService->syncOrderDeliveryStatus($order);

            if ((int) $originalOrderId !== (int) $order->id) {
                $originalOrder = Order::query()->lockForUpdate()->find($originalOrderId);

                if ($originalOrder) {
                    $this->inventoryService->syncOrderDeliveryStatus($originalOrder);
                }
            }
        });

        return $this->successResponse(
            $deliveryChallan->fresh()->load(['customer', 'order', 'proformaInvoice', 'variantLines.variant']),
            'Delivery challan updated successfully.'
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(DeliveryChallan $deliveryChallan): array
    {
        return [
            'customer_id' => ['required', 'integer', 'exists:customers,id'],
            'order_id' => ['required', 'integer', 'exists:orders,id'],
            'proforma_invoice_id' => ['nullable', 'integer', 'exists:proforma_invoices,id'],
            'challan_number' => ['nullable', 'string', 'max:255', Rule::unique('delivery_challans', 'challan_number')->ignore($deliveryChallan->id)],
            'challan_date' => ['nullable', 'date'],
            'delivery_qty' => ['nullable', 'numeric', 'min:0'],
            'delivery_unit' => ['nullable', 'string', 'max:50'],
            'delivery_person_name' => ['nullable', 'string', 'max:255'],
            'package_info' => ['nullable', 'string', 'max:255'],
            'gross_weight' => ['nullable', 'numeric', 'min:0'],
            'net_weight' => ['nullable', 'numeric', 'min:0'],
            'remarks' => ['nullable', 'string'],
            'status' => ['nullable', 'string', Rule::in(['draft', 'delivered', 'cancelled'])],
            'variant_lines' => ['nullable', 'array'],
            'variant_lines.*.order_item_style_id' => ['required', 'integer', 'distinct', 'exists:order_item_styles,id'],
            'variant_lines.*.quantity' => ['required', 'numeric', 'gt:0'],
        ];
    }

    /**
     * @param  array<string, mixed>  $validated
     */
    private function validateRelationships(array $validated, Order $order): void
    {
        if ((int) $order->customer_id !== (int) $validated['customer_id']) {
            throw ValidationException::withMessages([
                'customer_id' => 'The selected customer does not belong to this order.',
            ]);
        }

        if (! empty($validated['proforma_invoice_id'])) {
            $belongsToOrder = $order->proformaInvoices()->whereKey($validated['proforma_invoice_id'])->exists()
                || $order->proformaInvoice()->whereKey($validated['proforma_invoice_id'])->exists();

            if (! $belongsToOrder) {
                throw ValidationException::withMessages([
                    'proforma_invoice_id' => 'The selected proforma invoice does not belong to this order.',
                ]);
            }
        }
    }

    /**
     * @param  array<string, mixed>  $validated
     */
    private function resolveProformaInvoiceId(array $validated, Order $order): int
    {
        if (! empty($validated['proforma_invoice_id'])) {
            return (int) $validated['proforma_invoice_id'];
        }

        $proformaInvoiceId = $order->proformaInvoice()->value('id')
            ?? $order->proformaInvoices()->value('proforma_invoices.id');

        if (! $proformaInvoiceId) {
            throw ValidationException::withMessages([
                'proforma_invoice_id' => 'Create a proforma invoice for this order before making a delivery challan.',
            ]);
        }

        return (int) $proformaInvoiceId;
    }
}
