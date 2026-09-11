<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('users', 'is_frozen')) {
            Schema::table('users', function (Blueprint $table): void {
                $table->boolean('is_frozen')->default(false)->after('status')->index();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('users', 'is_frozen')) {
            Schema::table('users', function (Blueprint $table): void {
                $table->dropIndex(['is_frozen']);
                $table->dropColumn('is_frozen');
            });
        }
    }
};
