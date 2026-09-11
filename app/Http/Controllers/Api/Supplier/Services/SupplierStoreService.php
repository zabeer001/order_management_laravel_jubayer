<?php

namespace App\Http\Controllers\Api\Supplier\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Http\Controllers\Api\Supplier\Services\Concerns\HandlesSupplier;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupplierStoreService
{
    use ApiResponse;
    use HandlesSupplier;

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate($this->rules());
        $validated['mobile'] = isset($validated['mobile']) ? trim((string) $validated['mobile']) : null;

        if (! empty($validated['mobile'])) {
            $existingSupplier = Supplier::query()
                ->whereRaw('TRIM(mobile) = ?', [$validated['mobile']])
                ->first();

            if ($existingSupplier) {
                return $this->successResponse($existingSupplier, 'Supplier already exists.', 200);
            }
        }

        $supplier = Supplier::create($validated);

        return $this->successResponse($supplier, 'Supplier created successfully.', 201);
    }
}
