<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('accounting_items', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('code')->unique();
            $table->string('category');
            $table->string('unit');
            $table->timestamps();
        });
        Schema::create('accounting_heads', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('group');
            $table->timestamps();
        });
        Schema::create('accounting_documents', function (Blueprint $table) {
            $table->id();
            $table->string('type')->index();
            $table->string('number')->unique();
            $table->date('date')->index();
            $table->foreignId('supplier_id')->nullable()->constrained()->restrictOnDelete();
            $table->foreignId('purchase_order_id')->nullable()->constrained('accounting_documents')->restrictOnDelete();
            $table->string('recipient')->nullable();
            $table->decimal('amount', 16, 2);
            $table->string('status')->default('open')->index();
            $table->date('settled_date')->nullable();
            $table->text('remarks')->nullable();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });
        Schema::create('accounting_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('document_id')->constrained('accounting_documents')->cascadeOnDelete();
            $table->foreignId('item_id')->nullable()->constrained('accounting_items')->restrictOnDelete();
            $table->foreignId('head_id')->nullable()->constrained('accounting_heads')->restrictOnDelete();
            $table->string('description');
            $table->decimal('quantity', 16, 4);
            $table->decimal('rate', 16, 2);
            $table->decimal('amount', 16, 2);
        });
        Schema::create('accounting_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('supplier_id')->constrained()->restrictOnDelete();
            $table->foreignId('bill_id')->nullable()->constrained('accounting_documents')->restrictOnDelete();
            $table->foreignId('advance_id')->nullable()->constrained('accounting_payments')->restrictOnDelete();
            $table->string('kind');
            $table->date('date')->index();
            $table->decimal('amount', 16, 2);
            $table->string('method');
            $table->string('reference')->nullable();
            $table->date('cheque_date')->nullable();
            $table->date('cleared_date')->nullable()->index();
            $table->string('status')->index();
            $table->text('remarks')->nullable();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });
        Schema::create('accounting_adjustments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('advance_id')->constrained('accounting_payments')->restrictOnDelete();
            $table->foreignId('bill_id')->constrained('accounting_documents')->restrictOnDelete();
            $table->date('date');
            $table->decimal('amount', 16, 2);
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });
        Schema::create('accounting_sales', function (Blueprint $table) {
            $table->id();
            $table->unsignedSmallInteger('year');
            $table->unsignedTinyInteger('month');
            $table->string('category');
            $table->decimal('amount', 16, 2);
            $table->timestamps();
            $table->unique(['year', 'month', 'category']);
        });
        Schema::create('accounting_cash_entries', function (Blueprint $table) {
            $table->id();
            $table->date('date')->index();
            $table->string('kind');
            $table->string('direction');
            $table->decimal('amount', 16, 2);
            $table->string('reference');
            $table->foreignId('document_id')->nullable()->constrained('accounting_documents')->restrictOnDelete();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });
        $groups = [
            'raw_material' => ['Hook', 'Wax yarn', 'Lock string'],
            'factory_overhead' => ['Factory salary', 'Overtime', 'Benefits', 'Electricity', 'Maintenance', 'Factory transportation', 'Factory rent', 'Factory supplies', 'Commission', 'Mould / machine expenses', 'Depreciation'],
            'administration' => ['Office salary', 'Administration transportation', 'Commercial expenses', 'Other administrative expenses'],
        ];
        foreach ($groups as $group => $heads) {
            foreach ($heads as $name) {
                DB::table('accounting_heads')->insert(['name' => $name, 'group' => $group, 'created_at' => now(), 'updated_at' => now()]);
            }
        }
    }

    public function down(): void
    {
        foreach (['accounting_cash_entries', 'accounting_sales', 'accounting_adjustments', 'accounting_payments', 'accounting_lines', 'accounting_documents', 'accounting_heads', 'accounting_items'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
