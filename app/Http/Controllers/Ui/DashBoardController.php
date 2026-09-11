<?php

namespace App\Http\Controllers\Ui;

use App\Http\Controllers\Controller;
use Inertia\Inertia;
use Inertia\Response;

class DashBoardController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('backend/pages/order/orderIndex/OrderIndexPage');
    }

    public function users(): Response
    {
        return Inertia::render('backend/pages/users/UsersPage');
    }

    public function userCreate(): Response
    {
        return Inertia::render('backend/pages/users/CreateUserPage');
    }

    public function userShow(int $user): Response
    {
        return Inertia::render('backend/pages/users/ShowUserPage', [
            'userId' => $user,
        ]);
    }

    public function userEdit(int $user): Response
    {
        return Inertia::render('backend/pages/users/EditUserPage', [
            'userId' => $user,
        ]);
    }

    public function dashboard(): Response
    {
       return Inertia::render('backend/pages/dashboard/DashBoardPage');
    }

    public function customers(): Response
    {
        return Inertia::render('backend/pages/customers/CustomersPage');
    }

    public function customerCreate(): Response
    {
        return Inertia::render('backend/pages/customers/CreateCustomerPage');
    }

    public function customerShow(int $customer): Response
    {
        return Inertia::render('backend/pages/customers/ShowCustomerPage', [
            'customerId' => $customer,
        ]);
    }

    public function customerEdit(int $customer): Response
    {
        return Inertia::render('backend/pages/customers/EditCustomerPage', [
            'customerId' => $customer,
        ]);
    }

    public function items(): Response
    {
        return Inertia::render('backend/pages/items/ItemsPage');
    }

    public function itemCreate(): Response
    {
        return Inertia::render('backend/pages/items/CreateItemPage');
    }

    public function itemShow(int $item): Response
    {
        return Inertia::render('backend/pages/items/ShowItemPage', [
            'itemId' => $item,
        ]);
    }

    public function itemEdit(int $item): Response
    {
        return Inertia::render('backend/pages/items/EditItemPage', [
            'itemId' => $item,
        ]);
    }

    public function proformaInvoices(): Response
    {
        return Inertia::render('backend/pages/proformaInvoices/ProformaInvoicesPage');
    }

    public function proformaInvoiceCreate(): Response
    {
        return Inertia::render('backend/pages/proformaInvoices/CreateProformaInvoicePage');
    }

    public function proformaInvoiceShow(int $proformaInvoice): Response
    {
        return Inertia::render('backend/pages/proformaInvoices/ShowProformaInvoicePage', [
            'proformaInvoiceId' => $proformaInvoice,
        ]);
    }

    public function proformaInvoiceEdit(int $proformaInvoice): Response
    {
        return Inertia::render('backend/pages/proformaInvoices/EditProformaInvoicePage', [
            'proformaInvoiceId' => $proformaInvoice,
        ]);
    }

    public function order(): Response
    {
        return Inertia::render('backend/pages/order/orderIndex/OrderIndexPage');
    }

    public function orderCreate(): Response
    {
        return Inertia::render('backend/pages/order/orderCreate/OrderCreatePage');
    }

    public function orderShow(int $order): Response
    {
        return Inertia::render('backend/pages/order/orderShow/OrderShowPage', [
            'orderId' => $order,
        ]);
    }

    public function orderEdit(int $order): Response
    {
        return Inertia::render('backend/pages/order/orderEdit/OrderEditPage', [
            'orderId' => $order,
        ]);
    }

    public function productionOrder(): Response
    {
        return Inertia::render('backend/pages/productionOrder/ProductionOrderPage');
    }

    public function deliveryChallan(): Response
    {
        return Inertia::render('backend/pages/deliveryChallan/DeliveryChallanPage');
    }

    public function deliveryChallanCreate(): Response
    {
        return Inertia::render('backend/pages/deliveryChallan/CreateDeliveryChallanPage');
    }

    public function deliveryChallanShow(int $deliveryChallan): Response
    {
        return Inertia::render('backend/pages/deliveryChallan/ShowDeliveryChallanPage', [
            'deliveryChallanId' => $deliveryChallan,
        ]);
    }

    public function deliveryChallanEdit(int $deliveryChallan): Response
    {
        return Inertia::render('backend/pages/deliveryChallan/EditDeliveryChallanPage', [
            'deliveryChallanId' => $deliveryChallan,
        ]);
    }

    public function payments(): Response
    {
        return Inertia::render('backend/pages/payment/PaymentPage');
    }

    public function rawMaterials(): Response
    {
        return Inertia::render('backend/pages/rawMaterials/RawMaterialsPage');
    }

    public function rawMaterialCreate(): Response
    {
        return Inertia::render('backend/pages/rawMaterials/CreateRawMaterialPage');
    }

    public function rawMaterialShow(int $rawMaterial): Response
    {
        return Inertia::render('backend/pages/rawMaterials/ShowRawMaterialPage', [
            'rawMaterialId' => $rawMaterial,
        ]);
    }

    public function rawMaterialEdit(int $rawMaterial): Response
    {
        return Inertia::render('backend/pages/rawMaterials/EditRawMaterialPage', [
            'rawMaterialId' => $rawMaterial,
        ]);
    }

    public function suppliers(): Response
    {
        return Inertia::render('backend/pages/suppliers/SuppliersPage');
    }

    public function supplierCreate(): Response
    {
        return Inertia::render('backend/pages/suppliers/CreateSupplierPage');
    }

    public function supplierShow(int $supplier): Response
    {
        return Inertia::render('backend/pages/suppliers/ShowSupplierPage', [
            'supplierId' => $supplier,
        ]);
    }

    public function supplierEdit(int $supplier): Response
    {
        return Inertia::render('backend/pages/suppliers/EditSupplierPage', [
            'supplierId' => $supplier,
        ]);
    }

    public function rawMaterialPurchases(): Response
    {
        return Inertia::render('backend/pages/rawMaterials/RawMaterialPurchasesPage');
    }

    public function rawMaterialPurchaseCreate(): Response
    {
        return Inertia::render('backend/pages/rawMaterials/CreateRawMaterialPurchasePage');
    }

    public function rawMaterialPurchaseShow(int $rawMaterialPurchase): Response
    {
        return Inertia::render('backend/pages/rawMaterials/ShowRawMaterialPurchasePage', [
            'rawMaterialPurchaseId' => $rawMaterialPurchase,
        ]);
    }

    public function rawMaterialPurchaseEdit(int $rawMaterialPurchase): Response
    {
        return Inertia::render('backend/pages/rawMaterials/EditRawMaterialPurchasePage', [
            'rawMaterialPurchaseId' => $rawMaterialPurchase,
        ]);
    }

    public function paymentCreate(): Response
    {
        return Inertia::render('backend/pages/payment/CreatePaymentPage');
    }

    public function paymentShow(int $payment): Response
    {
        return Inertia::render('backend/pages/payment/ShowPaymentPage', [
            'paymentId' => $payment,
        ]);
    }

    public function paymentEdit(int $payment): Response
    {
        return Inertia::render('backend/pages/payment/EditPaymentPage', [
            'paymentId' => $payment,
        ]);
    }

    public function invoice(): Response
    {
        return Inertia::render('backend/pages/invoice/InvoicePage');
    }

    public function invoiceCreate(): Response
    {
        return Inertia::render('backend/pages/invoice/CreateInvoicePage');
    }

    public function invoiceShow(int $invoice): Response
    {
        return Inertia::render('backend/pages/invoice/ShowInvoicePage', [
            'invoiceId' => $invoice,
        ]);
    }

    public function invoiceEdit(int $invoice): Response
    {
        return Inertia::render('backend/pages/invoice/EditInvoicePage', [
            'invoiceId' => $invoice,
        ]);
    }

    public function settings(): Response
    {
        return Inertia::render('backend/pages/settings/SettingsPage');
    }

    public function unauthorized(): Response
    {
        return Inertia::render('backend/pages/unauthorized/UnauthorizedPage');
    }
}
