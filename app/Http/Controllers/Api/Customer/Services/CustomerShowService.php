<?php

namespace App\Http\Controllers\Api\Customer\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Customer;
use App\Models\Invoice;
use Illuminate\Http\JsonResponse;

class CustomerShowService
{
    use ApiResponse;

    public function handle(Customer $customer): JsonResponse
    {
        $customer->load([
            'invoices' => fn ($query) => $query
                ->select(['id', 'customer_id', 'invoice_number', 'invoice_date', 'currency', 'total_amount', 'status', 'payment_status'])
                ->with(['orders:id,delivery_status'])
                ->orderByDesc('invoice_date')
                ->orderByDesc('id'),
            'invoices.payments' => fn ($query) => $query->select([
                'payments.id',
                'payments.invoice_id',
                'payments.payment_date',
                'payments.paid_amount',
                'payments.payment_method',
                'payments.reference_number',
            ]),
        ]);

        $customer->loadCount([
            'orders',
            'invoices',
            'deliveryChallans',
        ]);

        $customer->invoices->transform(function (Invoice $invoice): Invoice {
            $invoiceTotal = (float) ($invoice->total_amount ?? 0);
            $paymentTotal = (float) $invoice->payments->sum('paid_amount');
            $deliveryComplete = $invoice->orders->isNotEmpty()
                && $invoice->orders->every(fn ($order): bool => $order->delivery_status === 'delivered');

            $invoice->setAttribute('payment_total_amount', round($paymentTotal, 2));
            $invoice->setAttribute('due_amount', $deliveryComplete
                ? round(max($invoiceTotal - $paymentTotal, 0), 2)
                : 0);
            $invoice->setAttribute('payments_count', $invoice->payments->count());
            $invoice->unsetRelation('orders');

            return $invoice;
        });

        $invoiceTotal = (float) $customer->invoices->sum('total_amount');
        $paymentTotal = (float) $customer->invoices->sum('payment_total_amount');
        $customer->setAttribute('invoice_total_amount', round($invoiceTotal, 2));
        $customer->setAttribute('payment_total_amount', round($paymentTotal, 2));
        $customer->setAttribute('due_amount', round((float) $customer->invoices->sum('due_amount'), 2));
        $customer->setAttribute('due_currency', $customer->payment_currency ?: 'BDT');

        return $this->successResponse($customer, 'Customer fetched successfully.');
    }
}
