<?php

namespace App\Http\Controllers\Api\Customer\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerIndexService
{
    use ApiResponse;

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $perPage = (int) ($validated['per_page'] ?? 15);

        $query = Customer::query()
            ->withSum('invoices as invoice_total_amount', 'total_amount')
            ->withSum('invoicePayments as payment_total_amount', 'paid_amount')
            ->withCount([
                'orders',
                'invoices',
                'deliveryChallans',
            ])
            ->latest();

        if (! empty($validated['search'])) {
            $search = $validated['search'];

            $query->where(function ($query) use ($search): void {
                $query
                    ->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('mobile', 'like', "%{$search}%")
                    ->orWhere('contact_person', 'like', "%{$search}%")
                    ->orWhere('payment_type', 'like', "%{$search}%")
                    ->orWhere('bin_vat_number', 'like', "%{$search}%");
            });
        }

        $customers = $query
            ->paginate($perPage)
            ->appends($validated);

        $customers->getCollection()->transform(function (Customer $customer): Customer {
            $invoiceTotal = (float) ($customer->invoice_total_amount ?? 0);
            $paymentTotal = (float) ($customer->payment_total_amount ?? 0);

            $customer->setAttribute('invoice_total_amount', round($invoiceTotal, 2));
            $customer->setAttribute('payment_total_amount', round($paymentTotal, 2));
            $customer->setAttribute('due_amount', round($invoiceTotal - $paymentTotal, 2));
            $customer->setAttribute('due_currency', $customer->payment_currency ?: 'BDT');

            return $customer;
        });

        return $this->successResponse($customers, 'Customers fetched successfully.');
    }
}
