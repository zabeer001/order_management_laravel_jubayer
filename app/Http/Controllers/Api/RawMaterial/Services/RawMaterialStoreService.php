<?php

namespace App\Http\Controllers\Api\RawMaterial\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\RawMaterial;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RawMaterialStoreService
{
    use ApiResponse;

    public function handle(Request $request): JsonResponse
    {
        $material = RawMaterial::create($request->validate($this->rules()));

        return $this->successResponse($material, 'Raw material created successfully.', 201);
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
