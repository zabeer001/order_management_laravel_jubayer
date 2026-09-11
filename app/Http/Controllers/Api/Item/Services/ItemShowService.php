<?php

namespace App\Http\Controllers\Api\Item\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Item;
use Illuminate\Http\JsonResponse;

class ItemShowService
{
    use ApiResponse;

    public function handle(Item $item): JsonResponse
    {
        return $this->successResponse($item, 'Item fetched successfully.');
    }
}
