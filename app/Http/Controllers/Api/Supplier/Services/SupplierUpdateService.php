<?php

namespace App\Http\Controllers\Api\Supplier\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Http\Controllers\Api\Supplier\Services\Concerns\HandlesSupplier;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupplierUpdateService
{
    use ApiResponse;
    use HandlesSupplier;

    public function handle(Request $request, Supplier $supplier): JsonResponse
    {
        $supplier->update($request->validate($this->rules()));

        return $this->successResponse($supplier, 'Supplier updated successfully.');
    }
}
