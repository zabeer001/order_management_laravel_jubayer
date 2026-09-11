<?php

namespace App\Http\Controllers\Api\CompanySetting;

use App\Http\Controllers\Api\Concerns\ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\CompanySetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CompanySettingController extends Controller
{
    use ApiResponse;

    public function __construct()
    {
        $this->middleware(['auth:api', 'active_account']);
        $this->middleware('throttle:20,1');
    }

    public function show(): JsonResponse
    {
        $setting = CompanySetting::query()->firstOrCreate([], [
            'usd_to_bdt_rate' => 120,
        ]);

        return $this->successResponse([
            'usd_to_bdt_rate' => (float) ($setting->usd_to_bdt_rate ?: 120),
        ], 'Company settings fetched successfully.');
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'usd_to_bdt_rate' => ['required', 'numeric', 'gt:0', 'max:999999999'],
        ]);

        $setting = CompanySetting::query()->firstOrCreate([], [
            'usd_to_bdt_rate' => 120,
        ]);
        $setting->update([
            'usd_to_bdt_rate' => $validated['usd_to_bdt_rate'],
        ]);

        return $this->successResponse([
            'usd_to_bdt_rate' => (float) $setting->usd_to_bdt_rate,
        ], 'Currency conversion rate updated successfully.');
    }
}
