<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('invoice_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')->constrained()->cascadeOnDelete();
            $table->foreignId('order_item_id')->nullable()->constrained()->nullOnDelete();
            $table->text('description')->nullable();
            $table->string('size_type')->nullable()->index();
            $table->decimal('quantity', 15, 2)->nullable();
            $table->decimal('unit_price', 15, 2)->nullable()->default(0);
            $table->decimal('line_total', 15, 2)->nullable()->default(0);
            $table->decimal('pp_qty', 15, 2)->nullable();
            $table->decimal('yarn_qty', 15, 2)->nullable();
            $table->decimal('material_amount', 15, 2)->nullable();
            $table->timestamps();

            $table->index(['invoice_id', 'order_item_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('invoice_items');
    }
};
