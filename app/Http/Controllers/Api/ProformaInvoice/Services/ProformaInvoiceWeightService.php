<?php

namespace App\Http\Controllers\Api\ProformaInvoice\Services;

use App\Models\OrderItem;

class ProformaInvoiceWeightService
{
    /**
     * Calculate the total weight in grams for all items in the selected orders.
     *
     * @param array<int, int> $orderIds
     */
    public function calculate(array $orderIds): float
    {
        return round((float) OrderItem::query()
            ->whereIn('order_id', $orderIds)
            ->selectRaw('COALESCE(SUM(COALESCE(weight, 0) * COALESCE(quantity, 0)), 0) as total_weight')
            ->value('total_weight'), 2);
    }
}
