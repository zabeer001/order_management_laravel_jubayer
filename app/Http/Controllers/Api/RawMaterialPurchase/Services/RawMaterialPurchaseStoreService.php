<?php

namespace App\Http\Controllers\Api\RawMaterialPurchase\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Http\Controllers\Api\RawMaterialPurchase\Services\Concerns\HandlesRawMaterialPurchase;
use App\Models\RawMaterialPurchase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RawMaterialPurchaseStoreService
{
    use ApiResponse;
    use HandlesRawMaterialPurchase;

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate($this->rules());
        $items = $validated['items'] ?? [];
        unset($validated['items']);
        $validated['created_by'] = $request->user()?->id;

        $purchase = DB::transaction(function () use ($validated, $items): RawMaterialPurchase {
            $purchase = RawMaterialPurchase::create($validated);

            foreach ($items as $item) {
                $purchase->items()->create($this->normalizeItem($item));
            }

            $this->recalculatePurchaseCosts($purchase);

            return $purchase;
        });

        return $this->successResponse($purchase->load($this->relations()), 'Raw material purchase created successfully.', 201);
    }
}
