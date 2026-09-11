<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->string('item_code')->nullable()->index();
            $table->string('item_name')->nullable()->index();
            $table->string('item_type')->nullable()->index();
            $table->string('color')->nullable()->index();
            $table->string('unit')->nullable()->index(); // pcs , kg , tons 
            $table->text('description')->nullable();
            $table->string('size_type')->nullable()->index();
            $table->string('currency')->nullable()->default('BDT');
            $table->string('hh_code')->nullable()->index();
            $table->decimal('weight', 15, 3)->nullable();
            $table->decimal('quantity', 15, 2)->nullable();
            $table->decimal('unit_price', 15, 2)->nullable()->default(0);
            $table->decimal('line_total', 15, 2)->nullable()->default(0);
            $table->decimal('pp_qty', 15, 2)->nullable();
            $table->decimal('yarn_qty', 15, 2)->nullable();
            $table->decimal('material_amount', 15, 2)->nullable();
            $table->text('remarks')->nullable();
            $table->timestamps();
            $table->index(['order_id', 'item_name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_items');
    }
};
