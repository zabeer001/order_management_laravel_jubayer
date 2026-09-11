<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('proforma_invoices')
            ->select(['id', 'subtotal', 'bank_document_charge', 'freight_courier_charge'])
            ->orderBy('id')
            ->chunkById(500, function ($proformaInvoices): void {
                foreach ($proformaInvoices as $proformaInvoice) {
                    $grandTotal = round(
                        (float) ($proformaInvoice->subtotal ?? 0)
                        + (float) ($proformaInvoice->bank_document_charge ?? 0)
                        + (float) ($proformaInvoice->freight_courier_charge ?? 0),
                        2,
                    );

                    DB::table('proforma_invoices')
                        ->where('id', $proformaInvoice->id)
                        ->update(['grand_total' => $grandTotal]);
                }
            });
    }

    public function down(): void
    {
        // The previous incorrect totals cannot be reconstructed safely.
    }
};
