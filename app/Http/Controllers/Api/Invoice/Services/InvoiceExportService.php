<?php

namespace App\Http\Controllers\Api\Invoice\Services;

use App\Http\Controllers\Api\Concerns\ExportsCurrencyColumns;
use App\Models\CompanySetting;
use App\Models\Invoice;
use App\Models\Order;
use App\Models\ProformaInvoice;
use App\Support\XlsxDownload;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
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
        'LC Expiry Date',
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
                    'proformaInvoice:id,order_id,pi_number,pi_date',
                    'proformaInvoice.order.customer:id,name',
                    'proformaInvoice.order.items',
                    'proformaInvoice.orders.customer:id,name',
                    'proformaInvoice.orders.items',
                    'orders.customer:id,name',
                    'orders.items',
                    'orders.proformaInvoice:id,order_id,pi_number,pi_date',
                    'orders.proformaInvoices:id,pi_number,pi_date',
                    'legacyOrders.customer:id,name',
                    'legacyOrders.items',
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

                        if ($orders->isEmpty() && $invoice->proformaInvoice) {
                            $pi = $invoice->proformaInvoice;
                            $orders = collect([$pi->order])->merge($pi->orders)->filter()->unique('id')->values();
                        }

                        if ($orders->isEmpty() || $orders->contains(fn (Order $order): bool => $order->delivery_status !== 'delivered')) {
                            continue;
                        }

                        if (! $invoice->proformaInvoice && ! $orders->contains(
                            fn (Order $order): bool => $order->proformaInvoice !== null || $order->proformaInvoices->isNotEmpty()
                        )) {
                            continue;
                        }

                        $this->writeRow($this->row($invoice, $orders, $includeDueColumns, $usdToBdtRate));
                    }
                });

            $proformaQuery = ProformaInvoice::query()
                ->withSum('payments', 'paid_amount')
                ->with([
                    'customer:id,name',
                    'order.customer:id,name',
                    'order.items',
                    'orders.customer:id,name',
                    'orders.items',
                ])
                ->whereDoesntHave('invoices', fn ($invoiceQuery) => $invoiceQuery
                    ->whereBetween('invoice_date', [$validated['date_from'], $validated['date_to']]))
                ->whereBetween('pi_date', [$validated['date_from'], $validated['date_to']]);

            $piPaidTotalExpression = '(SELECT COALESCE(SUM(payments.paid_amount), 0) FROM payments WHERE payments.proforma_invoice_id = proforma_invoices.id)';

            if ($paymentFilter === 'paid') {
                $proformaQuery->whereRaw("{$piPaidTotalExpression} >= COALESCE(proforma_invoices.grand_total, 0)");
            } elseif ($paymentFilter === 'due') {
                $proformaQuery->whereRaw("{$piPaidTotalExpression} < COALESCE(proforma_invoices.grand_total, 0)");
            }

            $proformaQuery
                ->orderBy('id')
                ->chunkById(100, function ($proformaInvoices) use ($includeDueColumns, $usdToBdtRate): void {
                    foreach ($proformaInvoices as $proformaInvoice) {
                        $orders = collect([$proformaInvoice->order])
                            ->merge($proformaInvoice->orders)
                            ->filter()
                            ->unique('id')
                            ->values();

                        if ($orders->isEmpty() || $orders->contains(fn (Order $order): bool => $order->delivery_status !== 'delivered')) {
                            continue;
                        }

                        $this->writeRow($this->row(null, $orders, $includeDueColumns, $usdToBdtRate, $proformaInvoice));
                    }
                });

            echo '</tbody></table></body></html>';
        });
    }

    private function row(
        ?Invoice $invoice,
        Collection $orders,
        bool $includeDueColumns = true,
        float $usdToBdtRate = 120,
        ?ProformaInvoice $standaloneProformaInvoice = null,
    ): array
    {
        $itemRows = $orders->flatMap(fn (Order $order) => $order->items->map(fn ($item) => [
            'order' => $order,
            'item' => $item,
        ]));
        $proformaInvoices = collect([$standaloneProformaInvoice, $invoice?->proformaInvoice])
            ->merge($orders->flatMap(fn (Order $order) => collect([$order->proformaInvoice])->merge($order->proformaInvoices)))
            ->filter()
            ->unique('id')
            ->values();
        $unitPricesBdt = collect();
        $unitPricesUsd = collect();
        $amountBdt = 0;
        $amountUsd = 0;

        foreach ($itemRows as $itemRow) {
            $itemCurrency = $this->exportCurrency($itemRow['item']->currency, $itemRow['order']->currency);
            [$itemUnitPriceBdt, $itemUnitPriceUsd] = $this->splitCurrencyAmount($itemRow['item']->unit_price, $itemCurrency);
            [$itemAmountBdt, $itemAmountUsd] = $this->splitCurrencyAmount($itemRow['item']->line_total, $itemCurrency);
            $unitPricesBdt->push($itemUnitPriceBdt);
            $unitPricesUsd->push($itemUnitPriceUsd);
            $amountBdt += (float) ($itemAmountBdt ?? 0);
            $amountUsd += (float) ($itemAmountUsd ?? 0);
        }

        $materialAmountBdt = 0;
        $materialAmountUsd = 0;
        foreach ($orders as $order) {
            [$orderMaterialBdt, $orderMaterialUsd] = $this->splitCurrencyAmount(
                $order->material_amount,
                $this->exportCurrency($order->currency)
            );
            $materialAmountBdt += (float) ($orderMaterialBdt ?? 0);
            $materialAmountUsd += (float) ($orderMaterialUsd ?? 0);
        }

        $document = $invoice ?? $standaloneProformaInvoice;
        $invoiceCurrency = $this->exportCurrency($document?->currency, $orders->first()?->currency);
        $invoiceTotal = (float) ($invoice?->total_amount ?? $standaloneProformaInvoice?->grand_total ?? 0);
        $paidAmount = (float) ($document?->payments_sum_paid_amount ?? 0);
        $dueAmount = max(0, $invoiceTotal - $paidAmount);
        [$invoiceTotalBdt, $invoiceTotalUsd] = $document
            ? $this->invoiceCurrencyAmounts($invoiceTotal, $invoiceCurrency, $usdToBdtRate)
            : [null, null];
        [$paidAmountBdt, $paidAmountUsd] = $document
            ? $this->invoiceCurrencyAmounts($paidAmount, $invoiceCurrency, $usdToBdtRate)
            : [null, null];
        [$dueAmountBdt, $dueAmountUsd] = $document
            ? $this->invoiceCurrencyAmounts($dueAmount, $invoiceCurrency, $usdToBdtRate)
            : [null, null];

        $row = [
            $this->joinedValues($orders->pluck('order_number')),
            $this->joinedValues($orders->pluck('order_date')),
            $this->joinedValues($orders->pluck('delivery_date')),
            $this->joinedValues($orders->pluck('customer.name')
                ->push($standaloneProformaInvoice?->customer?->name)
                ->push($invoice?->customer?->name)),
            $this->joinedValues($itemRows->pluck('item.item_code')),
            $this->joinedValues($itemRows->map(fn (array $itemRow) => collect([
                $itemRow['item']->item_name,
                $itemRow['item']->description,
            ])->filter(fn ($value) => filled($value))->implode(' - '))),
            $this->joinedValues($itemRows->pluck('item.item_type')),
            $this->joinedValues($orders->map(fn (Order $order) => collect([
                $order->po_number,
                $order->work_order_number,
                $order->reference_number,
            ])->filter(fn ($value) => filled($value))->implode(' / '))),
            $itemRows->isNotEmpty()
                ? $itemRows->sum(fn (array $itemRow) => (float) ($itemRow['item']->quantity ?? 0))
                : $orders->sum(fn (Order $order) => (float) ($order->ordered_qty ?? 0)),
            $this->joinedValues($itemRows->map(fn (array $itemRow) => $this->exportCurrency(
                $itemRow['item']->currency,
                $itemRow['order']->currency
            ))),
            $this->joinedValues($unitPricesBdt),
            $this->joinedValues($unitPricesUsd),
            $amountBdt ?: null,
            $amountUsd ?: null,
            $orders->sum(fn (Order $order) => (float) ($order->pp_qty ?? 0)),
            $orders->sum(fn (Order $order) => (float) ($order->yarn_qty ?? 0)),
            $materialAmountBdt ?: null,
            $materialAmountUsd ?: null,
            $this->joinedValues($proformaInvoices->pluck('pi_number')),
            $this->joinedValues($proformaInvoices->pluck('pi_date')),
            $invoice?->invoice_number,
            $invoice?->invoice_date,
            $invoiceCurrency,
            $invoiceTotalBdt,
            $invoiceTotalUsd,
            $paidAmountBdt,
            $paidAmountUsd,
        ];

        if ($includeDueColumns) {
            array_push($row, $dueAmountBdt, $dueAmountUsd);
        }

        array_push($row, $invoice?->lc_no, $invoice?->lc_expiry_date);

        return array_map($this->escapeSpreadsheetFormula(...), $row);
    }

    private function joinedValues(Collection $values): mixed
    {
        $values = $values
            ->filter(fn ($value) => filled($value))
            ->unique()
            ->values();

        return $values->count() === 1 ? $values->first() : $values->implode(' | ');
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
