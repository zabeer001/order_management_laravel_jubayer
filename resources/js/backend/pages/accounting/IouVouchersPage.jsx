import React from "react";
import AccountingRecordsPage from "./components/AccountingRecordsPage";

const columns = ["number", "date", "recipient", "amount", "status"];

export default function IouVouchersPage() {
    return <AccountingRecordsPage section="ious" columns={columns} />;
}
