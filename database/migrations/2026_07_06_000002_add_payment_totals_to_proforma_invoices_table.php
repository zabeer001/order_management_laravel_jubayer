<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('proforma_invoices', function (Blueprint $table) {
            $table->decimal('paid_total', 15, 2)->nullable()->default(0)->after('grand_total');
            $table->decimal('due_total', 15, 2)->nullable()->default(0)->after('paid_total');
        });

        DB::table('proforma_invoices')
            ->select(['id', 'order_id', 'grand_total'])
            ->orderBy('id')
            ->chunkById(500, function ($proformaInvoices): void {
                foreach ($proformaInvoices as $proformaInvoice) {
                    $invoiceIds = DB::table('invoice_order')
                        ->where('order_id', $proformaInvoice->order_id)
                        ->pluck('invoice_id');
                    $legacyInvoiceId = DB::table('orders')
                        ->where('id', $proformaInvoice->order_id)
                        ->value('invoice_id');

                    if ($legacyInvoiceId) {
                        $invoiceIds->push($legacyInvoiceId);
                    }

                    $invoiceIds = $invoiceIds->unique()->values();
                    $paidTotal = $invoiceIds->isEmpty()
                        ? 0
                        : (float) DB::table('payments')->whereIn('invoice_id', $invoiceIds)->sum('paid_amount');
                    $grandTotal = (float) ($proformaInvoice->grand_total ?? 0);

                    DB::table('proforma_invoices')
                        ->where('id', $proformaInvoice->id)
                        ->update([
                            'paid_total' => $paidTotal,
                            'due_total' => max($grandTotal - $paidTotal, 0),
                        ]);
                }
            });
    }

    public function down(): void
    {
        Schema::table('proforma_invoices', function (Blueprint $table) {
            $table->dropColumn(['paid_total', 'due_total']);
        });
    }
};
