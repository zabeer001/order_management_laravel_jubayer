<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('raw_material_purchases', function (Blueprint $table) {
            $table->id();
            $table->foreignId('supplier_id')->constrained()->restrictOnDelete();
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->string('purchase_number')->nullable()->unique();
            $table->string('source_type')->nullable()->default('local_purchase')->index();
            $table->string('payment_mode')->nullable()->default('cash')->index();
            $table->string('lc_type')->nullable()->index();
            $table->date('purchase_date')->nullable()->index();
            $table->string('currency')->nullable()->default('BDT');
            $table->decimal('exchange_rate', 15, 4)->nullable()->default(1);
            $table->decimal('subtotal', 15, 2)->nullable()->default(0);
            $table->decimal('tax_amount', 15, 2)->nullable()->default(0);
            $table->decimal('shipping_cost', 15, 2)->nullable()->default(0);
            $table->decimal('customs_cost', 15, 2)->nullable()->default(0);
            $table->decimal('other_cost', 15, 2)->nullable()->default(0);
            $table->decimal('grand_total', 15, 2)->nullable()->default(0);
            $table->string('status')->nullable()->default('draft')->index();
            $table->text('remarks')->nullable();
            $table->string('lc_number')->nullable()->index();
            $table->string('lc_bank_name')->nullable();
            $table->date('lc_opening_date')->nullable();
            $table->decimal('lc_value', 15, 2)->nullable();
            $table->string('lc_currency')->nullable();
            $table->decimal('lc_margin_amount', 15, 2)->nullable()->default(0);
            $table->decimal('lc_charges', 15, 2)->nullable()->default(0);
            $table->date('shipment_date')->nullable();
            $table->date('expected_arrival_date')->nullable();
            $table->string('import_document_number')->nullable()->index();
            $table->date('expiry_date')->nullable();
            $table->date('last_shipment_date')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['supplier_id', 'purchase_date']);
            $table->index(['order_id', 'purchase_date']);
            $table->index(['source_type', 'status']);
            $table->index(['payment_mode', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('raw_material_purchases');
    }
};
