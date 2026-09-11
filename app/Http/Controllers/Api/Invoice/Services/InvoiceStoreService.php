<?php

namespace App\Http\Controllers\Api\Invoice\Services;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Http\Controllers\Api\Payment\Services\PaymentBalanceService;
use App\Models\Invoice;
use App\Models\Order;
use App\Models\ProformaInvoice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class InvoiceStoreService
{
    use ApiResponse;

    public function __construct(private readonly PaymentBalanceService $balanceService)
    {
    }

    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate($this->rules());
        $orderId = $validated['order_id'] ?? null;
        $proformaInvoiceId = $validated['proforma_invoice_id'] ?? null;
        unset($validated['order_id']);

        $orderIds = collect();
        $proformaInvoice = null;

        if ($proformaInvoiceId) {
            $proformaInvoice = ProformaInvoice::query()->with('orders:id')->findOrFail($proformaInvoiceId);
            $orderIds = $proformaInvoice->orders->pluck('id')->push($proformaInvoice->order_id)->filter();
        }

        if ($orderId) {
            $orderIds->push($orderId);
        }

        $orderIds = $orderIds->unique()->values();

        if ($orderIds->isEmpty()) {
            throw ValidationException::withMessages([
                'order_id' => ['Select an order or proforma invoice before creating an invoice.'],
            ]);
        }

        $validated['created_by'] = $request->user()?->id;

        $invoice = DB::transaction(function () use ($validated, $orderIds, $proformaInvoiceId): Invoice {
            $orders = Order::query()
                ->whereIn('id', $orderIds)
                ->lockForUpdate()
                ->get(['id']);

            $invoice = Invoice::create($validated);
            $invoice->orders()->syncWithoutDetaching($orderIds->all());
            Order::whereIn('id', $orderIds)->whereNull('invoice_id')->update(['invoice_id' => $invoice->id]);
            $orders->each(fn (Order $order) => $this->balanceService->syncOrderProformaTotals($order));

            if ($proformaInvoiceId) {
                $this->balanceService->syncProformaInvoiceTotals(ProformaInvoice::findOrFail($proformaInvoiceId));
            }

            return $invoice;
        });

        return $this->successResponse($invoice->load(['customer', 'orders', 'proformaInvoice']), 'Invoice created successfully.', 201);
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(): array
    {
        return [
            'customer_id' => ['required', 'integer', 'exists:customers,id'],
            'proforma_invoice_id' => ['nullable', 'integer', 'exists:proforma_invoices,id'],
            'order_id' => ['nullable', 'integer', 'exists:orders,id'],
            'invoice_number' => ['nullable', 'string', 'max:255', Rule::unique('invoices', 'invoice_number')],
            'lc_no' => ['nullable', 'string', 'max:255'],
            'lc_submission_date' => ['nullable', 'date'],
            'document_type' => ['nullable', 'string', 'max:255'],
            'invoice_date' => ['nullable', 'date'],
            'currency' => ['nullable', 'string', Rule::in(['BDT', 'USD'])],
            'payment_type' => ['nullable', 'string', 'max:255'],
            'conversion_rate' => ['nullable', 'numeric', 'min:0'],
            'total_amount' => ['nullable', 'numeric', 'min:0'],
            'amount_in_words' => ['nullable', 'string'],
            'remarks' => ['nullable', 'string'],
            'terms_text' => ['nullable', 'string'],
            'payment_status' => ['nullable', 'string', 'max:50'],
            'status' => ['nullable', 'string', 'max:50'],
        ];
    }
}
