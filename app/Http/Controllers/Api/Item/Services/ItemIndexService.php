<?php

namespace App\Http\Controllers\Api\Item\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Item;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ItemIndexService
{
    use ApiResponse;

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'currency' => ['nullable', 'string', Rule::in(['BDT', 'USD'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Item::query()->latest();

        if (! empty($validated['currency'])) {
            $query->where('currency', $validated['currency']);
        }

        if (! empty($validated['search'])) {
            $search = $validated['search'];
            $query->where(fn ($query) => $query
                ->where('item_code', 'like', "%{$search}%")
                ->orWhere('item_name', 'like', "%{$search}%")
                ->orWhere('item_type', 'like', "%{$search}%")
                ->orWhere('size', 'like', "%{$search}%")
                ->orWhere('color', 'like', "%{$search}%")
                ->orWhere('hh_code', 'like', "%{$search}%"));
        }

        return $this->successResponse(
            $query->paginate((int) ($validated['per_page'] ?? 15))->appends($validated),
            'Items fetched successfully.'
        );
    }
}
