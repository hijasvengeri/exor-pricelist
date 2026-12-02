"use client";

import { useCallback, useEffect, useState } from "react";
import { ActivityData, CompanyHistory, formatDateTime, PageHead, useAdmin } from "../shared";

export default function ActivityPage() {
    const { apiFetch } = useAdmin();

    const [activity, setActivity] = useState<ActivityData | null>(null);
    const [range, setRange] = useState("7d");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [companySearch, setCompanySearch] = useState("");

    // /admin/activity?company=<user id> opens that company (from the Customers page)
    const [openCompany, setOpenCompany] = useState<string | null>(() =>
        typeof window === "undefined"
            ? null
            : new URLSearchParams(window.location.search).get("company")
    );
    const [openMode, setOpenMode] = useState<"latest" | "full">("latest");

    const loadActivity = useCallback(
        async (r: string) => {
            setLoading(true);
            const { res, json } = await apiFetch(`/api/admin/activity?${new URLSearchParams({ range: r })}`);
            setLoading(false);

            if (!res.ok) {
                setError(json.error || "Unable to load customer activity.");
                return;
            }

            setError("");
            setActivity(json);
        },
        [apiFetch]
    );

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadActivity(range);
    }, [range, loadActivity]);

    // Click 1: latest login, click 2: full history, click 3: close
    const toggleCompany = (userId: string) => {
        if (openCompany !== userId) {
            setOpenCompany(userId);
            setOpenMode("latest");
        } else if (openMode === "latest") {
            setOpenMode("full");
        } else {
            setOpenCompany(null);
        }
    };

    const q = companySearch.trim().toLowerCase();
    const companies = activity
        ? q
            ? activity.companies.filter((c) => c.company_name.toLowerCase().includes(q))
            : activity.companies
        : [];

    return (
        <>
            <PageHead
                title="Customer activity"
                description="Click a company to see its latest login and searches. Click again for the full history."
            />

            <section className="adm-card">
                <div className="adm-list-head">
                    <div className="adm-company-search" style={{ flex: "1 1 260px", margin: 0 }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="11" cy="11" r="7" />
                            <path d="m20 20-3.5-3.5" />
                        </svg>
                        <input
                            className="adm-input"
                            placeholder="Search company name..."
                            value={companySearch}
                            onChange={(e) => setCompanySearch(e.target.value)}
                        />
                        {companySearch && (
                            <button className="adm-clear" onClick={() => setCompanySearch("")} aria-label="Clear search">
                                ×
                            </button>
                        )}
                    </div>

                    <div className="adm-row">
                        <select className="adm-input adm-select" value={range} onChange={(e) => setRange(e.target.value)}>
                            <option value="today">Today</option>
                            <option value="7d">Last 7 days</option>
                            <option value="30d">Last 30 days</option>
                            <option value="90d">Last 90 days</option>
                            <option value="all">All time</option>
                        </select>
                        <button className="adm-btn adm-ghost" onClick={() => loadActivity(range)} disabled={loading}>
                            {loading ? "Loading..." : "Refresh"}
                        </button>
                    </div>
                </div>

                {error && <div className="adm-error">{error}</div>}

                {!activity ? (
                    <div className="adm-empty">{loading ? "Loading..." : "No data."}</div>
                ) : (
                    <>
                        <div className="adm-stats">
                            <div className="adm-stat">
                                <span className="adm-stat-value">{activity.summary.activeCustomers}</span>
                                <span className="adm-stat-label">Active companies</span>
                            </div>
                            <div className="adm-stat">
                                <span className="adm-stat-value">{activity.summary.logins}</span>
                                <span className="adm-stat-label">Logins</span>
                            </div>
                            <div className="adm-stat">
                                <span className="adm-stat-value">{activity.summary.searches}</span>
                                <span className="adm-stat-label">Searches</span>
                            </div>
                        </div>

                        {activity.topSearches.length > 0 && (
                            <div className="adm-top-searches">
                                <div className="adm-subhead">Most searched</div>
                                <div className="adm-chips">
                                    {activity.topSearches.map((s) => (
                                        <span
                                            key={s.term}
                                            className={`adm-chip ${s.noResults === s.count ? "none" : ""}`}
                                            title={
                                                s.noResults > 0
                                                    ? `${s.noResults} of ${s.count} searches found nothing`
                                                    : `${s.count} searches`
                                            }
                                        >
                                            {s.term}
                                            <b>{s.count}</b>
                                        </span>
                                    ))}
                                </div>
                                <div className="adm-hint">
                                    Red = searched but nothing was found (product may be missing from the list).
                                </div>
                            </div>
                        )}

                        {activity.companies.length === 0 ? (
                            <div className="adm-empty">No logins or searches in this period.</div>
                        ) : companies.length === 0 ? (
                            <div className="adm-empty">No company matches &ldquo;{companySearch}&rdquo;.</div>
                        ) : (
                            <div className="adm-companies">
                                {companies.map((c) => {
                                    const isOpen = openCompany === c.user_id;
                                    return (
                                        <div key={c.user_id} className={isOpen ? "adm-company open" : "adm-company"}>
                                            <button
                                                className="adm-company-head"
                                                onClick={() => toggleCompany(c.user_id)}
                                                aria-expanded={isOpen}
                                                title={
                                                    !isOpen
                                                        ? "Show latest login"
                                                        : openMode === "latest"
                                                        ? "Click again for full history"
                                                        : "Click to close"
                                                }
                                            >
                                                <span className="adm-company-name">{c.company_name}</span>
                                                <span className="adm-company-meta">
                                                    {c.last_login
                                                        ? `Last login ${formatDateTime(c.last_login)}`
                                                        : "No login in this period"}
                                                </span>
                                                <span className="adm-company-counts">
                                                    <span className="adm-act adm-act-login">
                                                        {c.logins.length} login{c.logins.length === 1 ? "" : "s"}
                                                    </span>
                                                    <span className="adm-act adm-act-search">
                                                        {c.searches.length} search{c.searches.length === 1 ? "" : "es"}
                                                    </span>
                                                </span>
                                                <svg
                                                    className="adm-chevron"
                                                    width="16"
                                                    height="16"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="2"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                >
                                                    <path d="m6 9 6 6 6-6" />
                                                </svg>
                                            </button>

                                            {isOpen && (
                                                <div className="adm-company-body">
                                                    <CompanyHistory
                                                        company={c}
                                                        mode={openMode}
                                                        onModeChange={setOpenMode}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </>
                )}
            </section>
        </>
    );
}
