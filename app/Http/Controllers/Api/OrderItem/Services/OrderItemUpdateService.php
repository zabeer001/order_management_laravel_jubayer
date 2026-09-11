<?php

namespace App\Http\Controllers\Api\OrderItem\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\OrderItem;
use App\Models\Order;
use App\Services\Orders\OrderTotalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class OrderItemUpdateService
{
    use ApiResponse;

    public function __construct(private readonly OrderTotalService $orderTotalService)
    {
    }

    public function handle(Request $request, OrderItem $orderItem): JsonResponse
    {
        $validated = $request->validate($this->rules());
        $this->validateCustomFieldKeys($validated['styles'] ?? []);
        $validated['line_total'] = $this->lineTotal($validated);
        $styles = $validated['styles'] ?? [];
        $orderItemData = Arr::except($validated, ['styles']);
        $originalOrderId = $orderItem->order_id;

        DB::transaction(function () use ($orderItem, $orderItemData, $styles, $originalOrderId): void {
            $orderItem->update($orderItemData);
            $this->syncStyles($orderItem, $styles);
            $order = $orderItem->order()->firstOrFail();
            $order->update(['ordered_qty' => $order->items()->sum('quantity')]);
            $this->orderTotalService->recalculate($order);

            if ((int) $originalOrderId !== (int) $order->id) {
                $originalOrder = Order::query()->find($originalOrderId);

                if ($originalOrder) {
                    $originalOrder->update(['ordered_qty' => $originalOrder->items()->sum('quantity')]);
                    $this->orderTotalService->recalculate($originalOrder);
                }
            }
        });

        return $this->successResponse($orderItem->fresh()->load(['order', 'styles']), 'Order item updated successfully.');
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(): array
    {
        return [
            'order_id' => ['required', 'integer', 'exists:orders,id'],
            'item_code' => ['nullable', 'string', 'max:255'],
            'item_name' => ['nullable', 'string', 'max:255'],
            'item_type' => ['nullable', 'string', 'max:255'],
            'color' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'size_type' => ['nullable', 'string', 'max:255'],
            'currency' => ['nullable', 'string', Rule::in(['BDT', 'USD'])],
            'hh_code' => ['nullable', 'string', 'max:255'],
            'weight' => ['nullable', 'numeric', 'min:0'],
            'quantity' => ['nullable', 'numeric', 'min:0'],
            'unit_price' => ['nullable', 'numeric', 'min:0'],
            'line_total' => ['nullable', 'numeric', 'min:0'],
            'unit' => ['nullable', 'string', 'max:255'],
            'remarks' => ['nullable', 'string'],
            'styles' => ['nullable', 'array'],
            'styles.*.style_name' => ['required_with:styles', 'string', 'max:255'],
            'styles.*.style_code' => ['nullable', 'string', 'max:255'],
            'styles.*.color' => ['nullable', 'string', 'max:255'],
            'styles.*.size' => ['nullable', 'string', 'max:255'],
            'styles.*.quantity' => ['nullable', 'numeric', 'min:0'],
            'styles.*.unit_price' => ['nullable', 'numeric', 'min:0'],
            'styles.*.line_total' => ['nullable', 'numeric', 'min:0'],
            'styles.*.custom_fields' => ['nullable', 'array'],
            'styles.*.custom_fields.*' => ['nullable', 'string', 'max:255'],
            'styles.*.remarks' => ['nullable', 'string'],
        ];
    }

    /**
     * @param array<string, mixed> $validated
     */
    private function lineTotal(array $validated): float
    {
        return (float) ($validated['quantity'] ?? 0) * (float) ($validated['unit_price'] ?? 0);
    }

    /**
     * @param array<int, array<string, mixed>> $styles
     */
    private function syncStyles(OrderItem $orderItem, array $styles): void
    {
        $orderItem->styles()->delete();

        foreach ($styles as $style) {
            $quantity = (float) ($style['quantity'] ?? 0);
            $unitPrice = (float) ($style['unit_price'] ?? 0);
            $customFields = $this->normalizeCustomFields($style['custom_fields'] ?? []);

            $orderItem->styles()->create([
                'style_name' => $style['style_name'],
                'style_code' => $style['style_code'] ?? null,
                'color' => $style['color'] ?? null,
                'size' => $style['size'] ?? null,
                'quantity' => $quantity,
                'unit_price' => $unitPrice,
                'line_total' => $quantity * $unitPrice,
                'custom_fields' => $customFields,
                'custom_fields_order' => $customFields ? array_keys($customFields) : null,
                'remarks' => $style['remarks'] ?? null,
            ]);
        }
    }

    /**
     * @param array<string, mixed> $customFields
     * @return array<string, string>|null
     */
    private function normalizeCustomFields(array $customFields): ?array
    {
        $normalized = [];

        foreach ($customFields as $key => $value) {
            $key = trim((string) $key);

            if ($key === '') {
                continue;
            }

            $normalized[$key] = (string) $value;
        }

        return $normalized === [] ? null : $normalized;
    }

    /**
     * @param array<int, array<string, mixed>> $styles
     */
    private function validateCustomFieldKeys(array $styles): void
    {
        foreach ($styles as $styleIndex => $style) {
            foreach (($style['custom_fields'] ?? []) as $key => $value) {
                if (mb_strlen((string) $key) > 255) {
                    throw ValidationException::withMessages([
                        "styles.$styleIndex.custom_fields.$key" => 'The custom field key must not be greater than 255 characters.',
                    ]);
                }
            }
        }
    }
}
