<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('items', function (Blueprint $table) {
            $table->id();
            $table->string('item_code')->nullable()->unique();
            $table->string('item_name')->nullable()->index();
            $table->string('item_type')->nullable()->index();
            $table->string('size')->nullable()->index();
            $table->string('color')->nullable()->index();
            $table->string('unit_measurement')->nullable();
            $table->decimal('price', 15, 2)->nullable()->default(0);
            $table->string('currency')->nullable()->default('BDT');
            $table->string('hh_code')->nullable()->index();
            $table->decimal('weight', 15, 3)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('items');
    }
};
