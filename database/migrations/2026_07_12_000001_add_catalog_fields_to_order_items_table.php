<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('order_items', function (Blueprint $table) {
            if (! Schema::hasColumn('order_items', 'item_type')) {
                $table->string('item_type')->nullable()->index();
            }

            if (! Schema::hasColumn('order_items', 'color')) {
                $table->string('color')->nullable()->index();
            }

            if (! Schema::hasColumn('order_items', 'currency')) {
                $table->string('currency')->nullable()->default('BDT');
            }

            if (! Schema::hasColumn('order_items', 'hh_code')) {
                $table->string('hh_code')->nullable()->index();
            }

            if (! Schema::hasColumn('order_items', 'weight')) {
                $table->decimal('weight', 15, 3)->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('order_items', function (Blueprint $table) {
            foreach (['item_type', 'color', 'currency', 'hh_code', 'weight'] as $column) {
                if (Schema::hasColumn('order_items', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
