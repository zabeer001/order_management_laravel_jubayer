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
            $table->date('delivery_date')->nullable()->after('pi_expire_date')->index();
        });

        DB::table('proforma_invoices')
            ->select(['id', 'order_id'])
            ->whereNotNull('order_id')
            ->whereNull('delivery_date')
            ->orderBy('id')
            ->chunkById(500, function ($proformaInvoices): void {
                foreach ($proformaInvoices as $proformaInvoice) {
                    $deliveryDate = DB::table('orders')
                        ->where('id', $proformaInvoice->order_id)
                        ->value('delivery_date');

                    if ($deliveryDate) {
                        DB::table('proforma_invoices')
                            ->where('id', $proformaInvoice->id)
                            ->update(['delivery_date' => $deliveryDate]);
                    }
                }
            });
    }

    public function down(): void
    {
        Schema::table('proforma_invoices', function (Blueprint $table) {
            $table->dropIndex(['delivery_date']);
            $table->dropColumn('delivery_date');
        });
    }
};
