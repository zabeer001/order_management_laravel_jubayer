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

class DeliveryChallanStoreService
{
    use ApiResponse;

    public function __construct(private readonly VariantInventoryService $inventoryService) {}

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate($this->rules());
        $variantLines = $validated['variant_lines'] ?? [];
        unset($validated['variant_lines']);
        $validated['created_by'] = $request->user()?->id;

        $deliveryChallan = DB::transaction(function () use ($validated, $variantLines): DeliveryChallan {
            $order = Order::query()->lockForUpdate()->findOrFail($validated['order_id']);

            if ($order->delivery_status === 'delivered') {
                throw ValidationException::withMessages([
                    'order_id' => 'This order is already fully delivered.',
                ]);
            }

            $validated['proforma_invoice_id'] = $this->resolveProformaInvoiceId($validated, $order);
            $this->validateRelationships($validated, $order);

            $deliveryChallan = DeliveryChallan::create($validated);
            $this->inventoryService->syncLines($deliveryChallan, $variantLines);
            $this->inventoryService->syncOrderDeliveryStatus($order);

            return $deliveryChallan;
        });

        return $this->successResponse(
            $deliveryChallan->load(['customer', 'order', 'proformaInvoice', 'variantLines.variant']),
            'Delivery challan created successfully.',
            201
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(): array
    {
        return [
            'customer_id' => ['required', 'integer', 'exists:customers,id'],
            'order_id' => ['required', 'integer', 'exists:orders,id'],
            'proforma_invoice_id' => ['nullable', 'integer', 'exists:proforma_invoices,id'],
            'challan_number' => ['nullable', 'string', 'max:255', Rule::unique('delivery_challans', 'challan_number')],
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

        $belongsToOrder = $order->proformaInvoices()->whereKey($validated['proforma_invoice_id'])->exists()
            || $order->proformaInvoice()->whereKey($validated['proforma_invoice_id'])->exists();

        if (! $belongsToOrder) {
            throw ValidationException::withMessages([
                'proforma_invoice_id' => 'The selected proforma invoice does not belong to this order.',
            ]);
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
