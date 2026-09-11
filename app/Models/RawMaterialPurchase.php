<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class RawMaterialPurchase extends Model
{
    protected $fillable = [
        'supplier_id',
        'order_id',
        'purchase_number',
        'source_type',
        'payment_mode',
        'lc_type',
        'purchase_date',
        'currency',
        'exchange_rate',
        'subtotal',
        'tax_amount',
        'shipping_cost',
        'customs_cost',
        'other_cost',
        'grand_total',
        'status',
        'remarks',
        'lc_number',
        'lc_bank_name',
        'lc_opening_date',
        'lc_value',
        'lc_currency',
        'lc_margin_amount',
        'lc_charges',
        'shipment_date',
        'expected_arrival_date',
        'import_document_number',
        'expiry_date',
        'last_shipment_date',
        'created_by',
    ];

    protected $casts = [
        'purchase_date' => 'date',
        'lc_opening_date' => 'date',
        'shipment_date' => 'date',
        'expected_arrival_date' => 'date',
        'expiry_date' => 'date',
        'last_shipment_date' => 'date',
        'exchange_rate' => 'decimal:10',
        'subtotal' => 'decimal:10',
        'tax_amount' => 'decimal:10',
        'shipping_cost' => 'decimal:10',
        'customs_cost' => 'decimal:10',
        'other_cost' => 'decimal:10',
        'grand_total' => 'decimal:10',
        'lc_value' => 'decimal:10',
        'lc_margin_amount' => 'decimal:10',
        'lc_charges' => 'decimal:10',
    ];

    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(RawMaterialPurchaseItem::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
