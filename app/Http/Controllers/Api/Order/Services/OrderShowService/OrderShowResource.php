<?php

namespace App\Http\Controllers\Api\Order\Services\OrderShowService;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderShowResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $invoices = $this->invoices;

        if ($this->invoice && ! $invoices->contains('id', $this->invoice->id)) {
            $invoices = $invoices->push($this->invoice);
        }

        $invoices = $invoices
            ->sortByDesc(fn ($invoice) => $invoice->invoice_date ?? $invoice->created_at ?? $invoice->id)
            ->values();

        $orderedQty = $this->ordered_qty === null
            ? (float) $this->items->sum('quantity')
            : (float) $this->ordered_qty;
        $deliveredQty = (float) $this->deliveryChallans
            ->where('status', 'delivered')
            ->sum('delivery_qty');
        $invoiceTotal = (float) $invoices->sum('total_amount');
        $computedPaidTotal = (float) $invoices->sum(fn ($invoice) => $invoice->payments->sum('paid_amount'));
        $proformaInvoice = $this->proformaInvoice;
        $billTotal = $proformaInvoice ? (float) ($proformaInvoice->grand_total ?? 0) : $invoiceTotal;
        $paidTotal = $proformaInvoice ? (float) ($proformaInvoice->paid_total ?? 0) : $computedPaidTotal;
        $dueTotal = $proformaInvoice ? (float) ($proformaInvoice->due_total ?? max($billTotal - $paidTotal, 0)) : max($billTotal - $paidTotal, 0);
        $invoices->each(function ($invoice): void {
            $invoicePaidTotal = (float) $invoice->payments->sum('paid_amount');
            $invoiceTotal = (float) ($invoice->total_amount ?? 0);

            $invoice->setAttribute('paid_total', $invoicePaidTotal);
            $invoice->setAttribute('due_total', max($invoiceTotal - $invoicePaidTotal, 0));
            $invoice->setAttribute('is_paid', $invoiceTotal > 0 && $invoicePaidTotal >= $invoiceTotal);
        });

        return [
            'order' => $this->resource,
            'sections' => [
                'order_details' => $this->resource,
                'order_items' => $this->items,
                'orderitemsPagination' => 4,
                'proforma_invoice' => $proformaInvoice,
                'delivery_challans' => $this->deliveryChallans,
                'raw_material_purchases' => $this->rawMaterialPurchases,
                'invoice' => $invoices->first(),
                'invoices' => $invoices,
                'payments' => $invoices->flatMap(fn ($invoice) => $invoice->payments)->values(),
            ],
            'delivery_progress' => [
                'ordered_qty' => $orderedQty,
                'delivered_qty' => $deliveredQty,
                'remaining_qty' => max($orderedQty - $deliveredQty, 0),
            ],
            'variant_delivery_inventory' => $this->variant_delivery_inventory ?? [
                'variants' => [],
                'legacy_unallocated' => [],
            ],
            'payment_summary' => [
                'invoice_total' => $billTotal,
                'paid_total' => $paidTotal,
                'due_total' => $dueTotal,
            ],
        ];
    }
}
