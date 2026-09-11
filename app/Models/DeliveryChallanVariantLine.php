<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DeliveryChallanVariantLine extends Model
{
    protected $fillable = [
        'delivery_challan_id',
        'order_item_style_id',
        'quantity',
        'unit',
        'item_code_snapshot',
        'item_name_snapshot',
        'variant_name_snapshot',
        'custom_fields_snapshot',
        'legacy_unallocated',
    ];

    protected $casts = [
        'quantity' => 'decimal:10',
        'custom_fields_snapshot' => 'array',
        'legacy_unallocated' => 'boolean',
    ];

    public function deliveryChallan(): BelongsTo
    {
        return $this->belongsTo(DeliveryChallan::class);
    }

    public function variant(): BelongsTo
    {
        return $this->belongsTo(OrderItemStyle::class, 'order_item_style_id');
    }
}
