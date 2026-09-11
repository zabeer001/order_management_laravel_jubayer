<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('invoices', 'proforma_invoice_id')) {
            Schema::table('invoices', function (Blueprint $table) {
                $table->foreignId('proforma_invoice_id')
                    ->nullable()
                    ->constrained()
                    ->nullOnDelete();

                $table->index(['proforma_invoice_id', 'invoice_date'], 'invoices_pi_date_index');
            });
        }

        DB::table('invoice_order')
            ->join('proforma_invoice_order', 'invoice_order.order_id', '=', 'proforma_invoice_order.order_id')
            ->select('invoice_order.invoice_id', DB::raw('MIN(proforma_invoice_order.proforma_invoice_id) as proforma_invoice_id'))
            ->groupBy('invoice_order.invoice_id')
            ->orderBy('invoice_order.invoice_id')
            ->chunk(500, function ($rows): void {
                foreach ($rows as $row) {
                    DB::table('invoices')
                        ->where('id', $row->invoice_id)
                        ->whereNull('proforma_invoice_id')
                        ->update(['proforma_invoice_id' => $row->proforma_invoice_id]);
                }
            });
    }

    public function down(): void
    {
        if (! Schema::hasColumn('invoices', 'proforma_invoice_id')) {
            return;
        }

        Schema::table('invoices', function (Blueprint $table) {
            $table->dropForeign(['proforma_invoice_id']);
            $table->dropIndex('invoices_pi_date_index');
            $table->dropColumn('proforma_invoice_id');
        });
    }
};
