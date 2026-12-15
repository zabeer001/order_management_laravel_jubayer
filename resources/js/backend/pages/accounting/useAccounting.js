import { useEffect, useState } from "react";
import { getAccessToken } from "@/shared/apiClient";
import { BASE, call, pathFor, today } from "./accounting";

export default function useAccounting(section) {
    const [lookups, setLookups] = useState({
        items: [],
        heads: [],
        suppliers: [],
        purchase_orders: [],
        bills: [],
        advances: [],
    });
    const [filters, setFilters] = useState({
        from: `${today().slice(0, 7)}-01`,
        to: today(),
        year: new Date().getFullYear(),
        supplier_id: "",
        status: "",
        search: "",
        month: "",
    });
    const [applied, setApplied] = useState(filters);
    const [page, setPage] = useState(1);
    const [data, setData] = useState(null);
    const [form, setForm] = useState(null);
    const [detail, setDetail] = useState(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [revision, setRevision] = useState(0);
    const [cheque, setCheque] = useState(null);
    const query = () =>
        new URLSearchParams(
            Object.fromEntries(
                Object.entries({ ...applied, page }).filter(
                    ([, v]) => v !== "",
                ),
            ),
        ).toString();
    useEffect(() => {
        setForm(null);
        setDetail(null);
        setData(null);
        setPage(1);
        setError("");
        setNotice("");
        setFilters((f) => ({ ...f, status: "", search: "", month: "" }));
        setApplied((f) => ({ ...f, status: "", search: "", month: "" }));
    }, [section]);
    useEffect(() => {
        let active = true;
        setLoading(true);
        Promise.all([
            call("/bootstrap"),
            section === "overview"
                ? Promise.resolve(null)
                : call(`${pathFor(section)}?${query()}`),
        ])
            .then(([l, payload]) => {
                if (active) {
                    setLookups(l.data);
                    setData(payload?.data ?? null);
                }
            })
            .catch((err) => {
                if (active) setError(err.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [section, applied, page, revision]);
    const mutate = async (path, body, method = "POST") => {
        setBusy(true);
        setError("");
        setNotice("");
        try {
            await call(path, { method, body });
            setForm(null);
            setCheque(null);
            setDetail(null);
            setNotice("Saved successfully.");
            setRevision((n) => n + 1);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };
    const save = (body) => {
        const current = form.section;
        const path =
            current === "settle"
                ? `/document/${form.edit.id}/settle`
                : current === "adjustments"
                  ? "/adjustments"
                  : `${pathFor(current)}${form.edit?.id && ["items", "heads"].includes(current) ? `/${form.edit.id}` : ""}`;
        return mutate(
            path,
            body,
            form.edit?.id && ["items", "heads"].includes(current)
                ? "PUT"
                : "POST",
        );
    };
    const download = async () => {
        setBusy(true);
        setError("");
        try {
            const response = await fetch(
                `${BASE}${pathFor(section)}?${query()}&export=1`,
                {
                    headers: {
                        Authorization: `Bearer ${getAccessToken()}`,
                        Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    },
                },
            );
            if (!response.ok)
                throw new Error(
                    "Export failed. Check your filters and try again.",
                );
            const url = URL.createObjectURL(await response.blob());
            const a = document.createElement("a");
            a.href = url;
            a.download = `${section}.xlsx`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };
    return {
        lookups, filters, setFilters, setApplied, page, setPage,
        data, form, setForm, detail, setDetail, error, setError,
        notice, loading, busy, cheque, setCheque, mutate, save, download,
    };
}
