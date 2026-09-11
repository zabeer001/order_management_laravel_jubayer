<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('invoices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained()->cascadeOnDelete();
            $table->foreignId('proforma_invoice_id')->nullable()->constrained()->nullOnDelete();
            $table->string('invoice_number')->nullable()->unique();
            $table->string('document_type')->nullable()->default('invoice')->index();
            $table->date('invoice_date')->nullable()->index();
            $table->string('currency')->nullable()->default('BDT');
            $table->string('payment_type')->nullable()->index();
            $table->decimal('conversion_rate', 15, 6)->nullable();
            $table->decimal('subtotal', 15, 2)->nullable()->default(0);
            $table->decimal('total_amount', 15, 2)->nullable()->default(0);
            $table->decimal('payable_amount', 15, 2)->nullable()->default(0);
            $table->text('amount_in_words')->nullable();
            $table->text('remarks')->nullable();
            $table->text('terms_text')->nullable();
            $table->string('payment_status')->nullable()->default('unpaid')->index();
            $table->string('status')->nullable()->default('draft')->index();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['customer_id', 'status']);
            $table->index(['customer_id', 'invoice_date']);
            $table->index(['proforma_invoice_id', 'invoice_date'], 'invoices_pi_date_index');
            $table->index(['payment_status', 'invoice_date']);
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->foreign('invoice_id')->references('id')->on('invoices')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropForeign(['invoice_id']);
        });

        Schema::dropIfExists('invoices');
    }
};
