<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Item extends Model
{
    protected $fillable = [
        'item_code',
        'item_name',
        'item_type',
        'size',
        'color',
        'unit_measurement',
        'price',
        'currency',
        'hh_code',
        'weight',
    ];
}
