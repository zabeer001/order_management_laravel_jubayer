import React from "react";
import AccountingRecordsPage from "./components/AccountingRecordsPage";

const columns = ["name", "group"];

export default function ExpenseHeadsPage() {
    return <AccountingRecordsPage section="heads" columns={columns} />;
}
