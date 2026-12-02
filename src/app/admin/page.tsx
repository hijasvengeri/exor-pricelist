"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabaseClient";

interface ApprovedCustomer {
    id: string;
    user_id: string | null;
    username: string;
    company_name: string;
    contact_name: string | null;
    email: string | null;
    mobile_number: string | null;
    notes: string | null;
    is_active: boolean;
    created_at: string;
}

interface Credentials {
    company: string;
    username: string;
    password: string;
    isReset: boolean;
}

const PASSWORD_CHARS =
    "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$%";

function generatePassword(length = 12) {
    const values = new Uint32Array(length);
    crypto.getRandomValues(values);
    return Array.from(values, (v) => PASSWORD_CHARS[v % PASSWORD_CHARS.length]).join("");
}

function slugify(text: string) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 30);
}

export default function AdminPage() {
    const router = useRouter();

    const [status, setStatus] = useState<"checking" | "denied" | "ready">("checking");
    const [adminEmail, setAdminEmail] = useState("");

    const [customers, setCustomers] = useState<ApprovedCustomer[]>([]);
    const [listLoading, setListLoading] = useState(false);

    const [companyName, setCompanyName] = useState("");
    const [contactName, setContactName] = useState("");
    const [email, setEmail] = useState("");
    const [mobileNumber, setMobileNumber] = useState("");
    const [notes, setNotes] = useState("");
    const [username, setUsername] = useState("");
    const [usernameEdited, setUsernameEdited] = useState(false);
    const [password, setPassword] = useState(() => generatePassword());

    const [saving, setSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [credentials, setCredentials] = useState<Credentials | null>(null);
    const [copied, setCopied] = useState(false);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [search, setSearch] = useState("");

    const [resetTarget, setResetTarget] = useState<ApprovedCustomer | null>(null);
    const [resetPassword, setResetPassword] = useState("");
    const [resetError, setResetError] = useState("");
    const [resetSaving, setResetSaving] = useState(false);

    const apiFetch = useCallback(async (url: string, init: RequestInit = {}) => {
        const {
            data: { session },
        } = await supabase.auth.getSession();

        const res = await fetch(url, {
            ...init,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${session?.access_token ?? ""}`,
                ...(init.headers || {}),
            },
        });

        const json = await res.json().catch(() => ({}));
        return { res, json };
    }, []);

    const loadCustomers = useCallback(async () => {
        setListLoading(true);
        const { res, json } = await apiFetch("/api/admin/customers");
        setListLoading(false);

        if (res.status === 401 || res.status === 403) {
            setStatus("denied");
            return;
        }
        if (!res.ok) {
            setErrorMessage(json.error || "Unable to load customers.");
            return;
        }

        setCustomers(json.customers || []);
        setStatus("ready");
    }, [apiFetch]);

    useEffect(() => {
        const init = async () => {
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session) {
                router.replace("/login");
                return;
            }

            setAdminEmail(session.user.email ?? "");
            await loadCustomers();
        };

        init();
    }, [router, loadCustomers]);

    const handleCompanyChange = (value: string) => {
        setCompanyName(value);
        if (!usernameEdited) {
            setUsername(slugify(value));
        }
    };

    const resetForm = () => {
        setCompanyName("");
        setContactName("");
        setEmail("");
        setMobileNumber("");
        setNotes("");
        setUsername("");
        setUsernameEdited(false);
        setPassword(generatePassword());
    };

    const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setErrorMessage("");
        setCredentials(null);
        setCopied(false);

        setSaving(true);
        const { res, json } = await apiFetch("/api/admin/customers", {
            method: "POST",
            body: JSON.stringify({
                username,
                password,
                companyName,
                contactName,
                email,
                mobileNumber,
                notes,
            }),
        });
        setSaving(false);

        if (!res.ok) {
            setErrorMessage(json.error || "Unable to create customer.");
            return;
        }

        setCredentials({
            company: json.customer.company_name,
            username: json.username,
            password: json.password,
            isReset: false,
        });
        resetForm();
        loadCustomers();
    };

    const handleToggle = async (customer: ApprovedCustomer) => {
        const action = customer.is_active ? "disable" : "enable";
        if (!confirm(`Are you sure you want to ${action} ${customer.company_name}?`)) {
            return;
        }

        setBusyId(customer.id);
        const { res, json } = await apiFetch(`/api/admin/customers/${customer.id}`, {
            method: "PATCH",
            body: JSON.stringify({ is_active: !customer.is_active }),
        });
        setBusyId(null);

        if (!res.ok) {
            alert(json.error || "Unable to update customer.");
            return;
        }

        setCustomers((list) =>
            list.map((c) => (c.id === customer.id ? json.customer : c))
        );
    };

    const openResetDialog = (customer: ApprovedCustomer) => {
        setResetTarget(customer);
        setResetPassword(generatePassword());
        setResetError("");
    };

    const closeResetDialog = () => {
        if (resetSaving) return;
        setResetTarget(null);
        setResetPassword("");
        setResetError("");
    };

    const handleResetSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!resetTarget) return;

        if (resetPassword.length < 8) {
            setResetError("Password must be at least 8 characters.");
            return;
        }

        setResetError("");
        setResetSaving(true);
        setBusyId(resetTarget.id);
        const { res, json } = await apiFetch(`/api/admin/customers/${resetTarget.id}`, {
            method: "PATCH",
            body: JSON.stringify({ password: resetPassword }),
        });
        setBusyId(null);
        setResetSaving(false);

        if (!res.ok) {
            setResetError(json.error || "Unable to reset password.");
            return;
        }

        setCopied(false);
        setCredentials({
            company: resetTarget.company_name,
            username: json.username,
            password: json.password,
            isReset: true,
        });
        setResetTarget(null);
        setResetPassword("");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const credentialsText = credentials
        ? `EXOR Medical Systems - Price List Access\n\nLogin: ${window.location.origin}/login\nUsername: ${credentials.username}\nPassword: ${credentials.password}`
        : "";

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(credentialsText);
            setCopied(true);
        } catch {
            alert("Copy failed. Please select and copy the text manually.");
        }
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.replace("/login");
    };

    const filtered = customers.filter((c) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return [c.company_name, c.username, c.contact_name, c.email, c.mobile_number]
            .filter(Boolean)
            .some((v) => v!.toLowerCase().includes(q));
    });

    const styles = (
        <style jsx global>{`
            .adm-page {
                min-height: 100vh;
                padding: 28px 16px 48px;
                background:
                    radial-gradient(circle at top left, rgba(37, 99, 235, 0.08), transparent 35%),
                    radial-gradient(circle at bottom right, rgba(14, 165, 233, 0.07), transparent 35%),
                    #f7f9fc;
                font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
                color: #0f172a;
                box-sizing: border-box;
            }
            .adm-page * { box-sizing: border-box; }
            .adm-wrap { max-width: 1100px; margin: 0 auto; }
            .adm-top {
                display: flex; align-items: center; justify-content: space-between;
                gap: 12px; margin-bottom: 20px; flex-wrap: wrap;
            }
            .adm-brand { margin: 0; font-size: 13px; font-weight: 700; color: #0f172a; }
            .adm-sub { margin: 2px 0 0; font-size: 12px; color: #94a3b8; }
            .adm-top-right { display: flex; align-items: center; gap: 10px; font-size: 12px; color: #64748b; }
            .adm-card {
                background: #fff; border: 1px solid #edf1f6; border-radius: 18px;
                padding: 24px; margin-bottom: 20px;
                box-shadow: 0 20px 60px rgba(15, 23, 42, 0.06), 0 4px 14px rgba(15, 23, 42, 0.03);
            }
            .adm-card h2 { margin: 0 0 4px; font-size: 18px; font-weight: 750; letter-spacing: -0.3px; }
            .adm-card .adm-desc { margin: 0 0 18px; font-size: 12.5px; color: #64748b; }
            .adm-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
            .adm-full { grid-column: 1 / -1; }
            .adm-label { display: block; margin-bottom: 5px; font-size: 11.5px; font-weight: 650; color: #334155; }
            .adm-req { color: #dc2626; }
            .adm-input {
                width: 100%; height: 40px; padding: 0 12px;
                border: 1px solid #dce3ec; border-radius: 10px; background: #fff;
                font-family: inherit; font-size: 13px; color: #0f172a; outline: none;
                transition: border-color 0.2s, box-shadow 0.2s;
            }
            textarea.adm-input { height: 64px; padding: 10px 12px; resize: vertical; }
            .adm-input:focus { border-color: #2563eb; box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.09); }
            .adm-input.mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
            .adm-hint { margin-top: 4px; font-size: 11px; color: #94a3b8; }
            .adm-row { display: flex; gap: 8px; }
            .adm-btn {
                height: 40px; padding: 0 16px; border-radius: 10px; border: none;
                font-family: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer;
                white-space: nowrap; transition: opacity 0.2s, transform 0.2s;
            }
            .adm-btn:disabled { opacity: 0.6; cursor: not-allowed; }
            .adm-primary {
                background: linear-gradient(135deg, #2563eb, #0ea5e9); color: #fff;
                box-shadow: 0 8px 20px rgba(37, 99, 235, 0.2);
            }
            .adm-primary:hover:not(:disabled) { transform: translateY(-1px); }
            .adm-ghost { background: #f1f5f9; color: #334155; }
            .adm-ghost:hover:not(:disabled) { background: #e2e8f0; }
            .adm-small { height: 30px; padding: 0 10px; font-size: 11.5px; border-radius: 8px; }
            .adm-danger { background: #fff1f2; color: #be123c; }
            .adm-danger:hover:not(:disabled) { background: #ffe4e6; }
            .adm-success-btn { background: #ecfdf5; color: #047857; }
            .adm-success-btn:hover:not(:disabled) { background: #d1fae5; }
            .adm-actions { margin-top: 18px; display: flex; justify-content: flex-end; }
            .adm-error {
                margin-top: 14px; padding: 9px 12px; border: 1px solid #fecaca; border-radius: 9px;
                background: #fff5f5; color: #b42318; font-size: 12.5px;
            }
            .adm-creds {
                border: 1px solid #bbf7d0; background: #f0fdf4; border-radius: 14px;
                padding: 16px 18px; margin-bottom: 20px;
            }
            .adm-creds h3 { margin: 0 0 4px; font-size: 14px; color: #166534; }
            .adm-creds p { margin: 0 0 10px; font-size: 12px; color: #15803d; }
            .adm-creds pre {
                margin: 0 0 12px; padding: 12px; border-radius: 10px; background: #fff;
                border: 1px solid #dcfce7; font-size: 13px; white-space: pre-wrap; word-break: break-all;
                font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: #0f172a;
            }
            .adm-list-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
            .adm-search { max-width: 260px; }
            .adm-table-wrap { overflow-x: auto; }
            .adm-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
            .adm-table th {
                text-align: left; padding: 9px 10px; font-size: 11px; font-weight: 700; color: #64748b;
                text-transform: uppercase; letter-spacing: 0.4px; border-bottom: 1px solid #eef2f6; white-space: nowrap;
            }
            .adm-table td { padding: 11px 10px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
            .adm-table tr:last-child td { border-bottom: none; }
            .adm-strong { font-weight: 650; }
            .adm-muted { color: #94a3b8; font-size: 11.5px; }
            .adm-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
            .adm-badge { display: inline-block; padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; }
            .adm-badge.on { background: #ecfdf5; color: #047857; }
            .adm-badge.off { background: #f1f5f9; color: #64748b; }
            .adm-cell-actions { display: flex; gap: 6px; flex-wrap: wrap; }
            .adm-empty { padding: 28px; text-align: center; color: #94a3b8; font-size: 13px; }
            .adm-center {
                min-height: 100vh; display: flex; align-items: center; justify-content: center;
                flex-direction: column; gap: 14px; text-align: center; padding: 20px;
                font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
                background: #f7f9fc; color: #475569;
            }
            .adm-center h1 { margin: 0; font-size: 22px; color: #0f172a; }
            .adm-overlay {
                position: fixed; inset: 0; z-index: 50;
                display: flex; align-items: center; justify-content: center; padding: 16px;
                background: rgba(15, 23, 42, 0.4);
            }
            .adm-dialog {
                width: 100%; max-width: 440px; background: #fff; border-radius: 16px;
                padding: 22px; box-shadow: 0 24px 70px rgba(15, 23, 42, 0.25);
            }
            .adm-dialog h2 { margin: 0 0 4px; font-size: 17px; font-weight: 750; }
            .adm-dialog .adm-desc { margin: 0 0 16px; font-size: 12.5px; color: #64748b; line-height: 1.5; }
            .adm-dialog-actions { margin-top: 18px; display: flex; justify-content: flex-end; gap: 8px; }
            @media (max-width: 640px) {
                .adm-grid { grid-template-columns: 1fr; }
                .adm-card { padding: 18px; }
                .adm-search { max-width: 100%; width: 100%; }
            }
        `}</style>
    );

    if (status === "checking") {
        return (
            <>
                {styles}
                <main className="adm-center">Checking access...</main>
            </>
        );
    }

    if (status === "denied") {
        return (
            <>
                {styles}
                <main className="adm-center">
                    <h1>Not authorised</h1>
                    <p>This page is only available to EXOR administrators.</p>
                    <button className="adm-btn adm-ghost" onClick={handleLogout}>
                        Log out
                    </button>
                </main>
            </>
        );
    }

    return (
        <>
            {styles}
            <main className="adm-page">
                <div className="adm-wrap">
                    <div className="adm-top">
                        <div>
                            <p className="adm-brand">EXOR Medical Systems</p>
                            <p className="adm-sub">Admin · Customer Access</p>
                        </div>
                        <div className="adm-top-right">
                            <span>{adminEmail}</span>
                            <button className="adm-btn adm-ghost adm-small" onClick={handleLogout}>
                                Log out
                            </button>
                        </div>
                    </div>

                    {credentials && (
                        <div className="adm-creds">
                            <h3>
                                {credentials.isReset
                                    ? `New password for ${credentials.company}`
                                    : `Account created for ${credentials.company}`}
                            </h3>
                            <p>Copy and send these details to the customer. The password is not shown again.</p>
                            <pre>{credentialsText}</pre>
                            <div className="adm-row">
                                <button className="adm-btn adm-primary adm-small" onClick={handleCopy}>
                                    {copied ? "Copied ✓" : "Copy details"}
                                </button>
                                <button className="adm-btn adm-ghost adm-small" onClick={() => setCredentials(null)}>
                                    Dismiss
                                </button>
                            </div>
                        </div>
                    )}

                    <section className="adm-card">
                        <h2>Create customer login</h2>
                        <p className="adm-desc">
                            Only customers you create here can log in and view the price list.
                        </p>

                        <form onSubmit={handleCreate}>
                            <div className="adm-grid">
                                <div>
                                    <label className="adm-label" htmlFor="companyName">
                                        Company name <span className="adm-req">*</span>
                                    </label>
                                    <input
                                        id="companyName"
                                        className="adm-input"
                                        value={companyName}
                                        onChange={(e) => handleCompanyChange(e.target.value)}
                                        placeholder="e.g. City Care Hospital"
                                        disabled={saving}
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="adm-label" htmlFor="contactName">
                                        Contact person
                                    </label>
                                    <input
                                        id="contactName"
                                        className="adm-input"
                                        value={contactName}
                                        onChange={(e) => setContactName(e.target.value)}
                                        placeholder="Name of the person"
                                        disabled={saving}
                                    />
                                </div>

                                <div>
                                    <label className="adm-label" htmlFor="email">
                                        Contact email
                                    </label>
                                    <input
                                        id="email"
                                        type="email"
                                        className="adm-input"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="customer@company.com"
                                        disabled={saving}
                                    />
                                </div>

                                <div>
                                    <label className="adm-label" htmlFor="mobile">
                                        Mobile number
                                    </label>
                                    <input
                                        id="mobile"
                                        type="tel"
                                        inputMode="numeric"
                                        className="adm-input"
                                        value={mobileNumber}
                                        onChange={(e) =>
                                            setMobileNumber(e.target.value.replace(/\D/g, "").slice(0, 10))
                                        }
                                        placeholder="10-digit mobile number"
                                        disabled={saving}
                                    />
                                </div>

                                <div>
                                    <label className="adm-label" htmlFor="username">
                                        Username <span className="adm-req">*</span>
                                    </label>
                                    <input
                                        id="username"
                                        className="adm-input mono"
                                        value={username}
                                        onChange={(e) => {
                                            setUsernameEdited(true);
                                            setUsername(
                                                e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 30)
                                            );
                                        }}
                                        placeholder="city-care-hospital"
                                        disabled={saving}
                                        required
                                    />
                                    <div className="adm-hint">3–30 characters: a–z, 0–9, dot, dash, underscore</div>
                                </div>

                                <div>
                                    <label className="adm-label" htmlFor="password">
                                        Password <span className="adm-req">*</span>
                                    </label>
                                    <div className="adm-row">
                                        <input
                                            id="password"
                                            className="adm-input mono"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            disabled={saving}
                                            required
                                            minLength={8}
                                        />
                                        <button
                                            type="button"
                                            className="adm-btn adm-ghost"
                                            onClick={() => setPassword(generatePassword())}
                                            disabled={saving}
                                        >
                                            Generate
                                        </button>
                                    </div>
                                    <div className="adm-hint">At least 8 characters</div>
                                </div>

                                <div className="adm-full">
                                    <label className="adm-label" htmlFor="notes">
                                        Notes
                                    </label>
                                    <textarea
                                        id="notes"
                                        className="adm-input"
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        placeholder="Address, GST no., sales rep, etc. (optional)"
                                        disabled={saving}
                                    />
                                </div>
                            </div>

                            {errorMessage && <div className="adm-error">{errorMessage}</div>}

                            <div className="adm-actions">
                                <button type="submit" className="adm-btn adm-primary" disabled={saving}>
                                    {saving ? "Creating..." : "Create login"}
                                </button>
                            </div>
                        </form>
                    </section>

                    <section className="adm-card">
                        <div className="adm-list-head">
                            <div>
                                <h2>Approved customers</h2>
                                <p className="adm-desc" style={{ margin: 0 }}>
                                    {customers.length} total · {customers.filter((c) => c.is_active).length} active
                                </p>
                            </div>
                            <input
                                className="adm-input adm-search"
                                placeholder="Search company, username, email..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        <div className="adm-table-wrap">
                            {filtered.length === 0 ? (
                                <div className="adm-empty">
                                    {listLoading ? "Loading..." : "No customers yet."}
                                </div>
                            ) : (
                                <table className="adm-table">
                                    <thead>
                                        <tr>
                                            <th>Company</th>
                                            <th>Username</th>
                                            <th>Contact</th>
                                            <th>Created</th>
                                            <th>Status</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filtered.map((c) => (
                                            <tr key={c.id}>
                                                <td>
                                                    <div className="adm-strong">{c.company_name}</div>
                                                    {c.notes && <div className="adm-muted">{c.notes}</div>}
                                                </td>
                                                <td className="adm-mono">{c.username}</td>
                                                <td>
                                                    <div>{c.contact_name || "—"}</div>
                                                    {c.email && <div className="adm-muted">{c.email}</div>}
                                                    {c.mobile_number && <div className="adm-muted">{c.mobile_number}</div>}
                                                </td>
                                                <td className="adm-muted">
                                                    {new Date(c.created_at).toLocaleDateString()}
                                                </td>
                                                <td>
                                                    <span className={`adm-badge ${c.is_active ? "on" : "off"}`}>
                                                        {c.is_active ? "Active" : "Disabled"}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div className="adm-cell-actions">
                                                        <button
                                                            className="adm-btn adm-ghost adm-small"
                                                            onClick={() => openResetDialog(c)}
                                                            disabled={busyId === c.id}
                                                        >
                                                            Reset password
                                                        </button>
                                                        <button
                                                            className={`adm-btn adm-small ${c.is_active ? "adm-danger" : "adm-success-btn"}`}
                                                            onClick={() => handleToggle(c)}
                                                            disabled={busyId === c.id}
                                                        >
                                                            {c.is_active ? "Disable" : "Enable"}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </section>
                </div>

                {resetTarget && (
                    <div className="adm-overlay" onClick={closeResetDialog}>
                        <form
                            className="adm-dialog"
                            onClick={(e) => e.stopPropagation()}
                            onSubmit={handleResetSubmit}
                        >
                            <h2>Reset password</h2>
                            <p className="adm-desc">
                                {resetTarget.company_name} ·{" "}
                                <span className="adm-mono">{resetTarget.username}</span>
                                <br />
                                The old password will stop working immediately.
                            </p>

                            <label className="adm-label" htmlFor="resetPassword">
                                New password <span className="adm-req">*</span>
                            </label>
                            <div className="adm-row">
                                <input
                                    id="resetPassword"
                                    className="adm-input mono"
                                    value={resetPassword}
                                    onChange={(e) => setResetPassword(e.target.value)}
                                    placeholder="Type a password or generate one"
                                    disabled={resetSaving}
                                    autoFocus
                                    minLength={8}
                                    required
                                />
                                <button
                                    type="button"
                                    className="adm-btn adm-ghost"
                                    onClick={() => setResetPassword(generatePassword())}
                                    disabled={resetSaving}
                                >
                                    Generate
                                </button>
                            </div>
                            <div className="adm-hint">Type your own or click Generate. At least 8 characters.</div>

                            {resetError && <div className="adm-error">{resetError}</div>}

                            <div className="adm-dialog-actions">
                                <button
                                    type="button"
                                    className="adm-btn adm-ghost"
                                    onClick={closeResetDialog}
                                    disabled={resetSaving}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="adm-btn adm-primary" disabled={resetSaving}>
                                    {resetSaving ? "Saving..." : "Set new password"}
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </main>
        </>
    );
}
