<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('order_item_styles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_item_id')->constrained('order_items')->cascadeOnDelete();
            $table->string('style_name');
            $table->string('style_code')->nullable();
            $table->string('color')->nullable();
            $table->string('size')->nullable();
            $table->decimal('quantity', 15, 2)->default(0);
            $table->decimal('unit_price', 15, 2)->default(0);
            $table->decimal('line_total', 15, 2)->default(0);
            $table->json('custom_fields')->nullable();
            $table->text('remarks')->nullable();
            $table->timestamps();

            $table->index(['order_item_id', 'style_name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_item_styles');
    }
};
