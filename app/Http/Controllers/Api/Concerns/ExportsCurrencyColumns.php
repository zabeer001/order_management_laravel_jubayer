<?php

namespace App\Http\Controllers\Api\Concerns;

trait ExportsCurrencyColumns
{
    protected function exportCurrency(?string ...$currencies): string
    {
        foreach ($currencies as $currency) {
            $normalized = strtoupper(trim((string) $currency));

            if (in_array($normalized, ['BDT', 'USD'], true)) {
                return $normalized;
            }
        }

        return 'BDT';
    }

    /**
     * @return array{0: mixed, 1: mixed}
     */
    protected function splitCurrencyAmount(mixed $amount, string $currency): array
    {
        if ($amount === null || $amount === '') {
            return [null, null];
        }

        return $this->exportCurrency($currency) === 'USD'
            ? [null, $amount]
            : [$amount, null];
    }
}
