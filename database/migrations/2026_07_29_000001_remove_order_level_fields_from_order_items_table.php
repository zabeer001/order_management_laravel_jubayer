<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('orders')
            ->select('id', 'pp_qty', 'yarn_qty', 'material_amount')
            ->orderBy('id')
            ->chunkById(100, function ($orders): void {
                foreach ($orders as $order) {
                    $itemTotals = DB::table('order_items')
                        ->where('order_id', $order->id)
                        ->selectRaw('SUM(pp_qty) as pp_qty, SUM(yarn_qty) as yarn_qty, SUM(material_amount) as material_amount')
                        ->first();

                    $updates = [];

                    foreach (['pp_qty', 'yarn_qty', 'material_amount'] as $field) {
                        if ($order->{$field} === null && $itemTotals->{$field} !== null) {
                            $updates[$field] = $itemTotals->{$field};
                        }
                    }

                    if ($updates !== []) {
                        DB::table('orders')->where('id', $order->id)->update($updates);
                    }
                }
            });

        Schema::table('order_items', function (Blueprint $table): void {
            $table->dropColumn(['pp_qty', 'yarn_qty', 'material_amount']);
        });
    }

    public function down(): void
    {
        Schema::table('order_items', function (Blueprint $table): void {
            $table->decimal('pp_qty', 15, 2)->nullable();
            $table->decimal('yarn_qty', 15, 2)->nullable();
            $table->decimal('material_amount', 15, 2)->nullable();
        });
    }
};
