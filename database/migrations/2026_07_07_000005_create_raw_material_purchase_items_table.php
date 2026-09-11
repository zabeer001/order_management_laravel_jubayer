<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('raw_material_purchase_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('raw_material_purchase_id')->constrained()->cascadeOnDelete();
            $table->foreignId('raw_material_id')->constrained()->restrictOnDelete();
            $table->decimal('received_quantity', 15, 2)->nullable()->default(0);
            $table->text('description')->nullable();
            $table->string('unit')->nullable();
            $table->decimal('quantity', 15, 2)->nullable();
            $table->text('remarks')->nullable();
            $table->timestamps();

            $table->index(['raw_material_purchase_id', 'raw_material_id'], 'rm_purchase_item_material_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('raw_material_purchase_items');
    }
};
