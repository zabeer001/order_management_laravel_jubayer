<?php

namespace App\Http\Controllers\Api\Invoice\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Invoice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InvoiceIndexService
{
    use ApiResponse;

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'proforma_invoice_id' => ['nullable', 'integer', 'exists:proforma_invoices,id'],
            'status' => ['nullable', 'string', 'max:50'],
            'payment_status' => ['nullable', 'string', 'max:50'],
            'payable_only' => ['nullable', 'boolean'],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $perPage = (int) ($validated['per_page'] ?? 15);

        $query = Invoice::query()
            ->with([
                'customer:id,name,email,mobile',
                'proformaInvoice:id,pi_number',
                'creator:id,name',
            ])
            ->withSum('payments as paid_total', 'paid_amount')
            ->withCount(['items', 'orders', 'payments']);

        if (! empty($validated['search'])) {
            $search = $validated['search'];

            $query->where(function ($query) use ($search): void {
                $query
                    ->where('invoice_number', 'like', "%{$search}%")
                    ->orWhere('document_type', 'like', "%{$search}%")
                    ->orWhere('payment_type', 'like', "%{$search}%")
                    ->orWhere('payment_status', 'like', "%{$search}%")
                    ->orWhere('status', 'like', "%{$search}%")
                    ->orWhereHas('customer', function ($query) use ($search): void {
                        $query->where('name', 'like', "%{$search}%");
                    });
            });
        }

        if (! empty($validated['customer_id'])) {
            $query->where('customer_id', $validated['customer_id']);
        }

        if (! empty($validated['proforma_invoice_id'])) {
            $query->where('proforma_invoice_id', $validated['proforma_invoice_id']);
        }

        if ($request->boolean('payable_only')) {
            $query->withOutstandingBalance();
        }

        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        if (! empty($validated['payment_status'])) {
            $query->where('payment_status', $validated['payment_status']);
        }

        if (! empty($validated['date_from'])) {
            $query->whereDate('invoice_date', '>=', $validated['date_from']);
        }

        if (! empty($validated['date_to'])) {
            $query->whereDate('invoice_date', '<=', $validated['date_to']);
        }

        $invoices = $query
            ->latest()
            ->paginate($perPage)
            ->appends($validated);

        $invoices->getCollection()->transform(function (Invoice $invoice): Invoice {
            $paidTotal = (float) ($invoice->paid_total ?? 0);
            $totalAmount = (float) ($invoice->total_amount ?? 0);

            $invoice->setAttribute('paid_total', round($paidTotal, 2));
            $invoice->setAttribute('due_total', round(max($totalAmount - $paidTotal, 0), 2));

            return $invoice;
        });

        return $this->successResponse($invoices, 'Invoices fetched successfully.');
    }
}
