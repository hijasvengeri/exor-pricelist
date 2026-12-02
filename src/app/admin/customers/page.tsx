"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
    ApprovedCustomer,
    CompanyActivity,
    CompanyHistory,
    Credentials,
    CredentialsBox,
    formatDateTime,
    generatePassword,
    PageHead,
    useAdmin,
} from "../shared";

export default function CustomersPage() {
    const { apiFetch } = useAdmin();

    // Activity popup for one company
    const [activityTarget, setActivityTarget] = useState<ApprovedCustomer | null>(null);
    const [activityRange, setActivityRange] = useState("all");
    const [activityData, setActivityData] = useState<CompanyActivity | null>(null);
    const [activityMode, setActivityMode] = useState<"latest" | "full">("latest");
    const [activityLoading, setActivityLoading] = useState(false);
    const [activityError, setActivityError] = useState("");

    const loadCompanyActivity = useCallback(
        async (userId: string, range: string) => {
            setActivityLoading(true);
            const qs = new URLSearchParams({ range, user: userId });
            const { res, json } = await apiFetch(`/api/admin/activity?${qs}`);
            setActivityLoading(false);

            if (!res.ok) {
                setActivityError(json.error || "Unable to load activity.");
                return;
            }

            setActivityError("");
            setActivityData((json.companies || [])[0] ?? null);
        },
        [apiFetch]
    );

    const openActivity = (customer: ApprovedCustomer) => {
        if (!customer.user_id) return;
        setActivityTarget(customer);
        setActivityRange("all");
        setActivityMode("latest");
        setActivityData(null);
        setActivityError("");
        loadCompanyActivity(customer.user_id, "all");
    };

    const changeActivityRange = (range: string) => {
        if (!activityTarget?.user_id) return;
        setActivityRange(range);
        loadCompanyActivity(activityTarget.user_id, range);
    };

    const closeActivity = () => {
        setActivityTarget(null);
        setActivityData(null);
    };

    const [customers, setCustomers] = useState<ApprovedCustomer[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [busyId, setBusyId] = useState<string | null>(null);
    const [credentials, setCredentials] = useState<Credentials | null>(null);

    const [resetTarget, setResetTarget] = useState<ApprovedCustomer | null>(null);
    const [resetPassword, setResetPassword] = useState("");
    const [resetError, setResetError] = useState("");
    const [resetSaving, setResetSaving] = useState(false);

    const loadCustomers = useCallback(async () => {
        setLoading(true);
        const { res, json } = await apiFetch("/api/admin/customers");
        setLoading(false);

        if (!res.ok) {
            setError(json.error || "Unable to load customers.");
            return;
        }

        setError("");
        setCustomers(json.customers || []);
    }, [apiFetch]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadCustomers();
    }, [loadCustomers]);

    const handleToggle = async (customer: ApprovedCustomer) => {
        const action = customer.is_active ? "disable" : "enable";
        if (!confirm(`Are you sure you want to ${action} ${customer.company_name}?`)) return;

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
            list.map((c) => (c.id === customer.id ? { ...json.customer, last_login_at: c.last_login_at } : c))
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

    const q = search.trim().toLowerCase();
    const filtered = q
        ? customers.filter((c) =>
              [c.company_name, c.username, c.contact_name, c.email, c.mobile_number]
                  .filter(Boolean)
                  .some((v) => v!.toLowerCase().includes(q))
          )
        : customers;

    return (
        <>
            <PageHead
                title="Customers"
                description={`${customers.length} approved · ${customers.filter((c) => c.is_active).length} active`}
            />

            {credentials && (
                <CredentialsBox credentials={credentials} onDismiss={() => setCredentials(null)} />
            )}

            <section className="adm-card">
                <div className="adm-list-head">
                    <input
                        className="adm-input adm-search"
                        placeholder="Search company, username, email..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    <div className="adm-row">
                        <button className="adm-btn adm-ghost adm-small" onClick={() => loadCustomers()} disabled={loading}>
                            {loading ? "Loading..." : "Refresh"}
                        </button>
                        <Link href="/admin/create" className="adm-btn adm-primary adm-small adm-btn-link">
                            + New login
                        </Link>
                    </div>
                </div>

                {error && <div className="adm-error">{error}</div>}

                <div className="adm-table-wrap">
                    {filtered.length === 0 ? (
                        <div className="adm-empty">
                            {loading ? "Loading..." : q ? `No customer matches "${search}".` : "No customers yet."}
                        </div>
                    ) : (
                        <table className="adm-table adm-customers-table">
                            <thead>
                                <tr>
                                    <th>Company</th>
                                    <th>Username</th>
                                    <th>Name</th>
                                    <th>Mobile</th>
                                    <th>Last login</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((c) => (
                                    <tr key={c.id}>
                                        <td className="adm-col-company adm-strong">{c.company_name}</td>
                                        <td className="adm-mono">{c.username}</td>
                                        <td className="adm-nowrap-cell">{c.contact_name || <span className="adm-muted">—</span>}</td>
                                        <td className="adm-nowrap-cell">
                                            {c.mobile_number ? (
                                                <a className="adm-cell-link" href={`tel:${c.mobile_number}`}>
                                                    {c.mobile_number}
                                                </a>
                                            ) : (
                                                <span className="adm-muted">—</span>
                                            )}
                                        </td>
                                        <td className="adm-muted adm-nowrap-cell">
                                            {c.last_login_at ? formatDateTime(c.last_login_at) : "Never"}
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
                                                    onClick={() => openActivity(c)}
                                                    disabled={!c.user_id}
                                                >
                                                    Activity
                                                </button>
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

            {activityTarget && (
                <div className="adm-overlay" onClick={closeActivity}>
                    <div className="adm-dialog adm-dialog-wide" onClick={(e) => e.stopPropagation()}>
                        <div className="adm-dialog-top">
                            <div>
                                <h2>{activityTarget.company_name}</h2>
                                <p className="adm-desc" style={{ margin: 0 }}>
                                    Logins and searches
                                </p>
                            </div>
                            <button className="adm-close" onClick={closeActivity} aria-label="Close">
                                ×
                            </button>
                        </div>

                        <div className="adm-dialog-toolbar">
                            <select
                                className="adm-input adm-select"
                                value={activityRange}
                                onChange={(e) => changeActivityRange(e.target.value)}
                                disabled={activityLoading}
                            >
                                <option value="today">Today</option>
                                <option value="7d">Last 7 days</option>
                                <option value="30d">Last 30 days</option>
                                <option value="90d">Last 90 days</option>
                                <option value="all">All time</option>
                            </select>

                            {activityData && (
                                <span className="adm-company-counts">
                                    <span className="adm-act adm-act-login">
                                        {activityData.logins.length} login{activityData.logins.length === 1 ? "" : "s"}
                                    </span>
                                    <span className="adm-act adm-act-search">
                                        {activityData.searches.length} search
                                        {activityData.searches.length === 1 ? "" : "es"}
                                    </span>
                                </span>
                            )}
                        </div>

                        {activityError && <div className="adm-error">{activityError}</div>}

                        <div className="adm-dialog-scroll">
                            {activityLoading ? (
                                <div className="adm-empty">Loading...</div>
                            ) : !activityData ? (
                                <div className="adm-empty">No logins or searches in this period.</div>
                            ) : (
                                <CompanyHistory
                                    company={activityData}
                                    mode={activityMode}
                                    onModeChange={setActivityMode}
                                />
                            )}
                        </div>
                    </div>
                </div>
            )}

            {resetTarget && (
                <div className="adm-overlay" onClick={closeResetDialog}>
                    <form className="adm-dialog" onClick={(e) => e.stopPropagation()} onSubmit={handleResetSubmit}>
                        <h2>Reset password</h2>
                        <p className="adm-desc">
                            {resetTarget.company_name} · <span className="adm-mono">{resetTarget.username}</span>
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
                            <button type="button" className="adm-btn adm-ghost" onClick={closeResetDialog} disabled={resetSaving}>
                                Cancel
                            </button>
                            <button type="submit" className="adm-btn adm-primary" disabled={resetSaving}>
                                {resetSaving ? "Saving..." : "Set new password"}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
}
