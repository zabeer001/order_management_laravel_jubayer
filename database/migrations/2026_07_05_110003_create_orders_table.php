<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained()->cascadeOnDelete();
            $table->foreignId('invoice_id')->nullable()->index();
            $table->string('order_number')->nullable()->unique();
            $table->string('production_order_number')->nullable()->unique();
            $table->date('order_date')->nullable()->index();
            $table->date('delivery_date')->nullable()->index();
            $table->string('po_number')->nullable()->index();
            $table->string('work_order_number')->nullable()->index();
            $table->string('reference_number')->nullable()->index();
            $table->string('file_reference')->nullable()->index();
            $table->string('currency')->nullable()->default('BDT');
            $table->string('payment_type')->nullable()->index();
            $table->decimal('ordered_qty', 15, 2)->nullable();
            $table->decimal('pp_qty', 15, 2)->nullable();
            $table->decimal('yarn_qty', 15, 2)->nullable();
            $table->decimal('material_amount', 15, 2)->nullable();
            $table->string('status')->nullable()->default('draft')->index();
            $table->string('delivery_status')->nullable()->default('pending')->index();
            $table->text('remarks')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['customer_id', 'status']);
            $table->index(['customer_id', 'order_date']);
            $table->index(['invoice_id', 'delivery_status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
