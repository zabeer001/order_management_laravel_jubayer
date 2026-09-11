<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('delivery_challan_variant_lines', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('delivery_challan_id')->constrained()->cascadeOnDelete();
            $table->foreignId('order_item_style_id')->nullable()->constrained('order_item_styles')->restrictOnDelete();
            $table->decimal('quantity', 15, 2)->default(0);
            $table->string('unit')->nullable();
            $table->string('item_code_snapshot')->nullable();
            $table->string('item_name_snapshot')->nullable();
            $table->string('variant_name_snapshot')->nullable();
            $table->json('custom_fields_snapshot')->nullable();
            $table->boolean('legacy_unallocated')->default(false);
            $table->timestamps();

            $table->unique(['delivery_challan_id', 'order_item_style_id'], 'challan_variant_unique');
            $table->index(['order_item_style_id', 'delivery_challan_id'], 'variant_challan_index');
        });

        DB::table('delivery_challans')
            ->orderBy('id')
            ->chunkById(100, function ($challans): void {
                foreach ($challans as $challan) {
                    $variants = DB::table('order_item_styles')
                        ->join('order_items', 'order_items.id', '=', 'order_item_styles.order_item_id')
                        ->where('order_items.order_id', $challan->order_id)
                        ->select([
                            'order_item_styles.id',
                            'order_item_styles.style_name',
                            'order_item_styles.custom_fields',
                            'order_items.item_code',
                            'order_items.item_name',
                            'order_items.unit',
                        ])
                        ->get();

                    $variant = $variants->count() === 1 ? $variants->first() : null;

                    DB::table('delivery_challan_variant_lines')->insert([
                        'delivery_challan_id' => $challan->id,
                        'order_item_style_id' => $variant?->id,
                        'quantity' => $challan->delivery_qty ?? 0,
                        'unit' => $variant?->unit ?? $challan->delivery_unit,
                        'item_code_snapshot' => $variant?->item_code,
                        'item_name_snapshot' => $variant?->item_name,
                        'variant_name_snapshot' => $variant?->style_name ?? 'Legacy unallocated',
                        'custom_fields_snapshot' => $variant?->custom_fields,
                        'legacy_unallocated' => $variant === null,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            });

        DB::table('orders')
            ->orderBy('id')
            ->chunkById(100, function ($orders): void {
                foreach ($orders as $order) {
                    $variantOrderedQty = (float) DB::table('order_item_styles')
                        ->join('order_items', 'order_items.id', '=', 'order_item_styles.order_item_id')
                        ->where('order_items.order_id', $order->id)
                        ->sum('order_item_styles.quantity');
                    $orderedQty = $variantOrderedQty > 0
                        ? $variantOrderedQty
                        : (float) ($order->ordered_qty ?? 0);
                    $deliveredQty = (float) DB::table('delivery_challans')
                        ->where('order_id', $order->id)
                        ->where('status', 'delivered')
                        ->sum('delivery_qty');
                    $status = $deliveredQty <= 0
                        ? 'pending'
                        : ($orderedQty > 0 && $deliveredQty >= $orderedQty ? 'delivered' : 'partial');

                    DB::table('orders')->where('id', $order->id)->update([
                        'delivery_status' => $status,
                    ]);
                }
            });
    }

    public function down(): void
    {
        Schema::dropIfExists('delivery_challan_variant_lines');
    }
};
