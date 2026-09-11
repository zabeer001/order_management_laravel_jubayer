<?php

namespace App\Http\Controllers\Api\Item\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Http\Controllers\Api\Item\Services\Concerns\ValidatesItem;
use App\Models\Item;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ItemUpdateService
{
    use ApiResponse;
    use ValidatesItem;

    public function handle(Request $request, Item $item): JsonResponse
    {
        $validated = $request->validate($this->rules($item->id));

        $item->update($validated);

        return $this->successResponse($item->fresh(), 'Item updated successfully.');
    }
}
