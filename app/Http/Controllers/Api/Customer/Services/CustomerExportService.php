<?php

namespace App\Http\Controllers\Api\Customer\Services;

use App\Models\Customer;
use App\Models\Invoice;
use App\Models\Payment;
use App\Support\XlsxDownload;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CustomerExportService
{
    private const HEADERS = [
        'Customer Name',
        'Phone',
        'Email',
        'Due Amount (BDT)',
        'Due Amount (USD)',
    ];

    public function handle(): StreamedResponse
    {
        $fileName = 'customers-with-due-'.now()->format('Y-m-d').'.xlsx';

        return XlsxDownload::fromHtml($fileName, function (): void {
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

            $invoiceTotals = Invoice::query()
                ->forFullyDeliveredOrders()
                ->selectRaw("customer_id,
                    SUM(CASE WHEN UPPER(COALESCE(currency, 'BDT')) = 'BDT' THEN COALESCE(total_amount, 0) ELSE 0 END) as invoice_total_bdt,
                    SUM(CASE WHEN UPPER(COALESCE(currency, 'BDT')) = 'USD' THEN COALESCE(total_amount, 0) ELSE 0 END) as invoice_total_usd")
                ->groupBy('customer_id');
            $paymentTotals = Payment::query()
                ->join('invoices', 'invoices.id', '=', 'payments.invoice_id')
                ->whereHas('invoice', fn ($query) => $query->forFullyDeliveredOrders())
                ->selectRaw("invoices.customer_id,
                    SUM(CASE WHEN UPPER(COALESCE(invoices.currency, 'BDT')) = 'BDT' THEN COALESCE(payments.paid_amount, 0) ELSE 0 END) as payment_total_bdt,
                    SUM(CASE WHEN UPPER(COALESCE(invoices.currency, 'BDT')) = 'USD' THEN COALESCE(payments.paid_amount, 0) ELSE 0 END) as payment_total_usd")
                ->groupBy('invoices.customer_id');

            $customers = Customer::query()
                ->leftJoinSub($invoiceTotals, 'invoice_totals', fn ($join) => $join->on('invoice_totals.customer_id', '=', 'customers.id'))
                ->leftJoinSub($paymentTotals, 'payment_totals', fn ($join) => $join->on('payment_totals.customer_id', '=', 'customers.id'))
                ->select(['customers.id', 'customers.name', 'customers.mobile', 'customers.email'])
                ->selectRaw('(COALESCE(invoice_totals.invoice_total_bdt, 0) - COALESCE(payment_totals.payment_total_bdt, 0)) as due_amount_bdt')
                ->selectRaw('(COALESCE(invoice_totals.invoice_total_usd, 0) - COALESCE(payment_totals.payment_total_usd, 0)) as due_amount_usd')
                ->where(function ($query): void {
                    $query
                        ->whereRaw('(COALESCE(invoice_totals.invoice_total_bdt, 0) - COALESCE(payment_totals.payment_total_bdt, 0)) > 0')
                        ->orWhereRaw('(COALESCE(invoice_totals.invoice_total_usd, 0) - COALESCE(payment_totals.payment_total_usd, 0)) > 0');
                })
                ->orderByRaw('(
                    COALESCE(invoice_totals.invoice_total_bdt, 0) - COALESCE(payment_totals.payment_total_bdt, 0)
                    + COALESCE(invoice_totals.invoice_total_usd, 0) - COALESCE(payment_totals.payment_total_usd, 0)
                ) DESC')
                ->orderBy('customers.name')
                ->cursor();

            foreach ($customers as $customer) {
                $row = array_map($this->escapeSpreadsheetFormula(...), [
                    $customer->name,
                    $customer->mobile,
                    $customer->email,
                    round(max(0, (float) $customer->due_amount_bdt), 2),
                    round(max(0, (float) $customer->due_amount_usd), 2),
                ]);

                echo '<tr>';
                foreach ($row as $value) {
                    echo '<td>'.$this->html($value).'</td>';
                }
                echo '</tr>';
            }

            echo '</tbody></table></body></html>';
        });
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
