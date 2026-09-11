<?php

namespace App\Http\Controllers\Api\RawMaterial\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\RawMaterial;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RawMaterialIndexService
{
    use ApiResponse;

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = RawMaterial::query();

        if (! empty($validated['search'])) {
            $search = $validated['search'];
            $query->where(fn ($query) => $query
                ->where('name', 'like', "%{$search}%")
                ->orWhere('description', 'like', "%{$search}%"));
        }

        return $this->successResponse(
            $query->latest()->paginate((int) ($validated['per_page'] ?? 15))->appends($validated),
            'Raw materials fetched successfully.'
        );
    }
}
