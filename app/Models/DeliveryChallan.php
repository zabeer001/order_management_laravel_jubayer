<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DeliveryChallan extends Model
{
    protected $fillable = [
        'customer_id',
        'order_id',
        'proforma_invoice_id',
        'challan_number',
        'challan_date',
        'delivery_qty',
        'delivery_unit',
        'delivery_person_name',
        'package_info',
        'gross_weight',
        'net_weight',
        'remarks',
        'status',
        'created_by',
    ];

    protected $casts = [
        'delivery_qty' => 'decimal:10',
        'gross_weight' => 'decimal:10',
        'net_weight' => 'decimal:10',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function proformaInvoice(): BelongsTo
    {
        return $this->belongsTo(ProformaInvoice::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function variantLines(): HasMany
    {
        return $this->hasMany(DeliveryChallanVariantLine::class);
    }
}
