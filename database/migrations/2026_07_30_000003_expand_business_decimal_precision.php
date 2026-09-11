<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Original scales and column attributes, grouped by table.
     *
     * @var array<string, array<string, array{scale: int, nullable?: bool, default?: int|float}>>
     */
    private const COLUMNS = [
        'items' => [
            'price' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'weight' => ['scale' => 3, 'nullable' => true],
        ],
        'orders' => [
            'ordered_qty' => ['scale' => 2, 'nullable' => true],
            'pp_qty' => ['scale' => 2, 'nullable' => true],
            'yarn_qty' => ['scale' => 2, 'nullable' => true],
            'material_amount' => ['scale' => 2, 'nullable' => true],
            'due_amount' => ['scale' => 2, 'nullable' => true, 'default' => 0],
        ],
        'order_items' => [
            'weight' => ['scale' => 3, 'nullable' => true],
            'quantity' => ['scale' => 2, 'nullable' => true],
            'unit_price' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'line_total' => ['scale' => 2, 'nullable' => true, 'default' => 0],
        ],
        'order_item_styles' => [
            'quantity' => ['scale' => 2, 'default' => 0],
            'unit_price' => ['scale' => 2, 'default' => 0],
            'line_total' => ['scale' => 2, 'default' => 0],
        ],
        'proforma_invoices' => [
            'conversion_rate' => ['scale' => 6, 'nullable' => true],
            'subtotal' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'bank_document_charge' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'freight_courier_charge' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'grand_total' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'total_weight' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'paid_total' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'due_total' => ['scale' => 2, 'nullable' => true, 'default' => 0],
        ],
        'proforma_invoice_items' => [
            'quantity' => ['scale' => 2, 'nullable' => true],
            'unit_price' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'line_total' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'pp_qty' => ['scale' => 2, 'nullable' => true],
            'yarn_qty' => ['scale' => 2, 'nullable' => true],
            'material_amount' => ['scale' => 2, 'nullable' => true],
        ],
        'invoices' => [
            'conversion_rate' => ['scale' => 6, 'nullable' => true],
            'subtotal' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'total_amount' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'payable_amount' => ['scale' => 2, 'nullable' => true, 'default' => 0],
        ],
        'invoice_items' => [
            'quantity' => ['scale' => 2, 'nullable' => true],
            'unit_price' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'line_total' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'pp_qty' => ['scale' => 2, 'nullable' => true],
            'yarn_qty' => ['scale' => 2, 'nullable' => true],
            'material_amount' => ['scale' => 2, 'nullable' => true],
        ],
        'delivery_challans' => [
            'delivery_qty' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'gross_weight' => ['scale' => 2, 'nullable' => true],
            'net_weight' => ['scale' => 2, 'nullable' => true],
        ],
        'delivery_challan_variant_lines' => [
            'quantity' => ['scale' => 2, 'default' => 0],
        ],
        'payments' => [
            'paid_amount' => ['scale' => 2, 'nullable' => true, 'default' => 0],
        ],
        'company_settings' => [
            'usd_to_bdt_rate' => ['scale' => 6, 'default' => 120],
        ],
        'raw_material_purchases' => [
            'exchange_rate' => ['scale' => 4, 'nullable' => true, 'default' => 1],
            'subtotal' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'tax_amount' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'shipping_cost' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'customs_cost' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'other_cost' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'grand_total' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'lc_value' => ['scale' => 2, 'nullable' => true],
            'lc_margin_amount' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'lc_charges' => ['scale' => 2, 'nullable' => true, 'default' => 0],
        ],
        'raw_material_purchase_items' => [
            'received_quantity' => ['scale' => 2, 'nullable' => true, 'default' => 0],
            'quantity' => ['scale' => 2, 'nullable' => true],
        ],
    ];

    public function up(): void
    {
        $this->changeColumns(true);
    }

    public function down(): void
    {
        $this->changeColumns(false);
    }

    private function changeColumns(bool $expanded): void
    {
        foreach (self::COLUMNS as $tableName => $columns) {
            if (! Schema::hasTable($tableName)) {
                continue;
            }

            Schema::table($tableName, function (Blueprint $table) use ($tableName, $columns, $expanded): void {
                foreach ($columns as $columnName => $attributes) {
                    if (! Schema::hasColumn($tableName, $columnName)) {
                        continue;
                    }

                    $column = $table->decimal(
                        $columnName,
                        $expanded ? 25 : 15,
                        $expanded ? 10 : $attributes['scale'],
                    );

                    if ($attributes['nullable'] ?? false) {
                        $column->nullable();
                    }

                    if (array_key_exists('default', $attributes)) {
                        $column->default($attributes['default']);
                    }

                    $column->change();
                }
            });
        }
    }
};
