<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RawMaterialPurchaseItem extends Model
{
    protected $fillable = [
        'raw_material_purchase_id',
        'raw_material_id',
        'received_quantity',
        'description',
        'unit',
        'quantity',
        'remarks',
    ];

    protected $casts = [
        'quantity' => 'decimal:10',
        'received_quantity' => 'decimal:10',
    ];

    public function purchase(): BelongsTo
    {
        return $this->belongsTo(RawMaterialPurchase::class, 'raw_material_purchase_id');
    }

    public function rawMaterial(): BelongsTo
    {
        return $this->belongsTo(RawMaterial::class);
    }
}
