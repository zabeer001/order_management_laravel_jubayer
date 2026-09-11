<?php

namespace App\Http\Controllers\Api\Customer\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

class CustomerDeleteService
{
    use ApiResponse;

    public function handle(Customer $customer): JsonResponse
    {
        if ($customer->orders()->exists() || $customer->invoices()->exists() || $customer->deliveryChallans()->exists()) {
            throw ValidationException::withMessages([
                'customer' => ['Customers with linked orders, invoices, or delivery challans cannot be deleted.'],
            ]);
        }

        $customer->delete();

        return $this->successResponse(null, 'Customer deleted successfully.');
    }
}
