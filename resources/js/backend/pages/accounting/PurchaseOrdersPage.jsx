import React from "react";
import AccountingRecordsPage from "./components/AccountingRecordsPage";

const columns = ["number", "date", "supplier_name", "amount", "status"];

export default function PurchaseOrdersPage() {
    return <AccountingRecordsPage section="purchase-orders" columns={columns} />;
}
