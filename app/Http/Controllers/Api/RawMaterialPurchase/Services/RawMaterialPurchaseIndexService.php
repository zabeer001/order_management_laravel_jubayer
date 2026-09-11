<?php

namespace App\Http\Controllers\Api\RawMaterialPurchase\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\RawMaterialPurchase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RawMaterialPurchaseIndexService
{
    use ApiResponse;

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'source_type' => ['nullable', 'string', Rule::in(['local_purchase', 'import'])],
            'payment_mode' => ['nullable', 'string', Rule::in(['cash', 'lc'])],
            'order_id' => ['nullable', 'integer', 'exists:orders,id'],
            'status' => ['nullable', 'string', 'max:50'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = RawMaterialPurchase::query()
            ->with(['supplier:id,company_name,country,supplier_type', 'order:id,order_number,customer_id', 'items.rawMaterial'])
            ->withCount('items');

        if (! empty($validated['search'])) {
            $search = $validated['search'];
            $query->where(fn ($query) => $query
                ->where('purchase_number', 'like', "%{$search}%")
                ->orWhere('lc_number', 'like', "%{$search}%")
                ->orWhere('import_document_number', 'like', "%{$search}%")
                ->orWhereHas('supplier', fn ($query) => $query->where('company_name', 'like', "%{$search}%")));
        }

        foreach (['source_type', 'payment_mode', 'status'] as $filter) {
            if (! empty($validated[$filter])) {
                $query->where($filter, $validated[$filter]);
            }
        }

        if (! empty($validated['order_id'])) {
            $query->where('order_id', $validated['order_id']);
        }

        return $this->successResponse(
            $query->latest()->paginate((int) ($validated['per_page'] ?? 15))->appends($validated),
            'Raw material purchases fetched successfully.'
        );
    }
}
