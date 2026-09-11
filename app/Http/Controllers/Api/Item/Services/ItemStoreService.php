<?php

namespace App\Http\Controllers\Api\Item\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Http\Controllers\Api\Item\Services\Concerns\ValidatesItem;
use App\Models\Item;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ItemStoreService
{
    use ApiResponse;
    use ValidatesItem;

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate($this->rules());

        $item = Item::create($validated);

        return $this->successResponse($item, 'Item created successfully.', 201);
    }
}
