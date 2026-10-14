<?php

namespace App\Http\Controllers\Api\Order\Services\OrderIndexService;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderIndexService
{
    use ApiResponse;

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'invoice_id' => ['nullable', 'integer', 'exists:invoices,id'],
            'status' => ['nullable', 'string', 'max:50'],
            'delivery_status' => ['nullable', 'string', 'max:50'],
            'without_proforma_invoice' => ['nullable', 'boolean'],
            'without_delivered' => ['nullable', 'boolean'],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $perPage = (int) ($validated['per_page'] ?? 15);

        $query = Order::query()
            ->with([
                'customer',
                'creator:id,name',
                'items',
            ])
            ->withCount('items');

        if (! empty($validated['search'])) {
            $search = $validated['search'];

            $query->where(function ($query) use ($search): void {
                $query
                    ->where('order_number', 'like', "%{$search}%")
                    ->orWhere('production_order_number', 'like', "%{$search}%")
                    ->orWhere('po_number', 'like', "%{$search}%")
                    ->orWhere('reference_number', 'like', "%{$search}%")
                    ->orWhereHas('customer', function ($query) use ($search): void {
                        $query->where('name', 'like', "%{$search}%");
                    });
            });
        }

        if (! empty($validated['customer_id'])) {
            $query->where('customer_id', $validated['customer_id']);
        }

        if (! empty($validated['invoice_id'])) {
            $invoiceId = $validated['invoice_id'];

            $query->where(function ($query) use ($invoiceId): void {
                $query
                    ->where('invoice_id', $invoiceId)
                    ->orWhereHas('invoices', function ($query) use ($invoiceId): void {
                        $query->where('invoices.id', $invoiceId);
                    });
            });
        }

        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        if (! empty($validated['delivery_status'])) {
            $query->where('delivery_status', $validated['delivery_status']);
        }

        if ($request->boolean('without_proforma_invoice')) {
            $query
                ->whereDoesntHave('proformaInvoice')
                ->whereDoesntHave('proformaInvoices');
        }

        if ($request->boolean('without_delivered')) {
            $query->where(function ($query): void {
                $query
                    ->whereNull('delivery_status')
                    ->orWhere('delivery_status', '!=', 'delivered');
            });
        }

        if (! empty($validated['date_from'])) {
            $query->whereDate('order_date', '>=', $validated['date_from']);
        }

        if (! empty($validated['date_to'])) {
            $query->whereDate('order_date', '<=', $validated['date_to']);
        }

        $orders = $query
            ->latest()
            ->paginate($perPage)
            ->appends($validated);

        return $this->successResponse($orders, 'Orders fetched successfully.');
    }
}
