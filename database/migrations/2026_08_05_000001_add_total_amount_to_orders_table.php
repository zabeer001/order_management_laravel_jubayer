<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->decimal('total_amount', 25, 10)->default(0)->after('material_amount');
        });

        $usdToBdtRate = (float) (DB::table('company_settings')->value('usd_to_bdt_rate') ?: 120);

        DB::table('orders')
            ->select(['id', 'currency'])
            ->orderBy('id')
            ->chunkById(100, function ($orders) use ($usdToBdtRate): void {
                foreach ($orders as $order) {
                    $orderCurrency = strtoupper((string) $order->currency) === 'USD' ? 'USD' : 'BDT';
                    $total = DB::table('order_items')
                        ->where('order_id', $order->id)
                        ->get(['currency', 'line_total'])
                        ->sum(function ($item) use ($orderCurrency, $usdToBdtRate): float {
                            $itemCurrency = strtoupper((string) ($item->currency ?: $orderCurrency)) === 'USD' ? 'USD' : 'BDT';
                            $amount = (float) ($item->line_total ?? 0);

                            if ($itemCurrency === $orderCurrency) {
                                return $amount;
                            }

                            return $itemCurrency === 'USD'
                                ? $amount * $usdToBdtRate
                                : $amount / $usdToBdtRate;
                        });

                    DB::table('orders')
                        ->where('id', $order->id)
                        ->update(['total_amount' => $total]);
                }
            });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropColumn('total_amount');
        });
    }
};
