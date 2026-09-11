<?php

namespace App\Http\Controllers\Api\RawMaterial\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\RawMaterial;
use Illuminate\Http\JsonResponse;

class RawMaterialShowService
{
    use ApiResponse;

    public function handle(RawMaterial $rawMaterial): JsonResponse
    {
        $rawMaterial->load(['purchaseItems.purchase.supplier']);

        return $this->successResponse($rawMaterial, 'Raw material fetched successfully.');
    }
}
