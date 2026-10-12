<?php

namespace App\Http\Controllers\Api\Customer\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Customer;
use App\Services\Customers\CustomerIdentityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CustomerUpdateService
{
    use ApiResponse;

    public function __construct(private readonly CustomerIdentityService $customerIdentityService) {}

    public function handle(Request $request, Customer $customer): JsonResponse
    {
        $validated = $request->validate($this->rules());
        $customer = $this->customerIdentityService->updateUnique($customer, $validated);

        return $this->successResponse($customer, 'Customer updated successfully.');
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(): array
    {
        return [
            'name' => ['nullable', 'string', 'max:255'],
            'address' => ['nullable', 'string'],
            'delivery_address' => ['nullable', 'string'],
            'shipping_address' => ['nullable', 'string'],
            'mobile' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'bin_vat_number' => ['nullable', 'string', 'max:255'],
            'contact_person' => ['nullable', 'string', 'max:255'],
            'payment_type' => ['nullable', 'string', 'in:cash,cheque,lc_30,lc_60,lc_90,lc_120'],
            'payment_currency' => ['nullable', 'string', Rule::in(['BDT', 'USD'])],
            'payment_terms' => ['nullable', 'string'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
