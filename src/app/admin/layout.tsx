"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../../lib/supabaseClient";
import { AdminContext, ApiFetch } from "./shared";
import BrandLogo from "../../components/BrandLogo";
import "./admin.css";

const NAV = [
    {
        href: "/admin/requests",
        label: "Requests",
        icon: (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 12h-6l-2 3h-4l-2-3H2" />
                <path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1Z" />
            </svg>
        ),
    },
    {
        href: "/admin/create",
        label: "Create login",
        icon: (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="8" r="3.5" />
                <path d="M2.5 20c.8-3.8 3.2-5.5 6.5-5.5s5.7 1.7 6.5 5.5" />
                <path d="M19 8v6" />
                <path d="M16 11h6" />
            </svg>
        ),
    },
    {
        href: "/admin/customers",
        label: "Customers",
        icon: (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 21h18" />
                <path d="M5 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16" />
                <path d="M16 9h3a2 2 0 0 1 2 2v10" />
                <path d="M9 7h2M9 11h2M9 15h2" />
            </svg>
        ),
    },
    {
        href: "/admin/activity",
        label: "Activity",
        icon: (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12h4l3-8 4 16 3-8h4" />
            </svg>
        ),
    },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();

    const [status, setStatus] = useState<"checking" | "denied" | "ready">("checking");
    const [adminEmail, setAdminEmail] = useState("");
    const [pendingCount, setPendingCount] = useState(0);

    const apiFetch: ApiFetch = useCallback(async (url, init = {}) => {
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

    const refreshPendingCount = useCallback(async () => {
        const { res, json } = await apiFetch("/api/admin/requests");
        if (res.ok) setPendingCount((json.pending || []).length);
    }, [apiFetch]);

    // Admin check, once for all admin pages
    useEffect(() => {
        const init = async () => {
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session) {
                router.replace("/login");
                return;
            }

            const { res, json } = await apiFetch("/api/admin/me");

            if (!res.ok || !json.isAdmin) {
                setStatus("denied");
                return;
            }

            setAdminEmail(session.user.email ?? "");
            setStatus("ready");
            refreshPendingCount();
        };

        init();
    }, [router, apiFetch, refreshPendingCount]);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.replace("/login");
    };

    if (status === "checking") {
        return <main className="adm-center">Checking access...</main>;
    }

    if (status === "denied") {
        return (
            <main className="adm-center">
                <h1>Not authorised</h1>
                <p>This page is only available to Exor administrators.</p>
                <button className="adm-btn adm-ghost" onClick={handleLogout}>
                    Log out
                </button>
            </main>
        );
    }

    const navLinks = NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
            <Link
                key={item.href}
                href={item.href}
                className={active ? "adm-nav-link active" : "adm-nav-link"}
                aria-current={active ? "page" : undefined}
            >
                {item.icon}
                {item.label}
                {item.href === "/admin/requests" && pendingCount > 0 && (
                    <span className="adm-nav-badge">{pendingCount}</span>
                )}
            </Link>
        );
    });

    const brand = (
        <div className="adm-side-brand">
            <BrandLogo height={32} className="adm-side-logo" />
            <div className="adm-side-sub">Admin panel</div>
        </div>
    );

    return (
        <AdminContext.Provider value={{ apiFetch, adminEmail, pendingCount, refreshPendingCount }}>
            <div className="adm-shell">
                {/* Desktop sidebar */}
                <aside className="adm-sidebar">
                    {brand}
                    <nav className="adm-nav" aria-label="Admin">
                        <div className="adm-nav-label"></div>
                        {navLinks}
                    </nav>
                    <div className="adm-side-foot">
                        <span className="adm-side-email" title={adminEmail}>
                            {adminEmail}
                        </span>
                        <button className="adm-btn adm-ghost adm-small" onClick={handleLogout}>
                            Log out
                        </button>
                    </div>
                </aside>

                {/* Mobile top bar + tabs */}
                <header className="adm-mobile-top">
                    <div className="adm-mobile-bar">
                        {brand}
                        <button className="adm-btn adm-ghost adm-small" onClick={handleLogout}>
                            Log out
                        </button>
                    </div>
                    <nav className="adm-tabs" aria-label="Admin">
                        {navLinks}
                    </nav>
                </header>

                <main className="adm-main">
                    <div className="adm-main-inner">{children}</div>
                </main>
            </div>
        </AdminContext.Provider>
    );
}
