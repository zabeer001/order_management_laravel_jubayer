<?php

namespace App\Http\Controllers\Api\ProformaInvoice\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Order;
use App\Models\ProformaInvoice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProformaInvoiceIndexService
{
    use ApiResponse;

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'order_id' => ['nullable', 'integer', 'exists:orders,id'],
            'status' => ['nullable', 'string', 'max:50'],
            'without_invoice' => ['nullable', 'boolean'],
            'with_payable_invoice' => ['nullable', 'boolean'],
            'payable_only' => ['nullable', 'boolean'],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $perPage = (int) ($validated['per_page'] ?? 15);

        $query = ProformaInvoice::query()
            ->with([
                'customer:id,name,email,mobile',
                'order:id,order_number,production_order_number,delivery_status',
                'orders:id,order_number,production_order_number,delivery_status',
                'creator:id,name',
            ])
            ->withCount('items');

        if (! empty($validated['search'])) {
            $search = $validated['search'];

            $query->where(function ($query) use ($search): void {
                $query
                    ->where('pi_number', 'like', "%{$search}%")
                    ->orWhere('payment_type', 'like', "%{$search}%")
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
            $orderId = (int) $validated['order_id'];

            $query->where(function ($query) use ($orderId): void {
                $query
                    ->where('order_id', $orderId)
                    ->orWhereHas('orders', function ($query) use ($orderId): void {
                        $query->where('orders.id', $orderId);
                    });
            });
        }

        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        if ($request->boolean('without_invoice')) {
            $hasInvoice = static function ($query): void {
                $query
                    ->whereNotNull('invoice_id')
                    ->orWhereHas('invoices');
            };

            $query
                ->whereDoesntHave('invoices')
                ->whereDoesntHave('order', $hasInvoice)
                ->whereDoesntHave('orders', $hasInvoice);
        }

        if ($request->boolean('with_payable_invoice')) {
            $query->whereHas('invoices', fn ($query) => $query->withOutstandingBalance());
        }

        if ($request->boolean('payable_only')) {
            $query->whereRaw(
                'COALESCE(proforma_invoices.grand_total, 0) > COALESCE((SELECT SUM(payments.paid_amount) FROM payments WHERE payments.proforma_invoice_id = proforma_invoices.id), 0)'
            );
        }

        if (! empty($validated['date_from'])) {
            $query->whereDate('pi_date', '>=', $validated['date_from']);
        }

        if (! empty($validated['date_to'])) {
            $query->whereDate('pi_date', '<=', $validated['date_to']);
        }

        $proformaInvoices = $query
            ->latest()
            ->paginate($perPage)
            ->appends($validated)
            ->toArray();

        $proformaInvoices['pending_pi_orders'] = Order::query()
            ->whereDoesntHave('proformaInvoice')
            ->whereDoesntHave('proformaInvoices')
            ->count();

        return $this->successResponse($proformaInvoices, 'Proforma invoices fetched successfully.');
    }
}
