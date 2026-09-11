<?php

namespace App\Http\Controllers\Api\RawMaterial\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\RawMaterial;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RawMaterialUpdateService
{
    use ApiResponse;

    public function handle(Request $request, RawMaterial $rawMaterial): JsonResponse
    {
        $rawMaterial->update($request->validate($this->rules()));

        return $this->successResponse($rawMaterial, 'Raw material updated successfully.');
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(): array
    {
        return [
            'name' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'image' => ['nullable', 'string', 'max:2048'],
        ];
    }
}
