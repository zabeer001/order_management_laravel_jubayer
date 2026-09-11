<?php

namespace App\Http\Controllers\Api\ProformaInvoice\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\ProformaInvoice;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

class ProformaInvoiceDeleteService
{
    use ApiResponse;

    public function handle(ProformaInvoice $proformaInvoice): JsonResponse
    {
        if ($proformaInvoice->items()->exists()) {
            throw ValidationException::withMessages([
                'proforma_invoice' => ['Proforma invoices with linked items cannot be deleted.'],
            ]);
        }

        $proformaInvoice->delete();

        return $this->successResponse(null, 'Proforma invoice deleted successfully.');
    }
}
