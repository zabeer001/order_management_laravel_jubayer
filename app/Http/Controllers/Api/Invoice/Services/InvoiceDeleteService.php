<?php

namespace App\Http\Controllers\Api\Invoice\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Http\Controllers\Api\Payment\Services\PaymentBalanceService;
use App\Models\Invoice;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class InvoiceDeleteService
{
    use ApiResponse;

    public function __construct(private readonly PaymentBalanceService $balanceService)
    {
    }

    public function handle(Invoice $invoice): JsonResponse
    {
        DB::transaction(function () use ($invoice): void {
            $invoice->load(['orders', 'proformaInvoice']);
            $orders = $this->relatedOrders($invoice);
            $proformaInvoice = $invoice->proformaInvoice;

            $orders->each(function (Order $order): void {
                $order->forceFill(['invoice_id' => null])->save();
            });

            $invoice->delete();

            $orders->each(function (Order $order): void {
                $this->balanceService->syncOrderProformaTotals($order->refresh());
            });

            if ($proformaInvoice) {
                $this->balanceService->syncProformaInvoiceTotals($proformaInvoice->refresh());
            }
        });

        return $this->successResponse(null, 'Invoice deleted successfully. Linked payments and invoice items were deleted, and linked orders were detached.');
    }

    /**
     * @return \Illuminate\Support\Collection<int, Order>
     */
    private function relatedOrders(Invoice $invoice): \Illuminate\Support\Collection
    {
        $pivotOrders = $invoice->orders;
        $legacyOrders = Order::query()->where('invoice_id', $invoice->id)->get();

        return $pivotOrders
            ->merge($legacyOrders)
            ->unique('id')
            ->values();
    }
}
