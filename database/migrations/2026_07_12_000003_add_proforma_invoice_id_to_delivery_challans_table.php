<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('delivery_challans', function (Blueprint $table) {
            if (! Schema::hasColumn('delivery_challans', 'proforma_invoice_id')) {
                $table->foreignId('proforma_invoice_id')->nullable()->after('order_id')->constrained()->nullOnDelete();
            }
        });

        if (Schema::hasColumn('delivery_challans', 'proforma_invoice_id')) {
            DB::table('delivery_challans')
                ->join('proforma_invoice_order', 'delivery_challans.order_id', '=', 'proforma_invoice_order.order_id')
                ->whereNull('delivery_challans.proforma_invoice_id')
                ->select('delivery_challans.id', DB::raw('MIN(proforma_invoice_order.proforma_invoice_id) as proforma_invoice_id'))
                ->groupBy('delivery_challans.id')
                ->orderBy('delivery_challans.id')
                ->chunk(500, function ($rows): void {
                    foreach ($rows as $row) {
                        DB::table('delivery_challans')
                            ->where('id', $row->id)
                            ->update(['proforma_invoice_id' => $row->proforma_invoice_id]);
                    }
                });
        }

        if (! $this->hasIndex('delivery_challans', 'delivery_challans_pi_date_index')) {
            Schema::table('delivery_challans', function (Blueprint $table) {
                $table->index(['proforma_invoice_id', 'challan_date'], 'delivery_challans_pi_date_index');
            });
        }
    }

    public function down(): void
    {
        Schema::table('delivery_challans', function (Blueprint $table) {
            if ($this->hasIndex('delivery_challans', 'delivery_challans_pi_date_index')) {
                $table->dropIndex('delivery_challans_pi_date_index');
            }
            $table->dropForeign(['proforma_invoice_id']);
            $table->dropColumn('proforma_invoice_id');
        });
    }

    private function hasIndex(string $table, string $index): bool
    {
        return collect(Schema::getIndexes($table))->contains(
            fn (array $existingIndex): bool => ($existingIndex['name'] ?? null) === $index
        );
    }
};
