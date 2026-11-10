<?php

namespace App\Http\Controllers\Api\Order\Services;

use App\Http\Controllers\Api\Concerns\ExportsCurrencyColumns;
use App\Models\CompanySetting;
use App\Models\Order;
use App\Support\XlsxDownload;
use Symfony\Component\HttpFoundation\StreamedResponse;

class OpenOrderExportService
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
        'Present Quantity',
        'Currency',
        'Unit Price (BDT)',
        'Unit Price (USD)',
        'Amount (BDT)',
        'Present Amount (BDT)',
        'Amount (USD)',
        'Present Amount (USD)',
        'Total (BDT)',
        'Present Total (BDT)',
        'PP Qty',
        'Yarn Qty',
        'Material Amount (BDT)',
        'Material Amount (USD)',
    ];

    public function handle(): StreamedResponse
    {
        $fileName = 'open-orders-'.now()->format('Y-m-d').'.xlsx';
        $usdToBdtRate = (float) (CompanySetting::query()->value('usd_to_bdt_rate') ?: 120);
        $usdToBdtRate = $usdToBdtRate > 0 ? $usdToBdtRate : 120;

        return XlsxDownload::fromHtml($fileName, function () use ($usdToBdtRate): void {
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
                ->with(['customer:id,name', 'items'])
                ->with(['deliveryChallans' => fn ($query) => $query
                    ->where('status', 'delivered')
                    ->with('variantLines.variant')])
                ->where(function ($query): void {
                    $query->whereNull('status')
                        ->orWhere('status', '!=', 'cancelled');
                })
                ->where(function ($query): void {
                    $query->whereNull('delivery_status')
                        ->orWhere('delivery_status', '!=', 'delivered');
                })
                ->orderBy('id')
                ->chunkById(200, function ($orders) use ($usdToBdtRate): void {
                    foreach ($orders as $order) {
                        $items = $order->items->isEmpty() ? collect([null]) : $order->items;

                        foreach ($items as $item) {
                            echo '<tr>';
                            foreach ($this->row($order, $item, $usdToBdtRate) as $value) {
                                echo '<td>'.$this->html($value).'</td>';
                            }
                            echo '</tr>';
                        }
                    }
                });

            echo '</tbody></table></body></html>';
        });
    }

    private function row(Order $order, mixed $item = null, float $usdToBdtRate = 120): array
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
        [$materialAmountBdt, $materialAmountUsd] = $this->splitCurrencyAmount($order->material_amount, $this->exportCurrency($order->currency));
        $quantity = (float) ($item?->quantity ?? $order->ordered_qty);
        $presentQuantity = $this->presentQuantity($order, $item);
        $presentAmount = $quantity > 0
            ? round((float) ($item?->line_total ?? $order->total_amount) * $presentQuantity / $quantity, 2)
            : 0;
        [$presentAmountBdt, $presentAmountUsd] = $this->splitCurrencyAmount($presentAmount, $currency);
        $presentTotalBdt = $presentAmountUsd !== null
            ? round($presentAmountUsd * $usdToBdtRate, 2)
            : $presentAmountBdt;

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
            $presentQuantity,
            $currency,
            $unitPriceBdt,
            $unitPriceUsd,
            $amountBdt,
            $presentAmountBdt,
            $amountUsd,
            $presentAmountUsd,
            $totalBdt,
            $presentTotalBdt,
            $order->pp_qty,
            $order->yarn_qty,
            $materialAmountBdt,
            $materialAmountUsd,
        ]);
    }

    private function presentQuantity(Order $order, mixed $item): float
    {
        $deliveredQuantity = (float) $order->deliveryChallans->sum('delivery_qty');

        if ($item === null) {
            return max((float) $order->ordered_qty - $deliveredQuantity, 0);
        }

        $allocatedByItem = $order->deliveryChallans
            ->flatMap(fn ($challan) => $challan->variantLines)
            ->filter(fn ($line) => $line->variant !== null)
            ->groupBy(fn ($line) => $line->variant->order_item_id)
            ->map(fn ($lines) => (float) $lines->sum('quantity'));
        $remainingByItem = $order->items->mapWithKeys(fn ($orderItem) => [
            $orderItem->id => max((float) $orderItem->quantity - ($allocatedByItem->get($orderItem->id) ?? 0), 0),
        ]);
        $remainingTotal = (float) $remainingByItem->sum();
        $unallocatedQuantity = max($deliveredQuantity - $allocatedByItem->sum(), 0);
        $remaining = (float) $remainingByItem->get($item->id, 0);

        return $remainingTotal > 0
            ? round($remaining * max(1 - $unallocatedQuantity / $remainingTotal, 0), 10)
            : 0;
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
