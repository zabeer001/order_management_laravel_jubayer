<?php

use App\Http\Controllers\Api\Accounting\AccountingController;
use App\Http\Controllers\Api\Auth\AuthController;
use App\Http\Controllers\Api\CompanySetting\CompanySettingController;
use App\Http\Controllers\Api\Customer\CustomerController;
use App\Http\Controllers\Api\Dashboard\DashboardController;
use App\Http\Controllers\Api\DeliveryChallan\DeliveryChallanController;
use App\Http\Controllers\Api\Invoice\InvoiceController;
use App\Http\Controllers\Api\Item\ItemController;
use App\Http\Controllers\Api\Order\OrderController;
use App\Http\Controllers\Api\OrderItem\OrderItemController;
use App\Http\Controllers\Api\Payment\PaymentController;
use App\Http\Controllers\Api\Profile\ProfileController;
use App\Http\Controllers\Api\ProformaInvoice\ProformaInvoiceController;
use App\Http\Controllers\Api\RawMaterial\RawMaterialController;
use App\Http\Controllers\Api\RawMaterialPurchase\RawMaterialPurchaseController;
use App\Http\Controllers\Api\Supplier\SupplierController;
use App\Http\Controllers\Api\User\UserController;
use Illuminate\Support\Facades\Route;

Route::post('signin', [AuthController::class, 'signin']);
// Route::post('register', [AuthController::class, 'register']);
Route::post('forgot-password', [AuthController::class, 'forgotPassword']);
Route::post('reset-password', [AuthController::class, 'resetPassword']);
Route::post('refresh', [AuthController::class, 'refresh']);
Route::post('signout', [AuthController::class, 'signout']);

// Route::get('test-email', [TestController::class, 'sendEmail']);

Route::apiResource('users', UserController::class);
Route::get('dashboard/summary', [DashboardController::class, 'summary']);
Route::get('company-settings', [CompanySettingController::class, 'show']);
Route::patch('company-settings', [CompanySettingController::class, 'update']);
Route::get('customers/export/due', [CustomerController::class, 'exportDueCustomers']);
Route::apiResource('customers', CustomerController::class);
Route::apiResource('items', ItemController::class);
Route::get('orders/export/open-orders', [OrderController::class, 'exportOpenOrders']);
Route::apiResource('orders', OrderController::class);
Route::apiResource('order-items', OrderItemController::class)->only(['store', 'update'])
    ->parameters(['order-items' => 'orderItem']);
Route::apiResource('proforma-invoices', ProformaInvoiceController::class)
    ->parameters(['proforma-invoices' => 'proformaInvoice']);
Route::get('invoices/export/period', [InvoiceController::class, 'export']);
Route::apiResource('invoices', InvoiceController::class);
Route::get('payments/export/period', [PaymentController::class, 'export']);
Route::apiResource('payments', PaymentController::class);
Route::get('delivery-challans/export/order-challans', [DeliveryChallanController::class, 'exportOrderChallans']);
Route::apiResource('delivery-challans', DeliveryChallanController::class)
    ->parameters(['delivery-challans' => 'deliveryChallan']);
Route::apiResource('raw-materials', RawMaterialController::class)
    ->parameters(['raw-materials' => 'rawMaterial']);
Route::apiResource('suppliers', SupplierController::class);
Route::apiResource('raw-material-purchases', RawMaterialPurchaseController::class)
    ->parameters(['raw-material-purchases' => 'rawMaterialPurchase']);

Route::prefix('profile')->middleware('auth:api')->group(function (): void {
    Route::get('/', [ProfileController::class, 'show']);
    Route::post('/password', [ProfileController::class, 'updatePassword']);
    Route::post('/avatar', [ProfileController::class, 'updateAvatar']);
});

Route::prefix('accounting')->controller(AccountingController::class)->group(function () {
    Route::get('bootstrap', 'bootstrap');
    Route::get('catalog/{catalog}', 'catalog');
    Route::post('catalog/{catalog}', 'saveCatalog');
    Route::put('catalog/{catalog}/{id}', 'saveCatalog')->whereNumber('id');
    Route::get('documents/{type}', 'documents');
    Route::post('documents/{type}', 'storeDocument');
    Route::get('document/{id}', 'showDocument')->whereNumber('id');
    Route::post('document/{id}/settle', 'settle')->whereNumber('id');
    Route::get('payments', 'payments');
    Route::post('payments', 'storePayment');
    Route::patch('payments/{id}/status', 'paymentStatus')->whereNumber('id');
    Route::post('adjustments', 'adjust');
    Route::get('sales', 'sales');
    Route::post('sales', 'saveSales');
    Route::get('cash-entries', 'cashEntries');
    Route::post('cash-entries', 'storeCash');
    Route::get('reports/{report}', 'report');
});

Route::prefix('accounting')->controller(\App\Http\Controllers\Api\Accounting\GeneralLedgerController::class)->group(function () {
    Route::get('accounts', 'accounts');
    Route::post('accounts', 'storeAccount');
    Route::get('journals', 'journals');
    Route::post('journals', 'store');
    Route::get('journals/{id}', 'show')->whereNumber('id');
    Route::post('journals/{id}/reverse', 'reverse')->whereNumber('id');
});
