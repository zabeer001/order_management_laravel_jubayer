import { useEffect, useState } from "react";
import { getAccessToken } from "@/shared/apiClient";
import { api, today } from "./ledger";

export default function useLedgerPage(endpoint, filename) {
    const [filters, setFilters] = useState(() => {
        const query = new URLSearchParams(window.location.search);
        return {
            from: query.get("from") || `${today().slice(0, 7)}-01`,
            to: query.get("to") || today(),
            account_id: query.get("account_id") || "",
            supplier_id: query.get("supplier_id") || "",
        };
    });
    const [applied, setApplied] = useState(filters);
    const [accounts, setAccounts] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [data, setData] = useState(null);
    const [page, setPage] = useState(1);
    const [revision, setRevision] = useState(0);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [form, setForm] = useState(null);
    const [journal, setJournal] = useState(null);
    const [reverse, setReverse] = useState(null);
    const params = () =>
        new URLSearchParams(
            Object.fromEntries(
                Object.entries({ ...applied, page }).filter(
                    ([, v]) => v !== "",
                ),
            ),
        ).toString();
    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");
        Promise.all([
            api("/accounts"),
            api("/bootstrap"),
            api(`${endpoint}?${params()}`),
        ])
            .then(([a, b, d]) => {
                if (active) {
                    setAccounts(a.data);
                    setSuppliers(b.data.suppliers);
                    setData(d.data);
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
    }, [endpoint, applied, page, revision]);
    const mutate = async (path, body) => {
        setBusy(true);
        setError("");
        setNotice("");
        try {
            await api(path, { method: "POST", body });
            setForm(null);
            setReverse(null);
            setJournal(null);
            setNotice("Posted successfully.");
            setRevision((n) => n + 1);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };
    const show = async (id) => {
        setError("");
        try {
            const result = await api(`/journals/${id}`);
            setJournal(result.data);
        } catch (err) {
            setError(err.message);
        }
    };
    const exportExcel = async () => {
        setBusy(true);
        setError("");
        try {
            const res = await fetch(
                `/api/accounting${endpoint}?${params()}&export=1`,
                { headers: { Authorization: `Bearer ${getAccessToken()}` } },
            );
            if (!res.ok) throw new Error("Export failed.");
            const url = URL.createObjectURL(await res.blob());
            const a = document.createElement("a");
            a.href = url;
            a.download = `${filename}.xlsx`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };
    return {
        filters, setFilters, applied, setApplied, accounts, suppliers, data,
        page, setPage, loading, busy, error, notice, form, setForm,
        journal, setJournal, reverse, setReverse, mutate, show, exportExcel,
    };
}
