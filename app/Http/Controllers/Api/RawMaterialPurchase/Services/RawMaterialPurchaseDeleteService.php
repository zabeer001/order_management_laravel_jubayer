<?php

namespace App\Http\Controllers\Api\RawMaterialPurchase\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\RawMaterialPurchase;
use Illuminate\Http\JsonResponse;

class RawMaterialPurchaseDeleteService
{
    use ApiResponse;

    public function handle(RawMaterialPurchase $rawMaterialPurchase): JsonResponse
    {
        $rawMaterialPurchase->delete();

        return $this->successResponse(null, 'Raw material purchase deleted successfully.');
    }
}
