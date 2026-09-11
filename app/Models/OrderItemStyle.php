<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class OrderItemStyle extends Model
{
    protected $fillable = [
        'order_item_id',
        'style_name',
        'style_code',
        'color',
        'size',
        'quantity',
        'unit_price',
        'line_total',
        'custom_fields',
        'custom_fields_order',
        'remarks',
    ];

    protected $casts = [
        'quantity' => 'decimal:10',
        'unit_price' => 'decimal:10',
        'line_total' => 'decimal:10',
        'custom_fields_order' => 'array',
    ];

    protected function customFields(): Attribute
    {
        return Attribute::make(
            get: function ($value, array $attributes): ?array {
                $fields = is_array($value) ? $value : json_decode($value ?: 'null', true);

                if (! is_array($fields)) {
                    return null;
                }

                $order = json_decode($attributes['custom_fields_order'] ?? 'null', true);

                if (! is_array($order)) {
                    return $fields;
                }

                $ordered = [];

                foreach ($order as $key) {
                    if (array_key_exists($key, $fields)) {
                        $ordered[$key] = $fields[$key];
                    }
                }

                foreach ($fields as $key => $fieldValue) {
                    if (! array_key_exists($key, $ordered)) {
                        $ordered[$key] = $fieldValue;
                    }
                }

                return $ordered;
            },
            set: fn ($value): ?string => $value === null ? null : json_encode($value),
        );
    }

    public function orderItem(): BelongsTo
    {
        return $this->belongsTo(OrderItem::class);
    }

    public function deliveryChallanVariantLines(): HasMany
    {
        return $this->hasMany(DeliveryChallanVariantLine::class);
    }
}
