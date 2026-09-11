<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('invoice_order', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')->constrained()->cascadeOnDelete();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['invoice_id', 'order_id']);
            $table->index(['order_id', 'invoice_id']);
        });

        $now = now();
        DB::table('orders')
            ->whereNotNull('invoice_id')
            ->select(['id', 'invoice_id'])
            ->orderBy('id')
            ->chunkById(500, function ($orders) use ($now): void {
                $rows = $orders->map(fn ($order) => [
                    'invoice_id' => $order->invoice_id,
                    'order_id' => $order->id,
                    'created_at' => $now,
                    'updated_at' => $now,
                ])->all();

                DB::table('invoice_order')->insertOrIgnore($rows);
            });
    }

    public function down(): void
    {
        Schema::dropIfExists('invoice_order');
    }
};
