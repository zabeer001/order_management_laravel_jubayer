<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('order_items', 'item_code')) {
            Schema::table('order_items', function (Blueprint $table) {
                $table->string('item_code')->nullable();
            });
        }

        if ($this->hasIndex('order_items_item_code_unique')) {
            Schema::table('order_items', function (Blueprint $table) {
                $table->dropUnique('order_items_item_code_unique');
            });
        }

        if (! $this->hasIndex('order_items_item_code_index')) {
            Schema::table('order_items', function (Blueprint $table) {
                $table->index('item_code');
            });
        }
    }

    public function down(): void
    {
        if (! Schema::hasColumn('order_items', 'item_code')) {
            return;
        }

        if ($this->hasIndex('order_items_item_code_index')) {
            Schema::table('order_items', function (Blueprint $table) {
                $table->dropIndex('order_items_item_code_index');
            });
        }

        if (! $this->hasIndex('order_items_item_code_unique')) {
            Schema::table('order_items', function (Blueprint $table) {
                $table->unique('item_code');
            });
        }
    }

    private function hasIndex(string $indexName): bool
    {
        $connection = DB::connection();
        $driver = $connection->getDriverName();

        if ($driver === 'mysql') {
            return collect($connection->select('SHOW INDEX FROM order_items'))
                ->contains(fn ($index) => $index->Key_name === $indexName);
        }

        if ($driver === 'sqlite') {
            return collect($connection->select('PRAGMA index_list(order_items)'))
                ->contains(fn ($index) => $index->name === $indexName);
        }

        return Schema::hasColumn('order_items', 'item_code');
    }
};
