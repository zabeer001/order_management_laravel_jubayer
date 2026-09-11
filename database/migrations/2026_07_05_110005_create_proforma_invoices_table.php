<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('proforma_invoices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('customer_id')->constrained()->cascadeOnDelete();
            $table->string('pi_number')->nullable()->unique();
            $table->date('pi_date')->nullable()->index();
            $table->string('currency')->nullable()->default('BDT');
            $table->string('payment_type')->nullable()->index();
            $table->decimal('conversion_rate', 15, 6)->nullable();
            $table->decimal('subtotal', 15, 2)->nullable()->default(0);
            $table->decimal('bank_document_charge', 15, 2)->nullable()->default(0);
            $table->decimal('freight_courier_charge', 15, 2)->nullable()->default(0);
            $table->decimal('grand_total', 15, 2)->nullable()->default(0);
            $table->text('amount_in_words')->nullable();
            $table->text('remarks')->nullable();
            $table->text('terms_text')->nullable();
            $table->string('status')->nullable()->default('draft')->index();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['customer_id', 'status']);
            $table->index(['customer_id', 'pi_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('proforma_invoices');
    }
};
