<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('proforma_invoice_order', function (Blueprint $table) {
            $table->id();
            $table->foreignId('proforma_invoice_id')->constrained()->cascadeOnDelete();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['proforma_invoice_id', 'order_id'], 'pi_order_unique');
            $table->index(['order_id', 'proforma_invoice_id'], 'pi_order_order_invoice_index');
        });

        $now = now();
        DB::table('proforma_invoices')
            ->whereNotNull('order_id')
            ->select(['id', 'order_id'])
            ->orderBy('id')
            ->chunkById(500, function ($proformaInvoices) use ($now): void {
                $rows = $proformaInvoices->map(fn ($proformaInvoice) => [
                    'proforma_invoice_id' => $proformaInvoice->id,
                    'order_id' => $proformaInvoice->order_id,
                    'created_at' => $now,
                    'updated_at' => $now,
                ])->all();

                DB::table('proforma_invoice_order')->insertOrIgnore($rows);
            });
    }

    public function down(): void
    {
        Schema::dropIfExists('proforma_invoice_order');
    }
};
