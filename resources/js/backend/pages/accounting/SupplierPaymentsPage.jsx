import React from "react";
import AccountingRecordsPage from "./components/AccountingRecordsPage";

const columns = ["id", "date", "supplier_name", "bill_number", "kind", "amount", "method", "reference", "cheque_date", "cleared_date", "status"];

export default function SupplierPaymentsPage() {
    return <AccountingRecordsPage section="payments" columns={columns} />;
}
