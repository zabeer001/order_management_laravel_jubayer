<?php

namespace App\Http\Controllers\Api\Dashboard;

use App\Http\Controllers\Api\Dashboard\Services\DashboardSummaryService;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function __construct()
    {
        $this->middleware(['auth:api', 'active_account']);
        $this->middleware('throttle:60,1');
    }

    public function summary(DashboardSummaryService $service): JsonResponse
    {
        return $service->handle();
    }
}
