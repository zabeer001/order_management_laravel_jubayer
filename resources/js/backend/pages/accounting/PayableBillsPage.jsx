import React from "react";
import AccountingRecordsPage from "./components/AccountingRecordsPage";

const columns = ["number", "date", "supplier_name", "amount", "paid", "due", "status"];

export default function PayableBillsPage() {
    return <AccountingRecordsPage section="bills" columns={columns} />;
}
