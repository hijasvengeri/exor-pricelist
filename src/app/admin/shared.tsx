"use client";

import { createContext, useContext, useState } from "react";

// =====================================================================
// Types
// =====================================================================

export interface ApprovedCustomer {
    id: string;
    user_id: string | null;
    username: string;
    company_name: string;
    contact_name: string | null;
    email: string | null;
    mobile_number: string | null;
    notes: string | null;
    address?: string | null;
    gst_number?: string | null;
    is_active: boolean;
    created_at: string;
    last_login_at?: string | null;
}

export interface AccessRequest {
    id: string;
    username: string;
    company_name: string;
    contact_name: string;
    email: string;
    mobile_number: string;
    address: string;
    gst_number: string | null;
    message: string | null;
    status: "pending" | "approved" | "rejected";
    reject_reason: string | null;
    reviewed_by: string | null;
    reviewed_at: string | null;
    created_at: string;
}

export interface CompanyActivity {
    user_id: string;
    company_name: string;
    last_activity: string;
    last_login: string | null;
    logins: string[];
    searches: { term: string; results: number | null; at: string }[];
}

export interface ActivityData {
    companies: CompanyActivity[];
    topSearches: { term: string; count: number; noResults: number }[];
    summary: { logins: number; searches: number; activeCustomers: number };
}

export interface Credentials {
    company: string;
    username: string;
    password: string;
    isReset: boolean;
}

// =====================================================================
// Helpers
// =====================================================================

export function formatDateTime(value: string | null | undefined) {
    if (!value) return "";
    return new Date(value).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    });
}

const PASSWORD_CHARS =
    "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$%";

export function generatePassword(length = 12) {
    const values = new Uint32Array(length);
    crypto.getRandomValues(values);
    return Array.from(values, (v) => PASSWORD_CHARS[v % PASSWORD_CHARS.length]).join("");
}

export function slugify(text: string) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 30);
}

// =====================================================================
// Admin context (provided by admin/layout.tsx)
// =====================================================================

export type ApiFetch = (
    url: string,
    init?: RequestInit
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
) => Promise<{ res: Response; json: any }>;

interface AdminContextValue {
    apiFetch: ApiFetch;
    adminEmail: string;
    pendingCount: number;
    refreshPendingCount: () => Promise<void>;
}

export const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin() {
    const ctx = useContext(AdminContext);
    if (!ctx) throw new Error("useAdmin must be used inside the admin layout");
    return ctx;
}

// =====================================================================
// Credentials box (shown after creating a login / resetting a password)
// =====================================================================

export function CredentialsBox({
    credentials,
    onDismiss,
}: {
    credentials: Credentials;
    onDismiss: () => void;
}) {
    const [copied, setCopied] = useState(false);

    const text = `EXOR Medical Systems - Price List Access\n\nLogin: ${window.location.origin}/login\nUsername: ${credentials.username}\nPassword: ${credentials.password}`;

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
        } catch {
            alert("Copy failed. Please select and copy the text manually.");
        }
    };

    return (
        <div className="adm-creds">
            <h3>
                {credentials.isReset
                    ? `New password for ${credentials.company}`
                    : `Account created for ${credentials.company}`}
            </h3>
            <p>Copy and send these details to the customer. The password is not shown again.</p>
            <pre>{text}</pre>
            <div className="adm-row">
                <button className="adm-btn adm-primary adm-small" onClick={handleCopy}>
                    {copied ? "Copied ✓" : "Copy details"}
                </button>
                <button className="adm-btn adm-ghost adm-small" onClick={onDismiss}>
                    Dismiss
                </button>
            </div>
        </div>
    );
}

// =====================================================================
// Login / search history of one company
// =====================================================================

interface LoginSession {
    login: string | null; // null = searches before the first login in this period
    searches: { term: string; results: number | null; at: string }[];
}

/** Groups a company's searches under the login they happened after (newest first). */
export function groupByLogin(c: CompanyActivity): LoginSession[] {
    const logins = [...c.logins].sort((a, b) => b.localeCompare(a));
    const sessions: LoginSession[] = logins.map((login) => ({ login, searches: [] }));
    const earlier: LoginSession = { login: null, searches: [] };

    for (const s of c.searches) {
        const session = sessions.find((x) => x.login !== null && x.login <= s.at);
        (session ?? earlier).searches.push(s);
    }

    return earlier.searches.length > 0 ? [...sessions, earlier] : sessions;
}

export function CompanyHistory({
    company,
    mode,
    onModeChange,
}: {
    company: CompanyActivity;
    mode: "latest" | "full";
    onModeChange: (mode: "latest" | "full") => void;
}) {
    const sessions = groupByLogin(company);
    const shown = mode === "full" ? sessions : sessions.slice(0, 1);

    return (
        <>
            <div className="adm-view-bar">
                <span className="adm-subhead" style={{ margin: 0 }}>
                    {mode === "latest"
                        ? "Latest login"
                        : `Full history · ${sessions.length} session${sessions.length === 1 ? "" : "s"}`}
                </span>
                {sessions.length > 1 && (
                    <button
                        className="adm-link-btn"
                        style={{ margin: 0 }}
                        onClick={() => onModeChange(mode === "latest" ? "full" : "latest")}
                    >
                        {mode === "latest" ? `Show full history (${sessions.length})` : "Show latest only"}
                    </button>
                )}
            </div>

            {shown.map((session, si) => (
                <div key={si} className="adm-session">
                    <div className="adm-session-head">
                        <span className="adm-session-dot" />
                        {session.login ? (
                            <>
                                Logged in <b>{formatDateTime(session.login)}</b>
                            </>
                        ) : (
                            <b>Earlier searches</b>
                        )}
                        <span className="adm-session-count">
                            {session.searches.length === 0
                                ? "no searches"
                                : `${session.searches.length} search${session.searches.length === 1 ? "" : "es"}`}
                        </span>
                    </div>

                    {session.searches.length > 0 && (
                        <ul className="adm-search-list">
                            {session.searches.map((s, i) => (
                                <li key={i}>
                                    <span className="adm-search-term">{s.term}</span>
                                    {s.results !== null && (
                                        <span className={s.results === 0 ? "adm-results none" : "adm-results"}>
                                            {s.results === 0 ? "no results" : `${s.results} results`}
                                        </span>
                                    )}
                                    <span className="adm-when">{formatDateTime(s.at)}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            ))}
        </>
    );
}

export function PageHead({ title, description }: { title: React.ReactNode; description?: string }) {
    return (
        <div className="adm-page-head">
            <h1>{title}</h1>
            {description && <p>{description}</p>}
        </div>
    );
}
