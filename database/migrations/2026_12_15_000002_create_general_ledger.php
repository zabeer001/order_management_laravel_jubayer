<?php

use App\Services\Accounting\GeneralLedgerService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ledger_accounts', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->string('type');
            $table->string('reporting_group')->nullable();
            $table->string('sales_category')->nullable();
            $table->boolean('is_cash')->default(false);
            $table->boolean('is_system')->default(false);
            $table->foreignId('head_id')->nullable()->unique()->constrained('accounting_heads')->restrictOnDelete();
            $table->timestamps();
        });
        Schema::create('ledger_journals', function (Blueprint $table) {
            $table->id();
            $table->date('date')->index();
            $table->string('reference');
            $table->text('description');
            $table->string('source_type')->index();
            $table->unsignedBigInteger('source_id')->nullable();
            $table->string('source_key')->unique();
            $table->foreignId('reversal_of')->nullable()->unique()->constrained('ledger_journals')->restrictOnDelete();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
            $table->index(['source_type', 'source_id']);
        });
        Schema::create('ledger_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('journal_id')->constrained('ledger_journals')->restrictOnDelete();
            $table->foreignId('account_id')->constrained('ledger_accounts')->restrictOnDelete();
            $table->foreignId('supplier_id')->nullable()->constrained('suppliers')->restrictOnDelete();
            $table->string('description')->nullable();
            $table->decimal('debit', 18, 2)->default(0);
            $table->decimal('credit', 18, 2)->default(0);
        });
        $accounts = [
            ['1000', 'Cash in hand', 'asset', true], ['1010', 'Bank', 'asset', true], ['1020', 'Mobile money', 'asset', true],
            ['1100', 'Accounts receivable', 'asset', false], ['1200', 'Supplier advances', 'asset', false],
            ['1300', 'Employee / IOU advances', 'asset', false], ['2000', 'Accounts payable', 'liability', false],
            ['2100', 'Unallocated receipts', 'liability', false], ['3000', 'Opening balance equity', 'equity', false],
        ];
        foreach ($accounts as [$code, $name, $type, $cash]) {
            DB::table('ledger_accounts')->insert(['code' => $code, 'name' => $name, 'type' => $type, 'is_cash' => $cash, 'is_system' => true, 'created_at' => now(), 'updated_at' => now()]);
        }
        foreach (['hook', 'wax_yarn', 'lock_string'] as $index => $category) {
            DB::table('ledger_accounts')->insert(['code' => (string) (4001 + $index), 'name' => ucwords(str_replace('_', ' ', $category)).' sales', 'type' => 'revenue', 'sales_category' => $category, 'is_system' => true, 'created_at' => now(), 'updated_at' => now()]);
        }
        // Import historical module records exactly once, using deterministic source keys.
        app(GeneralLedgerService::class)->backfill();
    }

    public function down(): void
    {
        Schema::dropIfExists('ledger_entries');
        Schema::dropIfExists('ledger_journals');
        Schema::dropIfExists('ledger_accounts');
    }
};
