<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('proforma_invoices')
            ->select([
                'id',
                'order_id',
                'bank_document_charge',
                'freight_courier_charge',
                'status',
            ])
            ->orderBy('id')
            ->chunkById(500, function ($proformaInvoices): void {
                foreach ($proformaInvoices as $proformaInvoice) {
                    $orderIds = DB::table('proforma_invoice_order')
                        ->where('proforma_invoice_id', $proformaInvoice->id)
                        ->pluck('order_id')
                        ->push($proformaInvoice->order_id)
                        ->filter()
                        ->map(fn ($orderId) => (int) $orderId)
                        ->unique()
                        ->values();
                    $orders = DB::table('orders')
                        ->whereIn('id', $orderIds)
                        ->select(['id', 'total_amount'])
                        ->get();
                    $itemTotals = DB::table('order_items')
                        ->whereIn('order_id', $orderIds)
                        ->selectRaw('order_id, SUM(line_total) as line_total')
                        ->groupBy('order_id')
                        ->pluck('line_total', 'order_id');
                    $subtotal = round((float) $orders->sum(fn ($order): float => $order->total_amount !== null
                        ? (float) $order->total_amount
                        : (float) ($itemTotals[$order->id] ?? 0)), 2);
                    $grandTotal = round(
                        $subtotal
                        + (float) ($proformaInvoice->bank_document_charge ?? 0)
                        + (float) ($proformaInvoice->freight_courier_charge ?? 0),
                        2,
                    );
                    $paidTotal = round((float) DB::table('payments')
                        ->where('proforma_invoice_id', $proformaInvoice->id)
                        ->sum('paid_amount'), 2);
                    $status = $proformaInvoice->status;

                    if ($grandTotal > 0 && $paidTotal >= $grandTotal) {
                        $status = 'paid';
                    } elseif ($status === 'paid') {
                        $status = 'approved';
                    }

                    DB::table('proforma_invoices')
                        ->where('id', $proformaInvoice->id)
                        ->update([
                            'subtotal' => $subtotal,
                            'grand_total' => $grandTotal,
                            'paid_total' => $paidTotal,
                            'due_total' => max($grandTotal - $paidTotal, 0),
                            'status' => $status,
                        ]);
                }
            });

        DB::table('orders')
            ->select('id')
            ->orderBy('id')
            ->chunkById(500, function ($orders): void {
                foreach ($orders as $order) {
                    $proformaInvoice = DB::table('proforma_invoices')
                        ->where('order_id', $order->id)
                        ->first();

                    if (! $proformaInvoice) {
                        $proformaInvoice = DB::table('proforma_invoices')
                            ->join('proforma_invoice_order', 'proforma_invoices.id', '=', 'proforma_invoice_order.proforma_invoice_id')
                            ->where('proforma_invoice_order.order_id', $order->id)
                            ->orderByDesc('proforma_invoices.id')
                            ->select('proforma_invoices.*')
                            ->first();
                    }

                    if ($proformaInvoice) {
                        DB::table('orders')
                            ->where('id', $order->id)
                            ->update(['due_amount' => (float) ($proformaInvoice->due_total ?? 0)]);
                    }
                }
            });
    }

    public function down(): void
    {
        // Previous incorrect PI totals cannot be reconstructed safely.
    }
};
