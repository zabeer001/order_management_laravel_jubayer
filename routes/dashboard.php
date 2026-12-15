<?php

use App\Http\Controllers\Ui\DashBoardController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/users', [DashBoardController::class, 'users']);
Route::get('/users/create', [DashBoardController::class, 'userCreate']);
Route::get('/users/{user}', [DashBoardController::class, 'userShow'])->whereNumber('user');
Route::get('/users/{user}/edit', [DashBoardController::class, 'userEdit'])->whereNumber('user');
Route::get('/users/{user}/collections', [DashBoardController::class, 'userCollections'])->whereNumber('user');
Route::get('/invoice', [DashBoardController::class, 'invoice']);
Route::get('/invoice/create', [DashBoardController::class, 'invoiceCreate']);
Route::get('/invoice/{invoice}', [DashBoardController::class, 'invoiceShow'])->whereNumber('invoice');
Route::get('/invoice/{invoice}/edit', [DashBoardController::class, 'invoiceEdit'])->whereNumber('invoice');
Route::get('/settings', [DashBoardController::class, 'settings']);

Route::get('/customers', [DashBoardController::class, 'customers']);
Route::get('/customers/create', [DashBoardController::class, 'customerCreate']);
Route::get('/customers/{customer}', [DashBoardController::class, 'customerShow'])->whereNumber('customer');
Route::get('/customers/{customer}/edit', [DashBoardController::class, 'customerEdit'])->whereNumber('customer');

Route::get('/items', [DashBoardController::class, 'items']);
Route::get('/items/create', [DashBoardController::class, 'itemCreate']);
Route::get('/items/{item}', [DashBoardController::class, 'itemShow'])->whereNumber('item');
Route::get('/items/{item}/edit', [DashBoardController::class, 'itemEdit'])->whereNumber('item');

Route::get('/proforma-invoices', [DashBoardController::class, 'proformaInvoices']);
Route::get('/proforma-invoices/create', [DashBoardController::class, 'proformaInvoiceCreate']);
Route::get('/proforma-invoices/{proformaInvoice}', [DashBoardController::class, 'proformaInvoiceShow'])->whereNumber('proformaInvoice');
Route::get('/proforma-invoices/{proformaInvoice}/edit', [DashBoardController::class, 'proformaInvoiceEdit'])->whereNumber('proformaInvoice');

Route::get('/delivery-challan', [DashBoardController::class, 'deliveryChallan']);
Route::get('/delivery-challan/create', [DashBoardController::class, 'deliveryChallanCreate']);
Route::get('/delivery-challan/{deliveryChallan}', [DashBoardController::class, 'deliveryChallanShow'])->whereNumber('deliveryChallan');
Route::get('/delivery-challan/{deliveryChallan}/edit', [DashBoardController::class, 'deliveryChallanEdit'])->whereNumber('deliveryChallan');

Route::get('/payments', [DashBoardController::class, 'payments']);
Route::get('/payments/create', [DashBoardController::class, 'paymentCreate']);
Route::get('/payments/{payment}', [DashBoardController::class, 'paymentShow'])->whereNumber('payment');
Route::get('/payments/{payment}/edit', [DashBoardController::class, 'paymentEdit'])->whereNumber('payment');

Route::get('/raw-materials', [DashBoardController::class, 'rawMaterials']);
Route::get('/raw-materials/create', [DashBoardController::class, 'rawMaterialCreate']);
Route::get('/raw-materials/{rawMaterial}', [DashBoardController::class, 'rawMaterialShow'])->whereNumber('rawMaterial');
Route::get('/raw-materials/{rawMaterial}/edit', [DashBoardController::class, 'rawMaterialEdit'])->whereNumber('rawMaterial');
Route::get('/suppliers', [DashBoardController::class, 'suppliers']);
Route::get('/suppliers/create', [DashBoardController::class, 'supplierCreate']);
Route::get('/suppliers/{supplier}', [DashBoardController::class, 'supplierShow'])->whereNumber('supplier');
Route::get('/suppliers/{supplier}/edit', [DashBoardController::class, 'supplierEdit'])->whereNumber('supplier');
Route::get('/raw-material-purchases', [DashBoardController::class, 'rawMaterialPurchases']);
Route::get('/raw-material-purchases/create', [DashBoardController::class, 'rawMaterialPurchaseCreate']);
Route::get('/raw-material-purchases/{rawMaterialPurchase}', [DashBoardController::class, 'rawMaterialPurchaseShow'])->whereNumber('rawMaterialPurchase');
Route::get('/raw-material-purchases/{rawMaterialPurchase}/edit', [DashBoardController::class, 'rawMaterialPurchaseEdit'])->whereNumber('rawMaterialPurchase');
Route::get('/raw-material-allocations', [DashBoardController::class, 'rawMaterialAllocations']);
Route::get('/raw-material-allocations/create', [DashBoardController::class, 'rawMaterialAllocationCreate']);
Route::get('/raw-material-allocations/{rawMaterialAllocation}', [DashBoardController::class, 'rawMaterialAllocationShow'])->whereNumber('rawMaterialAllocation');
Route::get('/raw-material-allocations/{rawMaterialAllocation}/edit', [DashBoardController::class, 'rawMaterialAllocationEdit'])->whereNumber('rawMaterialAllocation');
Route::get('/raw-material-stock', [DashBoardController::class, 'rawMaterialStock']);
Route::get('/order', [DashBoardController::class, 'order']);
Route::get('/order/create', [DashBoardController::class, 'orderCreate']);
Route::get('/order/{order}', [DashBoardController::class, 'orderShow'])->whereNumber('order');
Route::get('/order/{order}/edit', [DashBoardController::class, 'orderEdit'])->whereNumber('order');
Route::get('/', [DashBoardController::class, 'dashboard']);

Route::get('/accounting/{section?}', function (string $section = 'overview') {
    $pages = [
        'overview' => 'AccountingPage',
        'items' => 'AccountingItemsPage',
        'heads' => 'ExpenseHeadsPage',
        'purchase-orders' => 'PurchaseOrdersPage',
        'bills' => 'PayableBillsPage',
        'payments' => 'SupplierPaymentsPage',
        'ious' => 'IouVouchersPage',
        'sales' => 'MonthlySalesPage',
        'cash-entries' => 'CashEntriesPage',
        'ledger' => 'GeneralLedgerPage',
        'journals' => 'JournalRegisterPage',
        'trial-balance' => 'TrialBalancePage',
        'accounts' => 'ChartOfAccountsPage',
        'supplier-ledger' => 'SupplierLedgerPage',
        'profit-loss' => 'ProfitLossPage',
        'cash-flow' => 'CashFlowPage',
    ];

    abort_unless(isset($pages[$section]), 404);

    return Inertia::render('backend/pages/accounting/'.$pages[$section]);
});
