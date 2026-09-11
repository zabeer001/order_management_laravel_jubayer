<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('proforma_invoices', function (Blueprint $table) {
            $table->date('pi_expire_date')->nullable()->after('pi_date');
            $table->string('brand')->nullable()->after('payment_type');
            $table->string('coordinator')->nullable()->after('brand');
            $table->string('shipment_method')->nullable()->after('coordinator');
            $table->string('shipping_terms')->nullable()->after('shipment_method');
            $table->string('country_of_origin')->nullable()->after('shipping_terms');
            $table->decimal('total_weight', 15, 2)->nullable()->default(0)->after('grand_total');
        });
    }

    public function down(): void
    {
        Schema::table('proforma_invoices', function (Blueprint $table) {
            $table->dropColumn([
                'pi_expire_date',
                'brand',
                'coordinator',
                'shipment_method',
                'shipping_terms',
                'country_of_origin',
                'total_weight',
            ]);
        });
    }
};
