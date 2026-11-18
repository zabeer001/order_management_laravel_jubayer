<?php

namespace App\Http\Controllers\Api\DeliveryChallan\Services;

use App\Http\Controllers\Api\Concerns\ExportsCurrencyColumns;
use App\Models\CompanySetting;
use App\Models\Order;
use App\Support\XlsxDownload;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DeliveryChallanExportService
{
    use ExportsCurrencyColumns;

    private const HEADERS = [
        'Order Number',
        'Order Received Date',
        'Delivery date',
        'Customer Name',
        'Item Code',
        'Item Details',
        'Item Type',
        'PO/W.O/Ref No',
        'Order Qty',
        'Currency',
        'Unit Price (BDT)',
        'Unit Price (USD)',
        'Amount (BDT)',
        'Amount (USD)',
        'Total (BDT)',
        'Challan Amount (BDT)',
        'Challan Amount (USD)',
        'Challan Amount (Total BDT)',
        'PP Qty',
        'Yarn Qty',
        'Material Amount (BDT)',
        'Material Amount (USD)',
        'Delivery Challan No',
        'Challan Date',
        'Challan Qty',
        'PI No',
        'PI Date (Issue Date)',
    ];

    public function handle(Request $request): StreamedResponse
    {
        $validated = $request->validate([
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'challan_date_from' => ['nullable', 'date'],
            'challan_date_to' => ['nullable', 'date', 'after_or_equal:challan_date_from'],
        ]);
        $fileName = 'order-challans-'.now()->format('Y-m-d').'.xlsx';
        $usdToBdtRate = (float) (CompanySetting::query()->value('usd_to_bdt_rate') ?: 120);
        $usdToBdtRate = $usdToBdtRate > 0 ? $usdToBdtRate : 120;

        return XlsxDownload::fromHtml($fileName, function () use ($validated, $usdToBdtRate): void {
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

            Order::query()
                ->with([
                    'customer:id,name',
                    'items',
                    'deliveryChallans' => function ($query) use ($validated): void {
                        $query
                            ->with('proformaInvoice:id,pi_number,pi_date')
                            ->when(
                                $validated['challan_date_from'] ?? null,
                                fn ($query, $date) => $query->whereDate('challan_date', '>=', $date)
                            )
                            ->when(
                                $validated['challan_date_to'] ?? null,
                                fn ($query, $date) => $query->whereDate('challan_date', '<=', $date)
                            )
                            ->orderBy('challan_date')
                            ->orderBy('id');
                    },
                    'proformaInvoice:id,order_id,pi_number,pi_date',
                    'proformaInvoices:id,pi_number,pi_date',
                ])
                ->when(
                    $validated['customer_id'] ?? null,
                    fn ($query, $customerId) => $query->where('customer_id', $customerId)
                )
                ->whereHas('deliveryChallans', function ($query) use ($validated): void {
                    $query
                        ->when(
                            $validated['challan_date_from'] ?? null,
                            fn ($query, $date) => $query->whereDate('challan_date', '>=', $date)
                        )
                        ->when(
                            $validated['challan_date_to'] ?? null,
                            fn ($query, $date) => $query->whereDate('challan_date', '<=', $date)
                        );
                })
                ->orderBy('id')
                ->chunkById(200, function ($orders) use ($usdToBdtRate): void {
                    foreach ($orders as $order) {
                        $items = $order->items->isEmpty() ? collect([null]) : $order->items;
                        $documents = $this->documents($order);

                        foreach ($items as $item) {
                            foreach ($documents as $document) {
                                $row = $this->row(
                                    $order,
                                    $item,
                                    $document['challan'],
                                    $document['proforma_invoice'],
                                    $usdToBdtRate
                                );

                                echo '<tr>';
                                foreach ($row as $value) {
                                    echo '<td>'.$this->html($value).'</td>';
                                }
                                echo '</tr>';
                            }
                        }
                    }
                });

            echo '</tbody></table></body></html>';
        });
    }

    private function documents(Order $order): \Illuminate\Support\Collection
    {
        if ($order->deliveryChallans->isNotEmpty()) {
            return $order->deliveryChallans->map(fn ($challan) => [
                'challan' => $challan,
                'proforma_invoice' => $challan->proformaInvoice,
            ]);
        }

        $proformaInvoices = collect([$order->proformaInvoice])
            ->merge($order->proformaInvoices)
            ->filter()
            ->unique('id')
            ->values();

        if ($proformaInvoices->isNotEmpty()) {
            return $proformaInvoices->map(fn ($proformaInvoice) => [
                'challan' => null,
                'proforma_invoice' => $proformaInvoice,
            ]);
        }

        return collect([['challan' => null, 'proforma_invoice' => null]]);
    }

    private function row(
        Order $order,
        mixed $item = null,
        mixed $challan = null,
        mixed $proformaInvoice = null,
        float $usdToBdtRate = 120
    ): array
    {
        $itemDetails = collect([$item?->item_name, $item?->description])
            ->filter(fn ($value) => filled($value))
            ->implode(' - ');
        $references = collect([$order->po_number, $order->work_order_number, $order->reference_number])
            ->filter(fn ($value) => filled($value))
            ->implode(' / ');
        $currency = $this->exportCurrency($item?->currency, $order->currency);
        [$unitPriceBdt, $unitPriceUsd] = $this->splitCurrencyAmount($item?->unit_price, $currency);
        [$amountBdt, $amountUsd] = $this->splitCurrencyAmount($item?->line_total, $currency);
        $totalBdt = $amountUsd !== null
            ? round((float) $amountUsd * $usdToBdtRate, 2)
            : $amountBdt;
        $challanAmount = $challan !== null
            && $challan->delivery_qty !== null
            && $item?->unit_price !== null
            && $item?->unit_price !== ''
            ? (float) $challan->delivery_qty * (float) $item->unit_price
            : null;
        [$challanAmountBdt, $challanAmountUsd] = $this->splitCurrencyAmount($challanAmount, $currency);
        $challanAmountTotalBdt = $challanAmountUsd !== null
            ? round((float) $challanAmountUsd * $usdToBdtRate, 2)
            : $challanAmountBdt;
        [$materialAmountBdt, $materialAmountUsd] = $this->splitCurrencyAmount($order->material_amount, $this->exportCurrency($order->currency));

        return array_map($this->escapeSpreadsheetFormula(...), [
            $order->order_number,
            $order->order_date,
            $order->delivery_date,
            $order->customer?->name,
            $item?->item_code,
            $itemDetails,
            $item?->item_type,
            $references,
            $item?->quantity ?? $order->ordered_qty,
            $currency,
            $unitPriceBdt,
            $unitPriceUsd,
            $amountBdt,
            $amountUsd,
            $totalBdt,
            $challanAmountBdt,
            $challanAmountUsd,
            $challanAmountTotalBdt,
            $order->pp_qty,
            $order->yarn_qty,
            $materialAmountBdt,
            $materialAmountUsd,
            $challan?->challan_number,
            $challan?->challan_date,
            $challan?->delivery_qty,
            $proformaInvoice?->pi_number,
            $proformaInvoice?->pi_date,
        ]);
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
