<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProformaInvoice extends Model
{
    protected $fillable = [
        'order_id',
        'customer_id',
        'pi_number',
        'pi_date',
        'pi_expire_date',
        'delivery_date',
        'currency',
        'payment_type',
        'brand',
        'coordinator',
        'shipment_method',
        'shipping_terms',
        'country_of_origin',
        'conversion_rate',
        'subtotal',
        'bank_document_charge',
        'freight_courier_charge',
        'grand_total',
        'total_weight',
        'paid_total',
        'due_total',
        'amount_in_words',
        'remarks',
        'terms_text',
        'status',
        'created_by',
    ];

    public function scopeForFullyDeliveredOrders(Builder $query): Builder
    {
        return $query
            ->whereHas('orders')
            ->whereDoesntHave('orders', fn (Builder $orderQuery) => $orderQuery
                ->whereNull('delivery_status')
                ->orWhere('delivery_status', '!=', 'delivered'));
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function orders(): BelongsToMany
    {
        return $this->belongsToMany(Order::class, 'proforma_invoice_order')->withTimestamps();
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(ProformaInvoiceItem::class);
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function deliveryChallans(): HasMany
    {
        return $this->hasMany(DeliveryChallan::class);
    }
}
