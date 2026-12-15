import React from "react";
import AccountingLayout from "./components/AccountingLayout";
import useAccounting from "./useAccounting";
import { money } from "./accounting";

export default function AccountingPage() {
    const { lookups, error, loading } = useAccounting("overview");
    return (
        <AccountingLayout section="overview" error={error}>
            {loading ? <p role="status">Loading…</p> : (
                <section className="card bg-base-100">
                    <div className="card-body">
                        <h2 className="text-xl font-bold">
                            Purchases, payables, advances and reporting
                        </h2>
                        <p>
                            Start with suppliers, items and expense heads.
                            Record purchase orders or direct bills, then record
                            payments or apply supplier advances. Issue and
                            settle IOUs with itemized expenses.
                        </p>
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            {[
                                [
                                    "Open bills",
                                    lookups.bills.filter(
                                        (b) => Number(b.due) > 0,
                                    ).length,
                                ],
                                [
                                    "Outstanding bills (BDT)",
                                    money(
                                        lookups.bills.reduce(
                                            (s, b) => s + Number(b.due),
                                            0,
                                        ),
                                    ),
                                ],
                                [
                                    "Available advances (BDT)",
                                    money(
                                        lookups.advances.reduce(
                                            (s, a) => s + Number(a.available),
                                            0,
                                        ),
                                    ),
                                ],
                                ["Suppliers", lookups.suppliers.length],
                            ].map(([title, value]) => (
                                <div
                                    key={title}
                                    className="rounded-box bg-base-200 p-4"
                                >
                                    <p className="text-sm">{title}</p>
                                    <strong className="text-2xl">
                                        {value}
                                    </strong>
                                </div>
                            ))}
                        </div>
                        <p className="text-sm text-base-content/70">
                            Monthly sales feed profit and loss. Cash receipts
                            are recorded separately. Unpaid bills and uncleared
                            cheques do not affect cash flow. Expense heads
                            include the categories supplied in the proposal.
                        </p>
                    </div>
                </section>
            )}
        </AccountingLayout>
    );
}
