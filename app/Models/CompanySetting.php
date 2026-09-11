<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CompanySetting extends Model
{
    protected $fillable = [
        'company_name',
        'address',
        'mobile',
        'email',
        'website',
        'bin_number',
        'logo_path',
        'default_currency',
        'usd_to_bdt_rate',
        'footer_text',
        'bank_name',
        'bank_account_name',
        'bank_account_number',
        'bank_branch',
        'swift_code',
    ];

    protected function casts(): array
    {
        return [
            'usd_to_bdt_rate' => 'decimal:10',
        ];
    }
}
