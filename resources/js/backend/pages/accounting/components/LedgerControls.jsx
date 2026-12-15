import React, { useState } from "react";
import { blankLine, money, title, today } from "../ledger";

export function Input({
    name,
    label,
    value,
    set,
    type = "text",
    required = true,
    children,
    ...props
}) {
    return (
        <label className="grid min-w-0 gap-1 text-sm">
            <span>{label}</span>
            {children ? (
                <select
                    className="select select-bordered w-full"
                    value={value}
                    onChange={(e) => set(name, e.target.value)}
                    required={required}
                    {...props}
                >
                    <option value="">All / select</option>
                    {children}
                </select>
            ) : (
                <input
                    className="input input-bordered w-full"
                    type={type}
                    value={value}
                    onChange={(e) => set(name, e.target.value)}
                    required={required}
                    {...props}
                />
            )}
        </label>
    );
}

export function Table({ columns, rows }) {
    return (
        <div className="overflow-x-auto">
            <table className="table table-zebra table-sm">
                <thead>
                    <tr>
                        {columns.map((c) => (
                            <th key={c.key}>{c.label || title(c.key)}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r, i) => (
                        <tr key={r.id ?? i}>
                            {columns.map((c) => (
                                <td key={c.key}>
                                    {c.render ? c.render(r) : (r[c.key] ?? "—")}
                                </td>
                            ))}
                        </tr>
                    ))}
                    {!rows.length && (
                        <tr>
                            <td
                                colSpan={columns.length}
                                className="py-8 text-center"
                            >
                                No entries for this period.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

export function JournalForm({ accounts, suppliers, busy, save, cancel }) {
    const [form, setForm] = useState({
        date: today(),
        reference: "",
        description: "",
    });
    const [lines, setLines] = useState([blankLine(), blankLine()]);
    const set = (name, value) => setForm((f) => ({ ...f, [name]: value }));
    const update = (i, key, value) =>
        setLines((ls) =>
            ls.map((l, n) => (n === i ? { ...l, [key]: value } : l)),
        );
    const debit = lines.reduce(
        (s, l) => s + Math.round(Number(l.debit || 0) * 100),
        0,
    );
    const credit = lines.reduce(
        (s, l) => s + Math.round(Number(l.credit || 0) * 100),
        0,
    );
    return (
        <form
            className="card bg-base-100 shadow-sm print:hidden"
            onSubmit={(e) => {
                e.preventDefault();
                save({
                    ...form,
                    lines: lines.map((l) => ({
                        ...l,
                        supplier_id: l.supplier_id || null,
                    })),
                });
            }}
        >
            <div className="card-body space-y-4">
                <h2 className="text-xl font-bold">Post journal voucher</h2>
                <div className="grid gap-3 md:grid-cols-3">
                    <Input
                        name="date"
                        label="Posting date"
                        type="date"
                        value={form.date}
                        set={set}
                        max={today()}
                    />
                    <Input
                        name="reference"
                        label="Voucher reference"
                        value={form.reference}
                        set={set}
                        maxLength={255}
                    />
                    <Input
                        name="description"
                        label="Narration / reason"
                        value={form.description}
                        set={set}
                        maxLength={5000}
                    />
                </div>
                {lines.map((l, i) => (
                    <div
                        key={i}
                        className="grid gap-2 rounded-box border border-base-300 p-3 md:grid-cols-3 xl:grid-cols-6"
                    >
                        <Input
                            name="account_id"
                            label="Account"
                            value={l.account_id}
                            set={(k, v) => update(i, k, v)}
                        >
                            {accounts.map((a) => (
                                <option value={a.id} key={a.id}>
                                    {a.code} · {a.name}
                                </option>
                            ))}
                        </Input>
                        <Input
                            name="supplier_id"
                            label="Supplier (optional)"
                            value={l.supplier_id}
                            required={false}
                            set={(k, v) => update(i, k, v)}
                        >
                            {suppliers.map((s) => (
                                <option value={s.id} key={s.id}>
                                    {s.company_name}
                                </option>
                            ))}
                        </Input>
                        <Input
                            name="description"
                            label="Line description"
                            value={l.description}
                            required={false}
                            set={(k, v) => update(i, k, v)}
                        />
                        <Input
                            name="debit"
                            label="Debit (BDT)"
                            type="number"
                            min="0"
                            max="999999999.99"
                            step="0.01"
                            value={l.debit}
                            set={(k, v) => update(i, k, v)}
                        />
                        <Input
                            name="credit"
                            label="Credit (BDT)"
                            type="number"
                            min="0"
                            max="999999999.99"
                            step="0.01"
                            value={l.credit}
                            set={(k, v) => update(i, k, v)}
                        />
                        <button
                            type="button"
                            className="btn btn-ghost self-end"
                            disabled={lines.length <= 2}
                            onClick={() =>
                                setLines((ls) => ls.filter((_, n) => n !== i))
                            }
                        >
                            Remove
                        </button>
                    </div>
                ))}
                <div className="flex flex-wrap justify-between gap-3">
                    <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setLines((ls) => [...ls, blankLine()])}
                    >
                        Add line
                    </button>
                    <p className="font-bold">
                        Debits {money(debit / 100)} · Credits{" "}
                        {money(credit / 100)} · Difference{" "}
                        {money((debit - credit) / 100)}
                    </p>
                </div>
                <p className="text-sm text-base-content/60">
                    Posted vouchers keep their history. Correct a manual voucher
                    by reversing it and posting a replacement. Use the source
                    forms for bills, payments, IOUs and sales to keep their
                    balances in sync.
                </p>
                <div className="flex gap-2">
                    <button
                        className="btn btn-primary"
                        disabled={busy || debit !== credit || debit === 0}
                    >
                        {busy ? "Posting…" : "Post balanced voucher"}
                    </button>
                    <button
                        className="btn btn-ghost"
                        type="button"
                        onClick={cancel}
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </form>
    );
}

export function AccountForm({ save, busy, cancel }) {
    const [form, setForm] = useState({
        code: "",
        name: "",
        type: "asset",
        reporting_group: "administration",
        is_cash: false,
    });
    const set = (name, value) =>
        setForm((f) => ({
            ...f,
            [name]: value,
            ...(name === "type" && value !== "asset" ? { is_cash: false } : {}),
        }));
    return (
        <form
            className="card bg-base-100 print:hidden"
            onSubmit={(e) => {
                e.preventDefault();
                save(form);
            }}
        >
            <div className="card-body grid gap-3 md:grid-cols-3">
                <h2 className="col-span-full text-xl font-bold">
                    New ledger account
                </h2>
                <Input
                    name="code"
                    label="Account code"
                    value={form.code}
                    set={set}
                    maxLength={40}
                />
                <Input
                    name="name"
                    label="Account name"
                    value={form.name}
                    set={set}
                    maxLength={255}
                />
                <Input
                    name="type"
                    label="Account type"
                    value={form.type}
                    set={set}
                >
                    {["asset", "liability", "equity", "revenue", "expense"].map(
                        (t) => (
                            <option key={t} value={t}>
                                {title(t)}
                            </option>
                        ),
                    )}
                </Input>
                {form.type === "expense" && (
                    <Input
                        name="reporting_group"
                        label="P&L group"
                        value={form.reporting_group}
                        set={set}
                    >
                        {[
                            "raw_material",
                            "factory_overhead",
                            "administration",
                        ].map((t) => (
                            <option key={t} value={t}>
                                {title(t)}
                            </option>
                        ))}
                    </Input>
                )}
                {form.type === "asset" && (
                    <label className="flex items-center gap-3">
                        <input
                            type="checkbox"
                            className="checkbox"
                            checked={form.is_cash}
                            onChange={(e) => set("is_cash", e.target.checked)}
                        />
                        Cash / bank account (include in cash flow)
                    </label>
                )}
                <div className="col-span-full flex gap-2">
                    <button className="btn btn-primary" disabled={busy}>
                        Create account
                    </button>
                    <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={cancel}
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </form>
    );
}

