<?php

namespace App\Http\Controllers\Api\Supplier\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;

class SupplierShowService
{
    use ApiResponse;

    public function handle(Supplier $supplier): JsonResponse
    {
        return $this->successResponse($supplier->load(['purchases']), 'Supplier fetched successfully.');
    }
}
