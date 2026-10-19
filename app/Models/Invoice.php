<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Invoice extends Model
{
    protected $fillable = [
        'customer_id',
        'proforma_invoice_id',
        'invoice_number',
        'lc_no',
        'lc_submission_date',
        'document_type',
        'invoice_date',
        'currency',
        'payment_type',
        'conversion_rate',
        'subtotal',
        'total_amount',
        'payable_amount',
        'amount_in_words',
        'remarks',
        'terms_text',
        'payment_status',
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

    public function scopeWithOutstandingBalance(Builder $query): Builder
    {
        return $query->whereRaw(
            'COALESCE(invoices.total_amount, 0) > COALESCE((SELECT SUM(payments.paid_amount) FROM payments WHERE payments.invoice_id = invoices.id), 0)'
        );
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function proformaInvoice(): BelongsTo
    {
        return $this->belongsTo(ProformaInvoice::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function orders(): BelongsToMany
    {
        return $this->belongsToMany(Order::class)->withTimestamps();
    }

    public function legacyOrders(): HasMany
    {
        return $this->hasMany(Order::class, 'invoice_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(InvoiceItem::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }
}
