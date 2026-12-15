import React from "react";
import AccountingLayout from "./AccountingLayout";
import AccountingFilters from "./AccountingFilters";
import DataTable from "./DataTable";
import EntryForm from "./EntryForm";
import Field from "./Field";
import useAccounting from "../useAccounting";
import { label, money, names, today, types } from "../accounting";

export default function AccountingRecordsPage({ section, columns: keys }) {
    const state = useAccounting(section);
    const { lookups, data, form, setForm, detail, setDetail, cheque, setCheque,
        busy, loading, page, setPage, save, mutate, download } = state;
    const rows = data?.data || [];
    const action = (row) => (
        <div className="flex gap-1">
            {types[section] && (
                <button
                    className="btn btn-xs btn-outline"
                    onClick={() => setDetail(row)}
                >
                    Details
                </button>
            )}
            {["items", "heads", "sales"].includes(section) && (
                <button
                    className="btn btn-xs"
                    onClick={() => setForm({ section, edit: row })}
                >
                    Edit
                </button>
            )}
            {section === "ious" && row.status === "open" && (
                <button
                    className="btn btn-xs btn-primary"
                    onClick={() => setForm({ section: "settle", edit: row })}
                >
                    Settle
                </button>
            )}
            {section === "payments" && row.status === "pending" && (
                <>
                    <button
                        className="btn btn-xs btn-primary"
                        onClick={() =>
                            setCheque({ ...row, cleared_date: today() })
                        }
                    >
                        Clear
                    </button>
                    <button
                        className="btn btn-xs"
                        disabled={busy}
                        onClick={() =>
                            mutate(
                                `/payments/${row.id}/status`,
                                { status: "cancelled" },
                                "PATCH",
                            )
                        }
                    >
                        Cancel cheque
                    </button>
                </>
            )}
        </div>
    );
    return (
        <AccountingLayout section={section} error={state.error} notice={state.notice} actions={
            <>
                <button className="btn btn-primary btn-sm" disabled={loading} onClick={() => setForm({ section })}>Add record</button>
                {section === "payments" && <button className="btn btn-outline btn-sm" onClick={() => setForm({ section: "adjustments" })}>Adjust advance</button>}
                {section === "ious" && <button className="btn btn-outline btn-sm" disabled={busy || loading} onClick={download}>Export Excel</button>}
            </>
        }>
            <AccountingFilters section={section} state={state} />
            {form && (
                <EntryForm
                    key={`${form.section}-${form.edit?.id || "new"}`}
                    section={form.section}
                    edit={form.edit}
                    lookups={lookups}
                    onSave={save}
                    onClose={() => setForm(null)}
                    busy={busy}
                />
            )}
            {cheque && (
                <form
                    className="flex flex-wrap items-end gap-3 rounded-box bg-base-100 p-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        mutate(
                            `/payments/${cheque.id}/status`,
                            {
                                status: "cleared",
                                cleared_date: cheque.cleared_date,
                            },
                            "PATCH",
                        );
                    }}
                >
                    <p>
                        Clear cheque {cheque.reference} / BDT{" "}
                        {money(cheque.amount)}
                    </p>
                    <Field
                        title="Actual clearance date"
                        type="date"
                        value={cheque.cleared_date}
                        onChange={(v) =>
                            setCheque((c) => ({ ...c, cleared_date: v }))
                        }
                    />
                    <button className="btn btn-primary btn-sm" disabled={busy}>
                        Confirm clearance
                    </button>
                    <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setCheque(null)}
                    >
                        Close
                    </button>
                </form>
            )}
            {detail && (
                <section className="card bg-base-100 shadow-sm">
                    <div className="card-body">
                        <div className="flex justify-between">
                            <h2 className="text-xl font-bold">
                                {detail.number}
                            </h2>
                            <button
                                className="btn btn-xs"
                                onClick={() => setDetail(null)}
                            >
                                Close
                            </button>
                        </div>
                        <p>
                            {detail.date} ·{" "}
                            {detail.supplier_name || detail.recipient} ·{" "}
                            {label(detail.status)} · BDT {money(detail.amount)}
                        </p>
                        {detail.remarks && <p>{detail.remarks}</p>}
                        {detail.type === "iou" &&
                            detail.status === "settled" && (
                                <p>
                                    Settled {detail.settled_date} · Expenses{" "}
                                    {money(detail.expenses)} · Returned{" "}
                                    {money(detail.returned)} · Reimbursement{" "}
                                    {money(detail.reimbursement)}
                                </p>
                            )}
                        <DataTable
                            rows={detail.lines}
                            columns={[
                                "description",
                                "head_name",
                                "quantity",
                                "rate",
                                "amount",
                            ].map((key) => ({ key }))}
                        />
                        {detail.bills && (
                            <p>
                                Linked bills:{" "}
                                {detail.bills.map((b) => b.number).join(", ") ||
                                    "None"}
                            </p>
                        )}
                    </div>
                </section>
            )}
                <section
                    id="accounting-report"
                    className="card bg-base-100 shadow-sm"
                >
                    <div className="card-body">
                        <h2 className="text-lg font-bold">{names[section]}</h2>
                        {loading ? (
                            <p role="status">Loading…</p>
                        ) : (
                            <>
                                <DataTable
                                    rows={rows}
                                    columns={[
                                        ...keys.map((key) => ({
                                            key,
                                            render: (row) =>
                                                [
                                                    "amount",
                                                    "paid",
                                                    "due",
                                                ].includes(key)
                                                    ? money(row[key])
                                                    : [
                                                            "kind",
                                                            "status",
                                                            "group",
                                                            "category",
                                                        ].includes(key)
                                                      ? label(row[key])
                                                      : row[key],
                                        })),
                                        ...(section !== "cash-entries"
                                            ? [
                                                  {
                                                      key: "actions",
                                                      render: action,
                                                  },
                                              ]
                                            : []),
                                    ]}
                                />
                                <div className="mt-3 flex items-center justify-between print:hidden">
                                    <span className="text-sm">
                                        {data?.total || 0} records · Page {page}{" "}
                                        of {data?.last_page || 1}
                                    </span>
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
                                                page >= (data?.last_page || 1)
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
                        )}
                    </div>
                </section>
        </AccountingLayout>
    );
}
