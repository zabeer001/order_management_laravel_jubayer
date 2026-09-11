<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('order_item_styles', function (Blueprint $table): void {
            $table->json('custom_fields_order')->nullable()->after('custom_fields');
        });

        DB::table('order_item_styles')
            ->whereNotNull('custom_fields')
            ->orderBy('id')
            ->chunkById(100, function ($styles): void {
                foreach ($styles as $style) {
                    $fields = json_decode($style->custom_fields, true);

                    if (! is_array($fields)) {
                        continue;
                    }

                    $keys = array_keys($fields);

                    DB::table('order_item_styles')
                        ->where('id', $style->id)
                        ->update(['custom_fields_order' => json_encode($keys)]);
                }
            });
    }

    public function down(): void
    {
        Schema::table('order_item_styles', function (Blueprint $table): void {
            $table->dropColumn('custom_fields_order');
        });
    }
};
