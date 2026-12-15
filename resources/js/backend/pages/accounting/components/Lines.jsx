import React from "react";
import Field from "./Field";
import { blankLine, label, money } from "../accounting";

export default function Lines({ lines, setLines, lookups, expense, allowEmpty = false }) {
    const update = (index, key, value) =>
        setLines(
            lines.map((line, i) =>
                i === index ? { ...line, [key]: value } : line,
            ),
        );
    return (
        <div className="col-span-full space-y-3">
            <h3 className="font-bold">Itemized details</h3>
            {lines.map((line, i) => (
                <div
                    key={i}
                    className="grid gap-2 rounded-box border border-base-300 p-3 md:grid-cols-3 xl:grid-cols-6"
                >
                    <Field
                        title="Item (optional)"
                        required={false}
                        value={line.item_id}
                        onChange={(v) => {
                            const item = lookups.items.find(
                                (item) => String(item.id) === v,
                            );
                            setLines(
                                lines.map((l, n) =>
                                    n === i
                                        ? {
                                              ...l,
                                              item_id: v,
                                              description:
                                                  item?.name || l.description,
                                          }
                                        : l,
                                ),
                            );
                        }}
                        options={lookups.items.map((item) => ({
                            value: item.id,
                            label: `${item.code} — ${item.name} (${item.unit})`,
                        }))}
                    />
                    {expense && (
                        <Field
                            title="Expense head"
                            value={line.head_id}
                            onChange={(v) => update(i, "head_id", v)}
                            options={lookups.heads.map((h) => ({
                                value: h.id,
                                label: `${label(h.group)} / ${h.name}`,
                            }))}
                        />
                    )}
                    <Field
                        title="Description"
                        value={line.description}
                        onChange={(v) => update(i, "description", v)}
                        maxLength={255}
                    />
                    <Field
                        title="Quantity"
                        type="number"
                        min="0.0001"
                        step="0.0001"
                        value={line.quantity}
                        onChange={(v) => update(i, "quantity", v)}
                    />
                    <Field
                        title="Rate (BDT)"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={line.rate}
                        onChange={(v) => update(i, "rate", v)}
                    />
                    <div className="flex items-end justify-between gap-2">
                        <span className="py-3">
                            {money(
                                Math.round(
                                    Number(line.quantity) *
                                        Number(line.rate) *
                                        100,
                                ) / 100,
                            )}
                        </span>
                        <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            disabled={!allowEmpty && lines.length === 1}
                            onClick={() =>
                                setLines(lines.filter((_, n) => n !== i))
                            }
                        >
                            Remove
                        </button>
                    </div>
                </div>
            ))}
            <div className="flex justify-between">
                <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setLines([...lines, blankLine()])}
                >
                    Add line
                </button>
                <strong>
                    Total BDT{" "}
                    {money(
                        lines.reduce(
                            (sum, l) =>
                                sum +
                                Math.round(
                                    Number(l.quantity) * Number(l.rate) * 100,
                                ) /
                                    100,
                            0,
                        ),
                    )}
                </strong>
            </div>
        </div>
    );
}

