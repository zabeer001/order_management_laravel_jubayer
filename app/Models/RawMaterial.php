<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class RawMaterial extends Model
{
    protected $fillable = [
        'name',
        'description',
        'image',
    ];

    public function purchaseItems(): HasMany
    {
        return $this->hasMany(RawMaterialPurchaseItem::class);
    }
}
