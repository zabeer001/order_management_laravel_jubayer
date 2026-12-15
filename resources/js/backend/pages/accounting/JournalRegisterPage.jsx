import React from "react";
import Link from "@/shared/CachedLink";
import LedgerPageLayout from "./components/LedgerPageLayout";
import { Table } from "./components/LedgerControls";
import useLedgerPage from "./useLedgerPage";
import { ledgerLink, money, numberColumn, title } from "./ledger";

export default function JournalRegisterPage() {
    const state = useLedgerPage("/journals", "journals");
    const { data, page, setPage } = state;
    const rows = data?.data || [];
    const journalButton = (r) => (
        <button
            className="btn btn-xs btn-outline print:hidden"
            onClick={() => state.show(r.journal_id ?? r.id)}
        >
            JV-{r.journal_id ?? r.id}
        </button>
    );
    return (
        <LedgerPageLayout state={state} pageTitle="Journal Register"
            description="Review journal vouchers and their posting history." exportable={false}>
                                <>
                                    <Table
                                        rows={rows}
                                        columns={[
                                            {
                                                key: "journal",
                                                render: journalButton,
                                            },
                                            { key: "date" },
                                            { key: "reference" },
                                            { key: "description" },
                                            {
                                                key: "source_type",
                                                render: (r) =>
                                                    title(r.source_type),
                                            },
                                            numberColumn("total_debit"),
                                            numberColumn("total_credit"),
                                            {
                                                key: "history",
                                                render: (r) =>
                                                    r.reversed_by
                                                        ? `Reversed by JV-${r.reversed_by}`
                                                        : r.reversal_of
                                                          ? `Reverses JV-${r.reversal_of}`
                                                          : "Posted",
                                            },
                                        ]}
                                    />
                                    <div className="mt-3 flex justify-between print:hidden">
                                        <span>{data?.total || 0} vouchers</span>
                                        <div className="join">
                                            <button
                                                className="btn btn-sm join-item"
                                                disabled={page <= 1}
                                                onClick={() =>
                                                    setPage((n) => n - 1)
                                                }
                                            >
                                                Previous
                                            </button>
                                            <button
                                                className="btn btn-sm join-item"
                                                disabled={
                                                    page >=
                                                    (data?.last_page || 1)
                                                }
                                                onClick={() =>
                                                    setPage((n) => n + 1)
                                                }
                                            >
                                                Next
                                            </button>
                                        </div>
                                    </div>
                                </>
        </LedgerPageLayout>
    );
}
