<?php

namespace App\Services\Accounting;

use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AccountingService
{
    public static function cents($amount): int
    {
        return (int) round((float) $amount * 100);
    }

    public static function money(int $cents): string
    {
        return number_format($cents / 100, 2, '.', '');
    }

    public function check(bool $condition, string $field, string $message): void
    {
        if (! $condition) {
            throw ValidationException::withMessages([$field => $message]);
        }
    }

    public function lines(array $lines): array
    {
        return array_map(function ($line) {
            $item = empty($line['item_id']) ? null : DB::table('accounting_items')->find($line['item_id']);
            $amount = self::cents(bcmul((string) $line['quantity'], (string) $line['rate'], 6));
            $this->check($amount > 0 && $amount <= 99999999999, 'lines', 'Each line must total between BDT 0.01 and 999,999,999.99.');

            return [
                'item_id' => $line['item_id'] ?? null,
                'head_id' => $line['head_id'] ?? null,
                'description' => $line['description'] ?? $item?->name ?? 'Expense',
                'quantity' => $line['quantity'], 'rate' => $line['rate'], 'amount' => self::money($amount),
            ];
        }, $lines);
    }

    public function paid(int $billId, bool $reserved = false): int
    {
        $payments = DB::table('accounting_payments')->where('bill_id', $billId)
            ->whereIn('status', $reserved ? ['pending', 'cleared'] : ['cleared'])->sum('amount');

        return self::cents($payments) + self::cents(DB::table('accounting_adjustments')->where('bill_id', $billId)->sum('amount'));
    }

    public function available(int $advanceId): int
    {
        $advance = DB::table('accounting_payments')->find($advanceId);
        if (! $advance || $advance->kind !== 'advance' || $advance->status !== 'cleared') {
            return 0;
        }

        return self::cents($advance->amount)
            - self::cents(DB::table('accounting_adjustments')->where('advance_id', $advanceId)->sum('amount'))
            - self::cents(DB::table('accounting_payments')->where('advance_id', $advanceId)->whereIn('status', ['pending', 'cleared'])->sum('amount'));
    }

    public function document(int $id): array
    {
        $doc = (array) DB::table('accounting_documents')->find($id);
        abort_unless($doc, 404);
        $doc['lines'] = DB::table('accounting_lines as l')->leftJoin('accounting_heads as h', 'h.id', '=', 'l.head_id')
            ->where('document_id', $id)->select('l.*', 'h.name as head_name')->get();
        $doc['supplier_name'] = empty($doc['supplier_id']) ? null : DB::table('suppliers')->where('id', $doc['supplier_id'])->value('company_name');
        if ($doc['type'] === 'bill') {
            $paid = $this->paid($id);
            $due = self::cents($doc['amount']) - $paid;
            $doc['paid'] = self::money($paid);
            $doc['due'] = self::money($due);
            $doc['status'] = $due <= 0 ? 'paid' : ($paid > 0 ? 'partially_paid' : 'unpaid');
        }
        if ($doc['type'] === 'purchase_order') {
            $doc['bills'] = DB::table('accounting_documents')->where('purchase_order_id', $id)->get();
            $doc['status'] = $doc['bills']->isEmpty() ? 'open' : 'billed';
        }
        if ($doc['type'] === 'iou') {
            $spent = self::cents($doc['lines']->sum('amount'));
            $doc['expenses'] = self::money($spent);
            $difference = self::cents($doc['amount']) - $spent;
            $doc['returned'] = self::money(max(0, $difference));
            $doc['reimbursement'] = self::money(max(0, -$difference));
        }

        return $doc;
    }

    public function cash(array $data, int $userId): void
    {
        DB::transaction(function () use ($data, $userId) {
            $id = DB::table('accounting_cash_entries')->insertGetId($data + ['created_by' => $userId, 'created_at' => now(), 'updated_at' => now()]);
            app(GeneralLedgerService::class)->cash($id);
        });
    }

    public function cashFlow(string $from, string $to): array
    {
        return app(GeneralLedgerService::class)->cashFlow($from, $to);
    }

    public function profitLoss(int $year): array
    {
        return app(GeneralLedgerService::class)->profitLoss($year);
    }

    public function ledger(?int $supplierId, string $from, string $to): array
    {
        return app(GeneralLedgerService::class)->supplierLedger($supplierId, $from, $to);
    }
}
