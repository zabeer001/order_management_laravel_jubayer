import React from "react";
import { Head } from "@inertiajs/react";
import Link from "@/shared/CachedLink";
import { Input, Table, JournalForm, AccountForm } from "./LedgerControls";
import { numberColumn, title, today } from "../ledger";

export default function LedgerPageLayout({
    state, pageTitle, reportTitle = pageTitle, description,
    accountFilters = false, exportable = true, children,
}) {
    const { filters, setFilters, applied, setApplied, accounts, suppliers,
        setPage, loading, busy, error, notice, form, setForm, journal,
        setJournal, reverse, setReverse, mutate, exportExcel } = state;
    return (
        <div className="mx-auto max-w-[1600px] space-y-5">
            <Head title={pageTitle} />
            <style>{`@media print { body * { visibility: hidden; } #general-ledger-report, #general-ledger-report * { visibility: visible; } #general-ledger-report { position: absolute; left: 0; top: 0; width: 100%; color: black; background: white; } #general-ledger-report .overflow-x-auto { overflow: visible; } @page { size: landscape; margin: 10mm; } }`}</style>
            <section className="card bg-base-100 shadow-sm print:hidden">
                <div className="card-body">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <p className="text-xs uppercase tracking-widest text-base-content/60">
                                Accounting & Expenses
                            </p>
                            <h1 className="text-3xl font-bold">
                                {pageTitle}
                            </h1>
                            <p className="mt-2 text-sm text-base-content/70">
                                {description}
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Link
                                href="/dashboard/accounting/overview"
                                className="btn btn-ghost btn-sm"
                            >
                                Accounting home
                            </Link>
                            <button
                                className="btn btn-primary btn-sm"
                                disabled={loading}
                                onClick={() => setForm("journal")}
                            >
                                New journal voucher
                            </button>
                            <button
                                className="btn btn-outline btn-sm"
                                onClick={() => setForm("account")}
                            >
                                New account
                            </button>
                        </div>
                    </div>
                </div>
            </section>
            {error && (
                <div className="alert alert-error print:hidden" role="alert">
                    {error}
                </div>
            )}
            {notice && (
                <div className="alert alert-success print:hidden" role="status">
                    {notice}
                </div>
            )}
            <form
                className="flex flex-wrap items-end gap-3 rounded-box bg-base-100 p-4 print:hidden"
                onSubmit={(e) => {
                    e.preventDefault();
                    setApplied({ ...filters });
                    setPage(1);
                }}
            >
                <Input
                    name="from"
                    label="From"
                    type="date"
                    value={filters.from}
                    set={(k, v) => setFilters((f) => ({ ...f, [k]: v }))}
                />
                <Input
                    name="to"
                    label="To"
                    type="date"
                    value={filters.to}
                    set={(k, v) => setFilters((f) => ({ ...f, [k]: v }))}
                />
                {accountFilters && (
                    <>
                        <Input
                            name="account_id"
                            label="Account"
                            value={filters.account_id}
                            required={false}
                            set={(k, v) =>
                                setFilters((f) => ({ ...f, [k]: v }))
                            }
                        >
                            {accounts.map((a) => (
                                <option key={a.id} value={a.id}>
                                    {a.code} · {a.name}
                                </option>
                            ))}
                        </Input>
                        <Input
                            name="supplier_id"
                            label="Supplier (optional)"
                            value={filters.supplier_id}
                            required={false}
                            set={(k, v) =>
                                setFilters((f) => ({ ...f, [k]: v }))
                            }
                        >
                            {suppliers.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.company_name}
                                </option>
                            ))}
                        </Input>
                    </>
                )}
                <button className="btn btn-sm" disabled={loading}>
                    Apply filters
                </button>
                {exportable && (
                    <>
                        <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={loading || busy}
                            onClick={exportExcel}
                        >
                            Excel
                        </button>
                        <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={loading}
                            onClick={() => window.print()}
                        >
                            Print
                        </button>
                    </>
                )}
            </form>
            {form === "journal" && (
                <JournalForm
                    accounts={accounts}
                    suppliers={suppliers}
                    busy={busy}
                    cancel={() => setForm(null)}
                    save={(body) => mutate("/journals", body)}
                />
            )}
            {form === "account" && (
                <AccountForm
                    busy={busy}
                    cancel={() => setForm(null)}
                    save={(body) => mutate("/accounts", body)}
                />
            )}
            {journal && (
                <section className="card bg-base-100 shadow-sm print:hidden">
                    <div className="card-body">
                        <div className="flex justify-between">
                            <h2 className="text-xl font-bold">
                                JV-{journal.id} · {journal.reference}
                            </h2>
                            <button
                                className="btn btn-xs"
                                onClick={() => setJournal(null)}
                            >
                                Close
                            </button>
                        </div>
                        <p>
                            {journal.date} · {title(journal.source_type)}
                            {journal.source_id ? ` #${journal.source_id}` : ""}
                        </p>
                        <p>{journal.description}</p>
                        <p className="text-xs text-base-content/60">
                            Recorded {journal.created_at}
                            {journal.reversal_of
                                ? ` · Reverses JV-${journal.reversal_of}`
                                : ""}
                            {journal.reversed_by
                                ? ` · Reversed by JV-${journal.reversed_by}`
                                : ""}
                        </p>
                        <Table
                            rows={journal.lines}
                            columns={[
                                { key: "code" },
                                { key: "account" },
                                { key: "supplier" },
                                { key: "description" },
                                numberColumn("debit"),
                                numberColumn("credit"),
                            ]}
                        />
                        {journal.source_type === "manual" &&
                            !journal.reversed_by && (
                                <button
                                    className="btn btn-warning btn-sm w-fit"
                                    onClick={() =>
                                        setReverse({
                                            id: journal.id,
                                            date: today(),
                                            reason: "",
                                        })
                                    }
                                >
                                    Reverse voucher
                                </button>
                            )}
                    </div>
                </section>
            )}
            {reverse && (
                <form
                    className="flex flex-wrap items-end gap-3 rounded-box bg-base-100 p-4 print:hidden"
                    onSubmit={(e) => {
                        e.preventDefault();
                        mutate(`/journals/${reverse.id}/reverse`, {
                            date: reverse.date,
                            reason: reverse.reason,
                        });
                    }}
                >
                    <p>Reverse JV-{reverse.id}</p>
                    <Input
                        name="date"
                        label="Reversal date"
                        type="date"
                        value={reverse.date}
                        set={(k, v) => setReverse((r) => ({ ...r, [k]: v }))}
                    />
                    <Input
                        name="reason"
                        label="Reason"
                        value={reverse.reason}
                        set={(k, v) => setReverse((r) => ({ ...r, [k]: v }))}
                        maxLength={2000}
                    />
                    <button className="btn btn-warning btn-sm" disabled={busy}>
                        Post reversal
                    </button>
                    <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setReverse(null)}
                    >
                        Cancel
                    </button>
                </form>
            )}
            <section id="general-ledger-report" className="card bg-base-100 shadow-sm">
                <div className="card-body">
                    <h2 className="text-xl font-bold">{reportTitle}</h2>
                    <p className="text-sm">{applied.from} to {applied.to} · BDT</p>
                    {loading ? <p role="status">Loading…</p> : children}
                </div>
            </section>
        </div>
    );
}
