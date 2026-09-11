<?php

namespace App\Http\Controllers\Api\DeliveryChallan\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\DeliveryChallan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DeliveryChallanIndexService
{
    use ApiResponse;

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'order_id' => ['nullable', 'integer', 'exists:orders,id'],
            'status' => ['nullable', 'string', 'max:50'],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $perPage = (int) ($validated['per_page'] ?? 15);

        $query = DeliveryChallan::query()
            ->with([
                'customer:id,name,email,mobile',
                'order:id,order_number,production_order_number',
                'proformaInvoice:id,pi_number',
                'creator:id,name',
                'variantLines',
            ]);

        if (! empty($validated['search'])) {
            $search = $validated['search'];

            $query->where(function ($query) use ($search): void {
                $query
                    ->where('challan_number', 'like', "%{$search}%")
                    ->orWhereHas('proformaInvoice', function ($query) use ($search): void {
                        $query->where('pi_number', 'like', "%{$search}%");
                    })
                    ->orWhere('delivery_person_name', 'like', "%{$search}%")
                    ->orWhere('package_info', 'like', "%{$search}%")
                    ->orWhere('status', 'like', "%{$search}%")
                    ->orWhereHas('customer', function ($query) use ($search): void {
                        $query
                            ->where('name', 'like', "%{$search}%")
                            ->orWhere('mobile', 'like', "%{$search}%")
                            ->orWhere('contact_person', 'like', "%{$search}%");
                    })
                    ->orWhereHas('order', function ($query) use ($search): void {
                        $query
                            ->where('order_number', 'like', "%{$search}%")
                            ->orWhere('production_order_number', 'like', "%{$search}%");
                    });
            });
        }

        if (! empty($validated['customer_id'])) {
            $query->where('customer_id', $validated['customer_id']);
        }

        if (! empty($validated['order_id'])) {
            $query->where('order_id', $validated['order_id']);
        }

        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        if (! empty($validated['date_from'])) {
            $query->whereDate('challan_date', '>=', $validated['date_from']);
        }

        if (! empty($validated['date_to'])) {
            $query->whereDate('challan_date', '<=', $validated['date_to']);
        }

        $deliveryChallans = $query
            ->latest()
            ->paginate($perPage)
            ->appends($validated);

        return $this->successResponse($deliveryChallans, 'Delivery challans fetched successfully.');
    }
}
