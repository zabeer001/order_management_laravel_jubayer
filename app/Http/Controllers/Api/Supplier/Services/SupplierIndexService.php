<?php

namespace App\Http\Controllers\Api\Supplier\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SupplierIndexService
{
    use ApiResponse;

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'supplier_type' => ['nullable', 'string', Rule::in(['local', 'foreign', 'both'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Supplier::query()->withCount(['purchases']);

        if (! empty($validated['search'])) {
            $search = $validated['search'];
            $query->where(fn ($query) => $query
                ->where('company_name', 'like', "%{$search}%")
                ->orWhere('contact_person', 'like', "%{$search}%")
                ->orWhere('mobile', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%")
                ->orWhere('country', 'like', "%{$search}%"));
        }

        if (! empty($validated['supplier_type'])) {
            $query->where('supplier_type', $validated['supplier_type']);
        }

        return $this->successResponse(
            $query->latest()->paginate((int) ($validated['per_page'] ?? 15))->appends($validated),
            'Suppliers fetched successfully.'
        );
    }
}
