<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Api\Customer\Services\CustomerDeleteService;
use App\Http\Controllers\Api\Customer\Services\CustomerExportService;
use App\Http\Controllers\Api\Customer\Services\CustomerIndexService;
use App\Http\Controllers\Api\Customer\Services\CustomerShowService;
use App\Http\Controllers\Api\Customer\Services\CustomerStoreService;
use App\Http\Controllers\Api\Customer\Services\CustomerUpdateService;
use App\Http\Controllers\Controller;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CustomerController extends Controller
{
    public function __construct()
    {
        $this->middleware(['auth:api', 'active_account']);
        $this->middleware('throttle:60,1');
    }

    public function index(Request $request, CustomerIndexService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function exportDueCustomers(CustomerExportService $service): StreamedResponse
    {
        return $service->handle();
    }

    public function store(Request $request, CustomerStoreService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function show(Customer $customer, CustomerShowService $service): JsonResponse
    {
        return $service->handle($customer);
    }

    public function update(Request $request, Customer $customer, CustomerUpdateService $service): JsonResponse
    {
        return $service->handle($request, $customer);
    }

    public function destroy(Customer $customer, CustomerDeleteService $service): JsonResponse
    {
        return $service->handle($customer);
    }
}
