<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('delivery_challans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained()->cascadeOnDelete();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('proforma_invoice_id')->nullable()->constrained()->nullOnDelete();
            $table->string('challan_number')->nullable()->unique();
            $table->date('challan_date')->nullable()->index();
            $table->decimal('delivery_qty', 15, 2)->nullable()->default(0);
            $table->string('delivery_unit')->nullable()->index();
            $table->string('delivery_person_name')->nullable()->index();
            $table->string('package_info')->nullable()->index();
            $table->decimal('gross_weight', 15, 2)->nullable();
            $table->decimal('net_weight', 15, 2)->nullable();
            $table->text('remarks')->nullable();
            $table->string('status')->nullable()->default('draft')->index();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['customer_id', 'challan_date']);
            $table->index(['order_id', 'challan_date']);
            $table->index(['proforma_invoice_id', 'challan_date'], 'delivery_challans_pi_date_index');
            $table->index(['status', 'challan_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('delivery_challans');
    }
};
