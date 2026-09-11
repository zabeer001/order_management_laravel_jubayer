<?php

namespace App\Http\Controllers\Api\RawMaterial\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\RawMaterial;
use Illuminate\Http\JsonResponse;

class RawMaterialDeleteService
{
    use ApiResponse;

    public function handle(RawMaterial $rawMaterial): JsonResponse
    {
        if ($rawMaterial->purchaseItems()->exists()) {
            return $this->errorResponse('Raw material is already used and cannot be deleted.', 422);
        }

        $rawMaterial->delete();

        return $this->successResponse(null, 'Raw material deleted successfully.');
    }
}
