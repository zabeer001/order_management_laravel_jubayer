<?php

namespace App\Models;

use App\Services\Customers\CustomerIdentityService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class Customer extends Model
{
    protected static function booted(): void
    {
        static::saving(function (Customer $customer): void {
            app(CustomerIdentityService::class)->synchronize($customer);
        });
    }

    protected $fillable = [
        'name',
        'address',
        'delivery_address',
        'mobile',
        'email',
        'bin_vat_number',
        'contact_person',
        'payment_type',
        'payment_currency',
        'payment_terms',
        'shipping_address',
        'notes',
    ];

    protected $hidden = [
        'normalized_email',
        'normalized_mobile',
    ];

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function proformaInvoices(): HasMany
    {
        return $this->hasMany(ProformaInvoice::class);
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    public function invoicePayments(): HasManyThrough
    {
        return $this->hasManyThrough(Payment::class, Invoice::class, 'customer_id', 'invoice_id');
    }

    public function deliveryChallans(): HasMany
    {
        return $this->hasMany(DeliveryChallan::class);
    }
}
