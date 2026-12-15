import React from "react";

export default function Field({
    title,
    value,
    onChange,
    options,
    type = "text",
    required = true,
    ...props
}) {
    return (
        <label className="grid gap-1 text-sm">
            <span>{title}</span>
            {options ? (
                <select
                    className="select select-bordered w-full"
                    value={value ?? ""}
                    onChange={(e) => onChange(e.target.value)}
                    required={required}
                    {...props}
                >
                    <option value="">Select…</option>
                    {options.map((o) => (
                        <option key={o.value} value={o.value}>
                            {o.label}
                        </option>
                    ))}
                </select>
            ) : (
                <input
                    className="input input-bordered w-full"
                    type={type}
                    value={value ?? ""}
                    onChange={(e) => onChange(e.target.value)}
                    required={required}
                    {...props}
                />
            )}
        </label>
    );
}

