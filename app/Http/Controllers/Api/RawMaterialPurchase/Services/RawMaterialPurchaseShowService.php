<?php

namespace App\Http\Controllers\Api\RawMaterialPurchase\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Http\Controllers\Api\RawMaterialPurchase\Services\Concerns\HandlesRawMaterialPurchase;
use App\Models\RawMaterialPurchase;
use Illuminate\Http\JsonResponse;

class RawMaterialPurchaseShowService
{
    use ApiResponse;
    use HandlesRawMaterialPurchase;

    public function handle(RawMaterialPurchase $rawMaterialPurchase): JsonResponse
    {
        return $this->successResponse($rawMaterialPurchase->load($this->relations()), 'Raw material purchase fetched successfully.');
    }
}
