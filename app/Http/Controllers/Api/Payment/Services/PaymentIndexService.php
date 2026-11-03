<?php

namespace App\Http\Controllers\Api\Payment\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentIndexService
{
    use ApiResponse;

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'invoice_id' => ['nullable', 'integer', 'exists:invoices,id'],
            'proforma_invoice_id' => ['nullable', 'integer', 'exists:proforma_invoices,id'],
            'payment_method' => ['nullable', 'string', 'max:100'],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $perPage = (int) ($validated['per_page'] ?? 15);

        $query = Payment::query()
            ->with([
                'invoice:id,customer_id,invoice_number,currency,total_amount,payment_status',
                'invoice.customer:id,name,email,mobile',
                'proformaInvoice:id,customer_id,order_id,pi_number,currency,grand_total,paid_total,due_total',
                'proformaInvoice.customer:id,name,email,mobile',
                'proformaInvoice.order:id,customer_id,order_number',
                'proformaInvoice.order.customer:id,name,email,mobile',
                'proformaInvoice.orders:id,customer_id,order_number',
                'proformaInvoice.orders.customer:id,name,email,mobile',
                'creator:id,name',
            ]);

        if (! empty($validated['search'])) {
            $search = $validated['search'];

            $query->where(function ($query) use ($search): void {
                $query
                    ->where('payment_method', 'like', "%{$search}%")
                    ->orWhere('reference_number', 'like', "%{$search}%")
                    ->orWhere('payment_note', 'like', "%{$search}%")
                    ->orWhereHas('invoice', function ($query) use ($search): void {
                        $query->where('invoice_number', 'like', "%{$search}%");
                    })
                    ->orWhereHas('invoice.customer', function ($query) use ($search): void {
                        $query->where('name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('proformaInvoice', function ($query) use ($search): void {
                        $query->where('pi_number', 'like', "%{$search}%");
                    })
                    ->orWhereHas('proformaInvoice.customer', function ($query) use ($search): void {
                        $query->where('name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('proformaInvoice.order', function ($query) use ($search): void {
                        $query->where('order_number', 'like', "%{$search}%");
                    })
                    ->orWhereHas('proformaInvoice.orders', function ($query) use ($search): void {
                        $query->where('order_number', 'like', "%{$search}%");
                    });
            });
        }

        if (! empty($validated['invoice_id'])) {
            $query->where('invoice_id', $validated['invoice_id']);
        }

        if (! empty($validated['proforma_invoice_id'])) {
            $query->where('proforma_invoice_id', $validated['proforma_invoice_id']);
        }

        if (! empty($validated['payment_method'])) {
            $query->where('payment_method', $validated['payment_method']);
        }

        if (! empty($validated['date_from'])) {
            $query->whereDate('payment_date', '>=', $validated['date_from']);
        }

        if (! empty($validated['date_to'])) {
            $query->whereDate('payment_date', '<=', $validated['date_to']);
        }

        $payments = $query
            ->latest()
            ->paginate($perPage)
            ->appends($validated);

        return $this->successResponse($payments, 'Payments fetched successfully.');
    }
}
