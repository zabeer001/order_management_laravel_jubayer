<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class OrderItem extends Model
{
    protected $fillable = [
        'order_id',
        'item_code',
        'item_name',
        'item_type',
        'color',
        'description',
        'size_type',
        'currency',
        'hh_code',
        'weight',
        'quantity',
        'unit_price',
        'line_total',
        'unit',
        'remarks',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function proformaInvoiceItems(): HasMany
    {
        return $this->hasMany(ProformaInvoiceItem::class);
    }

    public function invoiceItems(): HasMany
    {
        return $this->hasMany(InvoiceItem::class);
    }

    public function styles(): HasMany
    {
        return $this->hasMany(OrderItemStyle::class);
    }
}
