<?php

namespace App\Http\Controllers\Api\Payment\Services;

use App\Models\Invoice;
use App\Models\Order;
use App\Models\Payment;
use App\Models\ProformaInvoice;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

class PaymentBalanceService
{
    public function assertPayable(int $invoiceId, float $paidAmount, ?int $paymentId = null): Invoice
    {
        $invoice = Invoice::query()->findOrFail($invoiceId);
        $existingPaid = (float) $invoice->payments()
            ->when($paymentId, fn ($query) => $query->whereKeyNot($paymentId))
            ->sum('paid_amount');
        $invoiceTotal = (float) ($invoice->total_amount ?? 0);
        $remainingDue = max($invoiceTotal - $existingPaid, 0);

        if ($remainingDue <= 0) {
            throw ValidationException::withMessages([
                'invoice_id' => ['This invoice is already fully paid.'],
            ]);
        }

        if ($paidAmount > $remainingDue) {
            throw ValidationException::withMessages([
                'paid_amount' => ["Payment cannot be greater than the remaining invoice due of {$remainingDue}."],
            ]);
        }

        return $invoice;
    }

    public function assertProformaPayable(int $proformaInvoiceId, float $paidAmount, ?int $paymentId = null): ProformaInvoice
    {
        $proformaInvoice = ProformaInvoice::query()->findOrFail($proformaInvoiceId);
        $existingPaid = (float) Payment::query()
            ->where('proforma_invoice_id', $proformaInvoice->id)
            ->when($paymentId, fn ($query) => $query->whereKeyNot($paymentId))
            ->sum('paid_amount');
        $remainingDue = max((float) ($proformaInvoice->grand_total ?? 0) - $existingPaid, 0);

        if ($remainingDue <= 0) {
            throw ValidationException::withMessages([
                'proforma_invoice_id' => ['This proforma invoice is already fully paid.'],
            ]);
        }

        if ($paidAmount > $remainingDue) {
            throw ValidationException::withMessages([
                'paid_amount' => ["Payment cannot be greater than the remaining PI due of {$remainingDue}."],
            ]);
        }

        return $proformaInvoice;
    }

    public function syncInvoiceAndRelatedProforma(Invoice $invoice): void
    {
        $invoice->refresh();
        $paidTotal = (float) $invoice->payments()->sum('paid_amount');
        $invoiceTotal = (float) ($invoice->total_amount ?? 0);

        $invoice->forceFill([
            'payment_status' => $this->paymentStatus($invoiceTotal, $paidTotal),
        ])->save();

        $this->relatedOrders($invoice)->each(function (Order $order): void {
            $this->syncOrderProformaTotals($order);
        });

        if ($invoice->proforma_invoice_id) {
            $this->syncProformaInvoiceTotals($invoice->proformaInvoice()->firstOrFail());
        }
    }

    public function syncProformaInvoiceTotals(ProformaInvoice $proformaInvoice): void
    {
        $paidTotal = (float) Payment::query()
            ->where('proforma_invoice_id', $proformaInvoice->id)
            ->sum('paid_amount');
        $billTotal = (float) ($proformaInvoice->grand_total ?? 0);
        $dueTotal = max($billTotal - $paidTotal, 0);
        $status = $proformaInvoice->status;

        if ($billTotal > 0 && $paidTotal >= $billTotal) {
            $status = 'paid';
        } elseif ($status === 'paid') {
            $status = 'approved';
        }

        $proformaInvoice->forceFill([
            'paid_total' => $paidTotal,
            'due_total' => $dueTotal,
            'status' => $status,
        ])->save();
    }

    public function syncProformaInvoiceAndOrders(ProformaInvoice $proformaInvoice): void
    {
        $this->syncProformaInvoiceTotals($proformaInvoice);

        $proformaInvoice->orders()->get()
            ->push($proformaInvoice->order()->first())
            ->filter()
            ->unique('id')
            ->each(fn (Order $order) => $this->syncOrderProformaTotals($order));
    }

    public function syncOrderProformaTotals(Order $order): void
    {
        $proformaInvoice = $order->proformaInvoice()->first() ?? $order->proformaInvoices()->latest('proforma_invoices.id')->first();
        $invoiceIds = $order->invoices()->pluck('invoices.id');

        if ($order->invoice_id) {
            $invoiceIds->push($order->invoice_id);
        }

        $invoiceIds = $invoiceIds->unique()->values();
        $invoiceTotal = $invoiceIds->isEmpty()
            ? 0
            : (float) Invoice::query()->whereIn('id', $invoiceIds)->sum('total_amount');
        $paidTotal = $proformaInvoice
            ? (float) Payment::query()->where('proforma_invoice_id', $proformaInvoice->id)->sum('paid_amount')
            : ($invoiceIds->isEmpty()
                ? 0
                : (float) Payment::query()->whereIn('invoice_id', $invoiceIds)->sum('paid_amount'));
        $billTotal = $proformaInvoice ? (float) ($proformaInvoice->grand_total ?? 0) : $invoiceTotal;
        $dueTotal = max($billTotal - $paidTotal, 0);

        $order->forceFill([
            'due_amount' => $dueTotal,
        ])->save();

        if ($proformaInvoice) {
            $this->syncProformaInvoiceTotals($proformaInvoice);
        }
    }

    /**
     * @return Collection<int, Order>
     */
    private function relatedOrders(Invoice $invoice): Collection
    {
        $pivotOrders = $invoice->orders()->get();
        $legacyOrders = Order::query()->where('invoice_id', $invoice->id)->get();

        return $pivotOrders
            ->merge($legacyOrders)
            ->unique('id')
            ->values();
    }

    private function paymentStatus(float $invoiceTotal, float $paidTotal): string
    {
        if ($paidTotal <= 0) {
            return 'unpaid';
        }

        if ($paidTotal >= $invoiceTotal) {
            return 'paid';
        }

        return 'partial';
    }
}
