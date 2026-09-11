<?php

namespace App\Http\Controllers\Api\RawMaterialPurchase\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Http\Controllers\Api\RawMaterialPurchase\Services\Concerns\HandlesRawMaterialPurchase;
use App\Models\RawMaterialPurchase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RawMaterialPurchaseUpdateService
{
    use ApiResponse;
    use HandlesRawMaterialPurchase;

    public function handle(Request $request, RawMaterialPurchase $rawMaterialPurchase): JsonResponse
    {
        $validated = $request->validate($this->rules($rawMaterialPurchase));
        $items = $validated['items'] ?? null;
        unset($validated['items']);

        DB::transaction(function () use ($rawMaterialPurchase, $validated, $items): void {
            $rawMaterialPurchase->update($validated);

            if (is_array($items)) {
                foreach ($rawMaterialPurchase->items as $item) {
                    $item->delete();
                }

                foreach ($items as $item) {
                    $rawMaterialPurchase->items()->create($this->normalizeItem($item));
                }
            }

            $this->recalculatePurchaseCosts($rawMaterialPurchase->refresh());
        });

        return $this->successResponse($rawMaterialPurchase->refresh()->load($this->relations()), 'Raw material purchase updated successfully.');
    }
}
