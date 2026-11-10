<?php

namespace App\Http\Controllers\Api\Dashboard\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Models\CompanySetting;
use App\Models\DeliveryChallan;
use App\Models\Invoice;
use App\Models\Order;
use App\Models\Payment;
use App\Models\ProformaInvoice;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

class DashboardSummaryService
{
    use ApiResponse;

    public function handle(): JsonResponse
    {
        return $this->successResponse([
            'stats' => $this->stats(),
            'yearly_order_amounts' => $this->yearlyOrderAmounts(),
            'customer_dues' => $this->customerDues(),
        ], 'Dashboard summary fetched successfully.');
    }

    private function stats(): array
    {
        $usdToBdtRate = $this->usdToBdtRate();
        $customerDueAmount = $this->customerDueAmount($usdToBdtRate);
        $openOrders = $this->openOrdersQuery();
        $currentMonth = CarbonImmutable::now();
        $completedOrders = Order::query()
            ->where(function ($query): void {
                $query
                    ->whereNull('status')
                    ->orWhere('status', '!=', 'cancelled');
            })
            ->where('delivery_status', 'delivered');

        return [
            'open_orders' => (clone $openOrders)->count(),
            'open_order_amount_bdt' => $this->openOrderAmountInBdt($openOrders, $usdToBdtRate),
            'current_month_order_amount_bdt' => $this->currentMonthOrderAmount($currentMonth, $usdToBdtRate),
            'current_month_challan_amount_bdt' => $this->currentMonthChallanAmount($currentMonth, $usdToBdtRate),
            'challan_completed_amount' => $this->orderAmountInBdt($completedOrders, $usdToBdtRate),
            'pi_value' => (float) ProformaInvoice::query()->sum('grand_total'),
            'invoice_value' => (float) Invoice::query()->sum('total_amount'),
            'customer_due_amount' => $customerDueAmount,
            'unpaid_due' => $customerDueAmount,
            'usd_to_bdt_rate' => $usdToBdtRate,
            'currency' => 'BDT',
        ];
    }

    private function openOrdersQuery(): Builder
    {
        return Order::query()
            ->where(function ($query): void {
                $query
                    ->whereNull('status')
                    ->orWhere('status', '!=', 'cancelled');
            })
            ->where(function ($query): void {
                $query
                    ->whereNull('delivery_status')
                    ->orWhere('delivery_status', '!=', 'delivered');
            });
    }

    private function usdToBdtRate(): float
    {
        $rate = (float) (CompanySetting::query()->value('usd_to_bdt_rate') ?: 120);

        return $rate > 0 ? $rate : 120;
    }

    private function orderAmountInBdt(Builder $query, float $usdToBdtRate): float
    {
        return round((float) (clone $query)
            ->selectRaw(
                "SUM(CASE WHEN UPPER(COALESCE(currency, 'BDT')) = 'USD' THEN COALESCE(total_amount, 0) * ? ELSE COALESCE(total_amount, 0) END) as total",
                [$usdToBdtRate]
            )
            ->value('total'), 2);
    }

    private function openOrderAmountInBdt(Builder $query, float $usdToBdtRate): float
    {
        $deliveredQuantities = DeliveryChallan::query()
            ->where('status', 'delivered')
            ->selectRaw('order_id, SUM(delivery_qty) as delivered_qty')
            ->groupBy('order_id');

        return round((float) (clone $query)
            ->leftJoinSub($deliveredQuantities, 'delivered_challans', function ($join): void {
                $join->on('orders.id', '=', 'delivered_challans.order_id');
            })
            ->selectRaw(
                "SUM(COALESCE(orders.total_amount, 0) * CASE
                    WHEN COALESCE(orders.ordered_qty, 0) <= 0 THEN 1
                    WHEN COALESCE(delivered_challans.delivered_qty, 0) >= orders.ordered_qty THEN 0
                    ELSE (orders.ordered_qty - COALESCE(delivered_challans.delivered_qty, 0)) * 1.0 / orders.ordered_qty
                END * CASE WHEN UPPER(COALESCE(orders.currency, 'BDT')) = 'USD' THEN ? ELSE 1 END) as total",
                [$usdToBdtRate]
            )
            ->value('total'), 2);
    }

    private function customerDueAmount(float $usdToBdtRate): float
    {
        return round((float) ProformaInvoice::query()
            ->forFullyDeliveredOrders()
            ->join('orders', 'orders.id', '=', 'proforma_invoices.order_id')
            ->where(function ($query): void {
                $query
                    ->whereNull('proforma_invoices.status')
                    ->orWhere('proforma_invoices.status', '!=', 'paid');
            })
            ->selectRaw(
                "SUM(CASE WHEN UPPER(COALESCE(NULLIF(orders.currency, ''), NULLIF(proforma_invoices.currency, ''), 'BDT')) = 'USD' THEN COALESCE(proforma_invoices.due_total, 0) * CASE WHEN COALESCE(proforma_invoices.conversion_rate, 0) > 0 THEN proforma_invoices.conversion_rate ELSE ? END ELSE COALESCE(proforma_invoices.due_total, 0) END) as due_amount_bdt",
                [$usdToBdtRate]
            )
            ->value('due_amount_bdt'), 2);
    }

    private function currentMonthOrderAmount(CarbonImmutable $month, float $usdToBdtRate): float
    {
        $orders = Order::query()
            ->whereBetween('order_date', [
                $month->startOfMonth()->toDateString(),
                $month->endOfMonth()->toDateString(),
            ])
            ->where(function ($query): void {
                $query
                    ->whereNull('status')
                    ->orWhere('status', '!=', 'cancelled');
            });

        return $this->orderAmountInBdt($orders, $usdToBdtRate);
    }

    private function currentMonthChallanAmount(CarbonImmutable $month, float $usdToBdtRate): float
    {
        return round((float) DeliveryChallan::query()
            ->join('orders', 'orders.id', '=', 'delivery_challans.order_id')
            ->where('delivery_challans.status', 'delivered')
            ->whereBetween('delivery_challans.challan_date', [
                $month->startOfMonth()->toDateString(),
                $month->endOfMonth()->toDateString(),
            ])
            ->where(function ($query): void {
                $query
                    ->whereNull('orders.status')
                    ->orWhere('orders.status', '!=', 'cancelled');
            })
            ->selectRaw(
                "SUM(CASE WHEN COALESCE(orders.ordered_qty, 0) > 0 THEN COALESCE(orders.total_amount, 0) * COALESCE(delivery_challans.delivery_qty, 0) / orders.ordered_qty * CASE WHEN UPPER(COALESCE(orders.currency, 'BDT')) = 'USD' THEN ? ELSE 1 END ELSE 0 END) as total",
                [$usdToBdtRate]
            )
            ->value('total'), 2);
    }

    private function yearlyOrderAmounts(): array
    {
        $months = collect(range(0, 11))
            ->map(fn (int $offset): CarbonImmutable => CarbonImmutable::now()->startOfYear()->addMonths($offset));
        $usdToBdtRate = $this->usdToBdtRate();
        $challansByMonth = DeliveryChallan::query()
            ->with('order:id,total_amount,ordered_qty,currency,status')
            ->where('status', 'delivered')
            ->whereNotNull('challan_date')
            ->whereBetween('challan_date', [
                $months->first()->startOfMonth()->toDateString(),
                $months->last()->endOfMonth()->toDateString(),
            ])
            ->get(['id', 'order_id', 'challan_date', 'delivery_qty'])
            ->groupBy(fn (DeliveryChallan $challan): string => CarbonImmutable::parse($challan->challan_date)->format('Y-m'));
        $paymentsByMonth = Payment::query()
            ->with([
                'invoice:id,currency,conversion_rate',
                'proformaInvoice:id,currency,conversion_rate',
            ])
            ->whereNotNull('payment_date')
            ->whereBetween('payment_date', [
                $months->first()->startOfMonth()->toDateString(),
                $months->last()->endOfMonth()->toDateString(),
            ])
            ->get(['id', 'invoice_id', 'proforma_invoice_id', 'payment_date', 'paid_amount'])
            ->groupBy(fn (Payment $payment): string => CarbonImmutable::parse($payment->payment_date)->format('Y-m'));

        return $months
            ->map(function (CarbonImmutable $month) use ($challansByMonth, $paymentsByMonth, $usdToBdtRate): array {
                $amount = $challansByMonth
                    ->get($month->format('Y-m'), collect())
                    ->sum(function (DeliveryChallan $challan) use ($usdToBdtRate): float {
                        $orderedQty = (float) $challan->order->ordered_qty;

                        if ($orderedQty <= 0) {
                            return 0;
                        }

                        return (float) $challan->order->total_amount
                            * (float) $challan->delivery_qty
                            / $orderedQty
                            * (strtoupper($challan->order->currency ?: 'BDT') === 'USD' ? $usdToBdtRate : 1);
                    });
                $paymentAmount = $paymentsByMonth
                    ->get($month->format('Y-m'), collect())
                    ->sum(function (Payment $payment) use ($usdToBdtRate): float {
                        $document = $payment->invoice ?? $payment->proformaInvoice;
                        $currency = strtoupper($document?->currency ?: 'BDT');
                        $conversionRate = (float) ($document?->conversion_rate ?: $usdToBdtRate);

                        return (float) $payment->paid_amount
                            * ($currency === 'USD' ? $conversionRate : 1);
                    });

                return [
                    'month' => $month->format('M'),
                    'label' => $month->format('M Y'),
                    'amount' => round($amount, 2),
                    'payment_amount' => round($paymentAmount, 2),
                    'currency' => 'BDT',
                ];
            })
            ->values()
            ->all();
    }

    private function customerDues(): array
    {
        $usdToBdtRate = $this->usdToBdtRate();
        $dueAmountInBdtSql = "SUM(CASE WHEN UPPER(COALESCE(NULLIF(orders.currency, ''), NULLIF(proforma_invoices.currency, ''), 'BDT')) = 'USD' THEN COALESCE(proforma_invoices.due_total, 0) * CASE WHEN COALESCE(proforma_invoices.conversion_rate, 0) > 0 THEN proforma_invoices.conversion_rate ELSE ? END ELSE COALESCE(proforma_invoices.due_total, 0) END)";

        return ProformaInvoice::query()
            ->forFullyDeliveredOrders()
            ->join('customers', 'customers.id', '=', 'proforma_invoices.customer_id')
            ->join('orders', 'orders.id', '=', 'proforma_invoices.order_id')
            ->where(function ($query): void {
                $query
                    ->whereNull('proforma_invoices.status')
                    ->orWhere('proforma_invoices.status', '!=', 'paid');
            })
            ->groupBy('customers.id', 'customers.name')
            ->select([
                'customers.id as customer_id',
                'customers.name as customer_name',
            ])
            ->selectRaw('COUNT(proforma_invoices.id) as outstanding_pi_count')
            ->selectRaw("{$dueAmountInBdtSql} as due_amount", [$usdToBdtRate])
            ->havingRaw("{$dueAmountInBdtSql} > 0", [$usdToBdtRate])
            ->orderByDesc('due_amount')
            ->get()
            ->map(function ($row): array {
                return [
                    'customer_id' => (int) $row->customer_id,
                    'customer_name' => $row->customer_name,
                    'outstanding_pi_count' => (int) $row->outstanding_pi_count,
                    'due_amount' => round((float) $row->due_amount, 2),
                    'currency' => 'BDT',
                ];
            })
            ->values()
            ->all();
    }
}
