<?php

namespace App\Http\Controllers\Api\Item\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Item;
use Illuminate\Http\JsonResponse;

class ItemDeleteService
{
    use ApiResponse;

    public function handle(Item $item): JsonResponse
    {
        $item->delete();

        return $this->successResponse(null, 'Item deleted successfully.');
    }
}
