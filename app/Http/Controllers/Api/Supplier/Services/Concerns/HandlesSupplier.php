<?php

namespace App\Http\Controllers\Api\Supplier\Services\Concerns;

use Illuminate\Validation\Rule;

trait HandlesSupplier
{
    /**
     * @return array<string, mixed>
     */
    private function rules(): array
    {
        return [
            'company_name' => ['nullable', 'string', 'max:255'],
            'contact_person' => ['nullable', 'string', 'max:255'],
            'mobile' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'country' => ['nullable', 'string', 'max:255'],
            'supplier_type' => ['nullable', 'string', Rule::in(['local', 'foreign', 'both'])],
            'address' => ['nullable', 'string'],
            'notes' => ['nullable', 'string'],
            'is_active' => ['nullable', 'boolean'],
        ];
    }
}
