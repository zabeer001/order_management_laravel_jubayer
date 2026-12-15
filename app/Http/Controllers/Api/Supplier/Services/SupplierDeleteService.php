<?php

namespace App\Http\Controllers\Api\Supplier\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class SupplierDeleteService
{
    use ApiResponse;

    public function handle(Supplier $supplier): JsonResponse
    {
        if ($supplier->purchases()->exists()
            || DB::table('accounting_documents')->where('supplier_id', $supplier->id)->exists()
            || DB::table('accounting_payments')->where('supplier_id', $supplier->id)->exists()) {
            return $this->errorResponse('Supplier is already used and cannot be deleted.', 422);
        }

        $supplier->delete();

        return $this->successResponse(null, 'Supplier deleted successfully.');
    }
}
