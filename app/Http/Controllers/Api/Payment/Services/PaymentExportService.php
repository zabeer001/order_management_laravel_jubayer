<?php

namespace App\Http\Controllers\Api\Payment\Services;

use App\Http\Controllers\Api\Concerns\ExportsCurrencyColumns;
use App\Models\Invoice;
use App\Models\Order;
use App\Models\Payment;
use App\Support\XlsxDownload;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PaymentExportService
{
    use ExportsCurrencyColumns;

    private const HEADERS = [
        'Order No',
        'Order Received Date',
        'Delivery date',
        'Customer Name',
        'Item Code',
        'Item Details',
        'Item Type',
        'PO/W.O/Ref No',
        'Order Qty',
        'Order Currency',
        'Unit Price (BDT)',
        'Unit Price (USD)',
        'Amount (BDT)',
        'Amount (USD)',
        'PP Qty',
        'Yarn Qty',
        'Material Amount (BDT)',
        'Material Amount (USD)',
        'Delivery Challan No',
        'Challan Date',
        'Challan Qty',
        'PI No',
        'PI Date',
        'Invoice No',
        'Invoice Date',
        'Invoice Currency',
        'LC Number',
        'Document Submission Date',
        'Payment Date',
        'Payment Type',
        'Payment Reference No',
        'Payment Amount (BDT)',
        'Payment Amount (USD)',
    ];

    public function handle(Request $request): StreamedResponse
    {
        $validated = $request->validate([
            'date_from' => ['required', 'date'],
            'date_to' => ['required', 'date', 'after_or_equal:date_from'],
        ]);
        $fileName = "payments-{$validated['date_from']}-to-{$validated['date_to']}.xlsx";

        return XlsxDownload::fromHtml($fileName, function () use ($validated): void {
            echo "\xEF\xBB\xBF";
            echo '<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head>';
            echo '<meta charset="UTF-8"><style>';
            echo 'table{border-collapse:collapse}th,td{border:1px solid #999;padding:6px;white-space:nowrap}';
            echo 'th{background:#dc2626;color:#fff;font-weight:bold}';
            echo '</style></head><body><table><thead><tr>';

            foreach (self::HEADERS as $header) {
                echo '<th>'.$this->html($header).'</th>';
            }

            echo '</tr></thead><tbody>';

            Payment::query()
                ->with([
                    'proformaInvoice:id,order_id,customer_id,pi_number,pi_date,currency',
                    'proformaInvoice.customer:id,name',
                    'proformaInvoice.orders.customer:id,name',
                    'proformaInvoice.orders.items',
                    'proformaInvoice.orders.deliveryChallans.proformaInvoice:id,pi_number,pi_date',
                    'proformaInvoice.order.customer:id,name',
                    'proformaInvoice.order.items',
                    'proformaInvoice.order.deliveryChallans.proformaInvoice:id,pi_number,pi_date',
                    'invoice.customer:id,name',
                    'invoice.proformaInvoice:id,pi_number,pi_date',
                    'invoice.orders.customer:id,name',
                    'invoice.orders.items',
                    'invoice.orders.deliveryChallans.proformaInvoice:id,pi_number,pi_date',
                    'invoice.orders.proformaInvoice:id,order_id,pi_number,pi_date',
                    'invoice.orders.proformaInvoices:id,pi_number,pi_date',
                    'invoice.legacyOrders.customer:id,name',
                    'invoice.legacyOrders.items',
                    'invoice.legacyOrders.deliveryChallans.proformaInvoice:id,pi_number,pi_date',
                    'invoice.legacyOrders.proformaInvoice:id,order_id,pi_number,pi_date',
                    'invoice.legacyOrders.proformaInvoices:id,pi_number,pi_date',
                ])
                ->whereBetween('payment_date', [$validated['date_from'], $validated['date_to']])
                ->orderBy('id')
                ->chunkById(100, function ($payments): void {
                    foreach ($payments as $payment) {
                        $invoice = $payment->invoice;
                        $orders = $invoice
                            ? $invoice->orders->merge($invoice->legacyOrders)->unique('id')->values()
                            : collect();

                        if ($orders->isEmpty() && $payment->proformaInvoice) {
                            $pi = $payment->proformaInvoice;
                            $orders = $pi->orders->concat($pi->order ? [$pi->order] : [])->unique('id')->values();
                        }

                        if ($orders->isEmpty()) {
                            $this->writeRow($this->row($payment, $invoice));
                            continue;
                        }

                        foreach ($orders as $order) {
                            $items = $order->items->isEmpty() ? collect([null]) : $order->items;
                            $challans = $order->deliveryChallans->isEmpty() ? collect([null]) : $order->deliveryChallans;

                            foreach ($items as $item) {
                                foreach ($challans as $challan) {
                                    $this->writeRow($this->row($payment, $invoice, $order, $item, $challan));
                                }
                            }
                        }
                    }
                });

            echo '</tbody></table></body></html>';
        });
    }

    private function row(
        Payment $payment,
        ?Invoice $invoice = null,
        ?Order $order = null,
        mixed $item = null,
        mixed $challan = null
    ): array {
        $itemDetails = collect([$item?->item_name, $item?->description])
            ->filter(fn ($value) => filled($value))
            ->implode(' - ');
        $references = collect([$order?->po_number, $order?->work_order_number, $order?->reference_number])
            ->filter(fn ($value) => filled($value))
            ->implode(' / ');
        $proformaInvoice = $challan?->proformaInvoice
            ?? $payment->proformaInvoice
            ?? $invoice?->proformaInvoice
            ?? $order?->proformaInvoice
            ?? $order?->proformaInvoices?->first();
        $orderCurrency = $this->exportCurrency($item?->currency, $order?->currency);
        [$unitPriceBdt, $unitPriceUsd] = $this->splitCurrencyAmount($item?->unit_price, $orderCurrency);
        [$amountBdt, $amountUsd] = $this->splitCurrencyAmount($item?->line_total, $orderCurrency);
        [$materialAmountBdt, $materialAmountUsd] = $this->splitCurrencyAmount(
            $order?->material_amount,
            $this->exportCurrency($order?->currency)
        );
        $invoiceCurrency = $this->exportCurrency($invoice?->currency, $payment->proformaInvoice?->currency, $order?->currency);
        [$paymentAmountBdt, $paymentAmountUsd] = $this->splitCurrencyAmount($payment->paid_amount, $invoiceCurrency);

        return array_map($this->escapeSpreadsheetFormula(...), [
            $order?->order_number,
            $order?->order_date,
            $order?->delivery_date,
            $order?->customer?->name ?? $invoice?->customer?->name ?? $payment->proformaInvoice?->customer?->name,
            $item?->item_code,
            $itemDetails,
            $item?->item_type,
            $references,
            $item?->quantity ?? $order?->ordered_qty,
            $orderCurrency,
            $unitPriceBdt,
            $unitPriceUsd,
            $amountBdt,
            $amountUsd,
            $order?->pp_qty,
            $order?->yarn_qty,
            $materialAmountBdt,
            $materialAmountUsd,
            $challan?->challan_number,
            $challan?->challan_date,
            $challan?->delivery_qty,
            $proformaInvoice?->pi_number,
            $proformaInvoice?->pi_date,
            $invoice?->invoice_number,
            $invoice?->invoice_date,
            $invoiceCurrency,
            $invoice?->lc_no,
            $invoice?->lc_expiry_date,
            $payment->payment_date,
            $payment->payment_method,
            $payment->reference_number,
            $paymentAmountBdt,
            $paymentAmountUsd,
        ]);
    }

    private function writeRow(array $row): void
    {
        echo '<tr>';
        foreach ($row as $value) {
            echo '<td>'.$this->html($value).'</td>';
        }
        echo '</tr>';
    }

    private function escapeSpreadsheetFormula(mixed $value): mixed
    {
        if (is_string($value) && preg_match('/^[=+\-@]/', $value) === 1) {
            return "'".$value;
        }

        return $value;
    }

    private function html(mixed $value): string
    {
        return htmlspecialchars((string) ($value ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
}
