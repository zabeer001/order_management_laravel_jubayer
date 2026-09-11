<?php

namespace App\Http\Controllers\Api\Item\Services\Concerns;

use Illuminate\Validation\Rule;

trait ValidatesItem
{
    /**
     * @return array<string, mixed>
     */
    private function rules(?int $itemId = null): array
    {
        return [
            'item_code' => ['nullable', 'string', 'max:255', Rule::unique('items', 'item_code')->ignore($itemId)],
            'item_name' => ['nullable', 'string', 'max:255'],
            'item_type' => ['nullable', 'string', 'max:255'],
            'size' => ['nullable', 'string', 'max:255'],
            'color' => ['nullable', 'string', 'max:255'],
            'unit_measurement' => ['nullable', 'string', 'max:255'],
            'price' => ['nullable', 'numeric', 'min:0'],
            'currency' => ['nullable', 'string', Rule::in(['BDT', 'USD'])],
            'hh_code' => ['nullable', 'string', 'max:255'],
            'weight' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}
