<?php

namespace App\Http\Controllers\Api\Order\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Customer;
use App\Models\Order;
use App\Services\Orders\OrderTotalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class OrderStoreService
{
    use ApiResponse;

    private const ORDER_STATUSES = ['draft', 'confirmed', 'processing', 'completed', 'cancelled'];
    private const DELIVERY_STATUSES = ['pending', 'partial', 'delivered'];

    public function __construct(private readonly OrderTotalService $orderTotalService)
    {
    }

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate($this->rules());
        $this->validateCustomFieldKeys($validated['items'] ?? []);
        $customerData = $validated['customer'] ?? null;
        $items = $validated['items'] ?? [];
        unset($validated['customer']);
        unset($validated['items']);

        $order = DB::transaction(function () use ($request, $validated, $customerData, $items): Order {
            if (is_array($customerData)) {
                $customer = $this->updateOrCreateCustomerByMobile($customerData);
                $validated['customer_id'] = $customer->id;
            }

            $validated['created_by'] = $request->user()?->id;

            $order = Order::create($validated);
            $this->createItems($order, $items);
            $this->orderTotalService->recalculate($order);

            return $order;
        });

        return $this->successResponse(
            $order->load(['customer:id,name,email,mobile', 'creator:id,name']),
            'Order created successfully.',
            201
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(): array
    {
        return [
            'customer_id' => ['nullable', 'integer', 'exists:customers,id', 'required_without:customer'],
            'invoice_id' => ['nullable', 'integer', 'exists:invoices,id'],
            'order_number' => ['nullable', 'string', 'max:255', Rule::unique('orders', 'order_number')],
            'order_date' => ['nullable', 'date'],
            'delivery_date' => ['nullable', 'date'],
            'po_number' => ['nullable', 'string', 'max:255'],
            'work_order_number' => ['nullable', 'string', 'max:255'],
            'reference_number' => ['nullable', 'string', 'max:255'],
            'file_reference' => ['nullable', 'string', 'max:255'],
            'currency' => ['nullable', 'string', Rule::in(['BDT', 'USD'])],
            'payment_type' => ['nullable', 'string', 'max:255'],
            'ordered_qty' => ['nullable', 'numeric', 'min:0'],
            'pp_qty' => ['nullable', 'numeric', 'min:0'],
            'yarn_qty' => ['nullable', 'numeric', 'min:0'],
            'material_amount' => ['nullable', 'numeric', 'min:0'],
            'status' => ['nullable', 'string', Rule::in(self::ORDER_STATUSES)],
            'delivery_status' => ['nullable', 'string', Rule::in(self::DELIVERY_STATUSES)],
            'remarks' => ['nullable', 'string'],
            'customer' => ['nullable', 'array', 'required_without:customer_id'],
            'customer.name' => ['nullable', 'string', 'max:255'],
            'customer.address' => ['nullable', 'string'],
            'customer.delivery_address' => ['nullable', 'string'],
            'customer.shipping_address' => ['nullable', 'string'],
            'customer.mobile' => ['nullable', 'string', 'max:255'],
            'customer.email' => ['nullable', 'email', 'max:255'],
            'customer.bin_vat_number' => ['nullable', 'string', 'max:255'],
            'customer.contact_person' => ['nullable', 'string', 'max:255'],
            'customer.payment_type' => ['nullable', 'string', Rule::in(['cash', 'cheque', 'lc_30', 'lc_60', 'lc_90', 'lc_120'])],
            'customer.payment_currency' => ['nullable', 'string', Rule::in(['BDT', 'USD'])],
            'customer.payment_terms' => ['nullable', 'string'],
            'customer.notes' => ['nullable', 'string'],
            'items' => ['nullable', 'array'],
            'items.*.item_code' => ['nullable', 'string', 'max:255'],
            'items.*.item_name' => ['nullable', 'string', 'max:255'],
            'items.*.item_type' => ['nullable', 'string', 'max:255'],
            'items.*.color' => ['nullable', 'string', 'max:255'],
            'items.*.description' => ['nullable', 'string'],
            'items.*.size_type' => ['nullable', 'string', 'max:255'],
            'items.*.currency' => ['nullable', 'string', Rule::in(['BDT', 'USD'])],
            'items.*.hh_code' => ['nullable', 'string', 'max:255'],
            'items.*.weight' => ['nullable', 'numeric', 'min:0'],
            'items.*.quantity' => ['nullable', 'numeric', 'min:0'],
            'items.*.unit_price' => ['nullable', 'numeric', 'min:0'],
            'items.*.line_total' => ['nullable', 'numeric', 'min:0'],
            'items.*.unit' => ['nullable', 'string', 'max:255'],
            'items.*.remarks' => ['nullable', 'string'],
            'items.*.styles' => ['nullable', 'array'],
            'items.*.styles.*.style_name' => ['required', 'string', 'max:255'],
            'items.*.styles.*.style_code' => ['nullable', 'string', 'max:255'],
            'items.*.styles.*.color' => ['nullable', 'string', 'max:255'],
            'items.*.styles.*.size' => ['nullable', 'string', 'max:255'],
            'items.*.styles.*.quantity' => ['nullable', 'numeric', 'min:0'],
            'items.*.styles.*.unit_price' => ['nullable', 'numeric', 'min:0'],
            'items.*.styles.*.line_total' => ['nullable', 'numeric', 'min:0'],
            'items.*.styles.*.custom_fields' => ['nullable', 'array'],
            'items.*.styles.*.custom_fields.*' => ['nullable', 'string', 'max:255'],
            'items.*.styles.*.remarks' => ['nullable', 'string'],
        ];
    }

    private function updateOrCreateCustomerByMobile(array $customerData): Customer
    {
        $mobile = trim((string) ($customerData['mobile'] ?? ''));
        $customerData['mobile'] = $mobile;
        $customerData['shipping_address'] ??= $customerData['delivery_address'] ?? null;

        if ($mobile !== '') {
            $customer = Customer::query()
                ->where('mobile', $mobile)
                ->first();

            if ($customer) {
                $customer->update($customerData);

                return $customer->refresh();
            }
        }

        return Customer::create($customerData);
    }

    /**
     * @param array<int, array<string, mixed>> $items
     */
    private function createItems(Order $order, array $items): void
    {
        foreach ($items as $item) {
            $quantity = (float) ($item['quantity'] ?? 0);
            $unitPrice = (float) ($item['unit_price'] ?? 0);
            $styles = $item['styles'] ?? [];

            $orderItem = $order->items()->create([
                'item_code' => $item['item_code'] ?? null,
                'item_name' => $item['item_name'] ?? null,
                'item_type' => $item['item_type'] ?? null,
                'color' => $item['color'] ?? null,
                'description' => $item['description'] ?? null,
                'size_type' => $item['size_type'] ?? null,
                'currency' => $item['currency'] ?? null,
                'hh_code' => $item['hh_code'] ?? null,
                'weight' => $item['weight'] ?? null,
                'quantity' => $quantity,
                'unit' => $item['unit'] ?? null,
                'unit_price' => $unitPrice,
                'line_total' => $quantity * $unitPrice,
                'remarks' => $item['remarks'] ?? null,
            ]);

            foreach ($styles as $style) {
                $styleQuantity = (float) ($style['quantity'] ?? 0);
                $styleUnitPrice = (float) ($style['unit_price'] ?? 0);
                $customFields = $this->normalizeCustomFields($style['custom_fields'] ?? []);

                $orderItem->styles()->create([
                    'style_name' => $style['style_name'],
                    'style_code' => $style['style_code'] ?? null,
                    'color' => $style['color'] ?? null,
                    'size' => $style['size'] ?? null,
                    'quantity' => $styleQuantity,
                    'unit_price' => $styleUnitPrice,
                    'line_total' => $styleQuantity * $styleUnitPrice,
                    'custom_fields' => $customFields,
                    'custom_fields_order' => $customFields ? array_keys($customFields) : null,
                    'remarks' => $style['remarks'] ?? null,
                ]);
            }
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
     * @param array<int, array<string, mixed>> $items
     */
    private function validateCustomFieldKeys(array $items): void
    {
        foreach ($items as $itemIndex => $item) {
            foreach (($item['styles'] ?? []) as $styleIndex => $style) {
                foreach (($style['custom_fields'] ?? []) as $key => $value) {
                    if (mb_strlen((string) $key) > 255) {
                        throw ValidationException::withMessages([
                            "items.$itemIndex.styles.$styleIndex.custom_fields.$key" => 'The custom field key must not be greater than 255 characters.',
                        ]);
                    }
                }
            }
        }
    }
}
