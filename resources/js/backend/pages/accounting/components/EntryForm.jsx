import React, { useState } from "react";
import Field from "./Field";
import Lines from "./Lines";
import { blankLine, label, money, names, today, types } from "../accounting";

export default function EntryForm({ section, lookups, edit, onSave, onClose, busy }) {
    const [form, setForm] = useState(
        edit || {
            date: today(),
            year: new Date().getFullYear(),
            month: new Date().getMonth() + 1,
            kind: section === "cash-entries" ? "receipt" : "payment",
            method: "cash",
            direction: "in",
            group: "raw_material",
            returned_amount: "0",
            reimbursement_amount: "0",
            settled_date: today(),
        },
    );
    const [lines, setLines] = useState([blankLine()]);
    const set = (key, value) =>
        setForm((f) => ({
            ...f,
            [key]: value,
            ...(key === "supplier_id" || key === "kind"
                ? { bill_id: "", advance_id: "", purchase_order_id: "" }
                : {}),
        }));
    const field = (key, title, extra = {}) => (
        <Field
            key={key}
            title={title}
            value={form[key]}
            onChange={(v) => set(key, v)}
            {...extra}
        />
    );
    const amount = (key = "amount", title = "Amount (BDT)") =>
        field(key, title, {
            type: "number",
            min: key === "amount" ? (section === "sales" ? "0" : "0.01") : "0",
            step: "0.01",
        });
    const supplierOptions = lookups.suppliers.map((s) => ({
        value: s.id,
        label: s.company_name,
    }));
    const billOptions = lookups.bills
        .filter(
            (b) =>
                String(b.supplier_id) === String(form.supplier_id) &&
                Number(b.due) > 0,
        )
        .map((b) => ({
            value: b.id,
            label: `${b.number} — Due ${money(b.due)}`,
        }));
    const advanceOptions = lookups.advances
        .filter(
            (a) =>
                String(a.supplier_id) === String(form.supplier_id) &&
                Number(a.available) > 0,
        )
        .map((a) => ({
            value: a.id,
            label: `#${a.id} — Available ${money(a.available)}`,
        }));
    const isSettlement = section === "settle";
    const submit = (e) => {
        e.preventDefault();
        const body = Object.fromEntries(
            Object.entries(form).filter(
                ([k, v]) =>
                    v !== "" && !["id", "created_at", "updated_at"].includes(k),
            ),
        );
        if (["purchase-orders", "bills", "settle"].includes(section))
            body.lines = lines.map((l) =>
                Object.fromEntries(
                    Object.entries(l).filter(([, v]) => v !== ""),
                ),
            );
        // Send only fields used by this transaction.
        if (section === "ious") {
            delete body.supplier_id;
            delete body.purchase_order_id;
        }
        if (section === "payments") {
            if (body.kind !== "payment") delete body.bill_id;
            if (body.kind !== "refund") delete body.advance_id;
            if (body.method !== "cheque") delete body.cheque_date;
        }
        onSave(body);
    };
    return (
        <form
            onSubmit={submit}
            className="card border border-base-300 bg-base-100 shadow-sm print:hidden"
        >
            <div className="card-body grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                <h2 className="col-span-full text-xl font-bold">
                    {isSettlement
                        ? `Settle ${edit.number} / Advance BDT ${money(edit.amount)}`
                        : edit
                          ? "Edit record"
                          : `New ${names[section] || "advance adjustment"}`}
                </h2>
                {["items", "heads"].includes(section) && (
                    <>
                        {field("name", "Name", { maxLength: 255 })}
                        {section === "items" ? (
                            <>
                                {field("code", "Code", { maxLength: 100 })}
                                {field("category", "Category")}
                                {field("unit", "Unit")}
                            </>
                        ) : (
                            field("group", "Reporting group", {
                                options: [
                                    "raw_material",
                                    "factory_overhead",
                                    "administration",
                                ].map((v) => ({ value: v, label: label(v) })),
                            })
                        )}
                    </>
                )}
                {types[section] && (
                    <>
                        {field("number", "Document / voucher number")}
                        {field("date", "Date", { type: "date" })}
                        {section === "ious" ? (
                            <>
                                {field("recipient", "Employee / recipient")}
                                {amount()}
                            </>
                        ) : (
                            field("supplier_id", "Supplier", {
                                options: supplierOptions,
                            })
                        )}
                        {section === "bills" &&
                            field(
                                "purchase_order_id",
                                "Purchase order (optional)",
                                {
                                    required: false,
                                    options: lookups.purchase_orders
                                        .filter(
                                            (p) =>
                                                String(p.supplier_id) ===
                                                String(form.supplier_id),
                                        )
                                        .map((p) => ({
                                            value: p.id,
                                            label: p.number,
                                        })),
                                },
                            )}
                        {field("remarks", "Remarks", { required: false })}
                    </>
                )}
                {section === "payments" && (
                    <>
                        {field("kind", "Type", {
                            options: ["payment", "advance", "refund"].map(
                                (v) => ({ value: v, label: label(v) }),
                            ),
                        })}
                        {field("supplier_id", "Supplier", {
                            options: supplierOptions,
                        })}
                        {form.kind === "payment" &&
                            field("bill_id", "Bill", { options: billOptions })}
                        {form.kind === "refund" &&
                            field("advance_id", "Original advance", {
                                options: advanceOptions,
                            })}
                        {field("date", "Payment date", { type: "date" })}
                        {amount()}
                        {field("method", "Method", {
                            options: ["cash", "bank", "mobile", "cheque"].map(
                                (v) => ({ value: v, label: label(v) }),
                            ),
                        })}
                        {field("reference", "Reference / cheque number", {
                            required: form.method === "cheque",
                        })}
                        {form.method === "cheque" &&
                            field("cheque_date", "Cheque date", {
                                type: "date",
                            })}
                        {field("remarks", "Remarks", { required: false })}
                        <p className="col-span-full text-sm text-base-content/70">
                            Cheques remain pending until cleared. Pending
                            amounts reserve the bill balance.
                        </p>
                    </>
                )}
                {section === "adjustments" && (
                    <>
                        {field("supplier_id", "Supplier", {
                            options: supplierOptions,
                        })}
                        {field("advance_id", "Cleared advance", {
                            options: advanceOptions,
                        })}
                        {field("bill_id", "Bill", { options: billOptions })}
                        {field("date", "Adjustment date", { type: "date" })}
                        {amount()}
                    </>
                )}
                {isSettlement && (
                    <>
                        {field("settled_date", "Settlement date", {
                            type: "date",
                        })}
                        {amount("returned_amount", "Cash returned (BDT)")}
                        {amount(
                            "reimbursement_amount",
                            "Additional reimbursement (BDT)",
                        )}
                        <p className="col-span-full text-sm">
                            Enter the actual return or reimbursement. The
                            voucher closes only when all amounts reconcile.
                        </p>
                    </>
                )}
                {["purchase-orders", "bills", "settle"].includes(section) && (
                    <Lines
                        lines={lines}
                        setLines={setLines}
                        lookups={lookups}
                        expense={section !== "purchase-orders"}
                        allowEmpty={isSettlement}
                    />
                )}
                {section === "sales" && (
                    <>
                        {field("year", "Year", {
                            type: "number",
                            min: 2000,
                            max: 2100,
                        })}
                        {field("month", "Month", {
                            type: "number",
                            min: 1,
                            max: 12,
                        })}
                        {field("category", "Product category", {
                            options: ["hook", "wax_yarn", "lock_string"].map(
                                (v) => ({ value: v, label: label(v) }),
                            ),
                        })}
                        {amount()}
                        <p className="col-span-full text-sm">
                            Saving the same month and category updates its sales
                            total.
                        </p>
                    </>
                )}
                {section === "cash-entries" && (
                    <>
                        {field("date", "Date", { type: "date" })}
                        {field("kind", "Type", {
                            options: ["receipt", "opening_balance"].map(
                                (v) => ({ value: v, label: label(v) }),
                            ),
                        })}
                        {field("direction", "Direction", {
                            options: (form.kind === "receipt"
                                ? ["in"]
                                : ["in", "out"]
                            ).map((v) => ({
                                value: v,
                                label:
                                    v === "in"
                                        ? "Inflow / positive balance"
                                        : "Outflow / negative balance",
                            })),
                        })}
                        {amount()}
                        {field("reference", "Reference")}
                        <p className="col-span-full text-sm">
                            Opening balances post against opening equity.
                            Receipts post to Unallocated receipts; use a journal
                            to allocate them to receivables or the appropriate
                            account.
                        </p>
                    </>
                )}
                <div className="col-span-full flex gap-2">
                    <button className="btn btn-primary" disabled={busy}>
                        {busy ? "Saving…" : "Save"}
                    </button>
                    <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={onClose}
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </form>
    );
}

