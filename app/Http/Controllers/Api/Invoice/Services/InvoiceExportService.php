<?php

namespace App\Http\Controllers\Api\Invoice\Services;

use App\Http\Controllers\Api\Concerns\ExportsCurrencyColumns;
use App\Models\CompanySetting;
use App\Models\Invoice;
use App\Models\Order;
use App\Support\XlsxDownload;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class InvoiceExportService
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
        'Invoice Total (BDT Conversion)',
        'Invoice Total (USD)',
        'Paid Amount (BDT Conversion)',
        'Paid Amount (USD)',
        'Due Amount (BDT Conversion)',
        'Due Amount (USD)',
        'LC Number',
        'LC Submission Date',
    ];

    public function handle(Request $request): StreamedResponse
    {
        $validated = $request->validate([
            'date_from' => ['required', 'date'],
            'date_to' => ['required', 'date', 'after_or_equal:date_from'],
            'payment_filter' => ['nullable', 'string', Rule::in(['all', 'due', 'paid'])],
        ]);
        $paymentFilter = $validated['payment_filter'] ?? 'all';
        $includeDueColumns = $paymentFilter !== 'paid';
        $headers = $includeDueColumns
            ? self::HEADERS
            : array_values(array_filter(
                self::HEADERS,
                fn (string $header): bool => ! in_array($header, ['Due Amount (BDT Conversion)', 'Due Amount (USD)'], true)
            ));
        $usdToBdtRate = (float) (CompanySetting::query()->value('usd_to_bdt_rate') ?: 120);
        $usdToBdtRate = $usdToBdtRate > 0 ? $usdToBdtRate : 120;
        $fileName = "invoices-{$paymentFilter}-{$validated['date_from']}-to-{$validated['date_to']}.xlsx";

        return XlsxDownload::fromHtml($fileName, function () use ($headers, $includeDueColumns, $paymentFilter, $usdToBdtRate, $validated): void {
            echo "\xEF\xBB\xBF";
            echo '<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head>';
            echo '<meta charset="UTF-8"><style>';
            echo 'table{border-collapse:collapse}th,td{border:1px solid #999;padding:6px;white-space:nowrap}';
            echo 'th{background:#dc2626;color:#fff;font-weight:bold}';
            echo '</style></head><body><table><thead><tr>';

            foreach ($headers as $header) {
                echo '<th>'.$this->html($header).'</th>';
            }

            echo '</tr></thead><tbody>';

            $query = Invoice::query()
                ->withSum('payments', 'paid_amount')
                ->with([
                    'customer:id,name',
                    'proformaInvoice:id,pi_number,pi_date',
                    'orders.customer:id,name',
                    'orders.items',
                    'orders.deliveryChallans.proformaInvoice:id,pi_number,pi_date',
                    'orders.proformaInvoice:id,order_id,pi_number,pi_date',
                    'orders.proformaInvoices:id,pi_number,pi_date',
                    'legacyOrders.customer:id,name',
                    'legacyOrders.items',
                    'legacyOrders.deliveryChallans.proformaInvoice:id,pi_number,pi_date',
                    'legacyOrders.proformaInvoice:id,order_id,pi_number,pi_date',
                    'legacyOrders.proformaInvoices:id,pi_number,pi_date',
                ])
                ->whereBetween('invoice_date', [$validated['date_from'], $validated['date_to']]);

            $paidTotalExpression = '(SELECT COALESCE(SUM(payments.paid_amount), 0) FROM payments WHERE payments.invoice_id = invoices.id)';

            if ($paymentFilter === 'paid') {
                $query->whereRaw("{$paidTotalExpression} >= COALESCE(invoices.total_amount, 0)");
            } elseif ($paymentFilter === 'due') {
                $query->whereRaw("{$paidTotalExpression} < COALESCE(invoices.total_amount, 0)");
            }

            $query
                ->orderBy('id')
                ->chunkById(100, function ($invoices) use ($includeDueColumns, $usdToBdtRate): void {
                    foreach ($invoices as $invoice) {
                        $orders = $invoice->orders
                            ->merge($invoice->legacyOrders)
                            ->unique('id')
                            ->values();

                        if ($orders->isEmpty()) {
                            $this->writeRow($this->row($invoice, includeDueColumns: $includeDueColumns, usdToBdtRate: $usdToBdtRate));
                            continue;
                        }

                        foreach ($orders as $order) {
                            $items = $order->items->isEmpty() ? collect([null]) : $order->items;
                            $challans = $order->deliveryChallans->isEmpty() ? collect([null]) : $order->deliveryChallans;

                            foreach ($items as $item) {
                                foreach ($challans as $challan) {
                                    $this->writeRow($this->row($invoice, $order, $item, $challan, $includeDueColumns, $usdToBdtRate));
                                }
                            }
                        }
                    }
                });

            echo '</tbody></table></body></html>';
        });
    }

    private function row(
        Invoice $invoice,
        ?Order $order = null,
        mixed $item = null,
        mixed $challan = null,
        bool $includeDueColumns = true,
        float $usdToBdtRate = 120,
    ): array
    {
        $itemDetails = collect([$item?->item_name, $item?->description])
            ->filter(fn ($value) => filled($value))
            ->implode(' - ');
        $references = collect([$order?->po_number, $order?->work_order_number, $order?->reference_number])
            ->filter(fn ($value) => filled($value))
            ->implode(' / ');
        $proformaInvoice = $challan?->proformaInvoice
            ?? $invoice->proformaInvoice
            ?? $order?->proformaInvoice
            ?? $order?->proformaInvoices?->first();
        $orderCurrency = $this->exportCurrency($item?->currency, $order?->currency);
        [$unitPriceBdt, $unitPriceUsd] = $this->splitCurrencyAmount($item?->unit_price, $orderCurrency);
        [$amountBdt, $amountUsd] = $this->splitCurrencyAmount($item?->line_total, $orderCurrency);
        [$materialAmountBdt, $materialAmountUsd] = $this->splitCurrencyAmount(
            $order?->material_amount,
            $this->exportCurrency($order?->currency)
        );
        $invoiceCurrency = $this->exportCurrency($invoice->currency, $order?->currency);
        $invoiceTotal = (float) ($invoice->total_amount ?? 0);
        $paidAmount = (float) ($invoice->payments_sum_paid_amount ?? 0);
        $dueAmount = max(0, $invoiceTotal - $paidAmount);
        [$invoiceTotalBdt, $invoiceTotalUsd] = $this->invoiceCurrencyAmounts($invoiceTotal, $invoiceCurrency, $usdToBdtRate);
        [$paidAmountBdt, $paidAmountUsd] = $this->invoiceCurrencyAmounts($paidAmount, $invoiceCurrency, $usdToBdtRate);
        [$dueAmountBdt, $dueAmountUsd] = $this->invoiceCurrencyAmounts($dueAmount, $invoiceCurrency, $usdToBdtRate);

        $row = [
            $order?->order_number,
            $order?->order_date,
            $order?->delivery_date,
            $order?->customer?->name ?? $invoice->customer?->name,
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
            $invoice->invoice_number,
            $invoice->invoice_date,
            $invoiceCurrency,
            $invoiceTotalBdt,
            $invoiceTotalUsd,
            $paidAmountBdt,
            $paidAmountUsd,
        ];

        if ($includeDueColumns) {
            array_push($row, $dueAmountBdt, $dueAmountUsd);
        }

        array_push($row, $invoice->lc_no, $invoice->lc_submission_date);

        return array_map($this->escapeSpreadsheetFormula(...), $row);
    }

    /**
     * @return array{0: float|int|null, 1: float|int|null}
     */
    private function invoiceCurrencyAmounts(mixed $amount, string $currency, float $usdToBdtRate): array
    {
        if ($amount === null || $amount === '') {
            return [null, null];
        }

        if ($this->exportCurrency($currency) === 'USD') {
            return [round((float) $amount * $usdToBdtRate, 2), $amount];
        }

        return [$amount, null];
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
