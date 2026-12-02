import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/adminAuth";
import { getSupabaseAdmin } from "../../../../lib/supabaseAdmin";

const RANGE_DAYS: Record<string, number | null> = {
    today: 0,
    "7d": 7,
    "30d": 30,
    "90d": 90,
    all: null,
};

function rangeStart(range: string) {
    const days = RANGE_DAYS[range];
    if (days === undefined || days === null) return null;

    // "today" = since midnight India time
    const now = new Date();
    const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
    ist.setUTCHours(0, 0, 0, 0);
    const midnightIstUtc = new Date(ist.getTime() - 5.5 * 60 * 60 * 1000);

    return new Date(midnightIstUtc.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
}

interface CompanyActivity {
    user_id: string;
    company_name: string;
    last_activity: string;
    last_login: string | null;
    logins: string[];
    searches: { term: string; results: number | null; at: string }[];
}

// Customer activity for the admin panel, grouped by company.
// Only logins and searches are included.
export async function GET(request: NextRequest) {
    const check = await requireAdmin(request);
    if (!check.ok) return check.response;

    const range = request.nextUrl.searchParams.get("range") || "7d";
    const userId = request.nextUrl.searchParams.get("user") || "";
    const since = rangeStart(range);

    const admin = getSupabaseAdmin();

    let query = admin
        .from("customer_activity_logs")
        .select("user_id, action_type, action_details, created_at, company_name")
        .in("action_type", ["LOGIN", "SEARCH"])
        .order("created_at", { ascending: false })
        .limit(10000);

    if (since) query = query.gte("created_at", since);
    if (userId) query = query.eq("user_id", userId);

    const [logs, customers] = await Promise.all([
        query,
        admin.from("approved_customers").select("user_id, company_name"),
    ]);

    const error = logs.error || customers.error;
    if (error) {
        console.error("Activity API error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const companyByUser = new Map(
        (customers.data ?? [])
            .filter((c) => c.user_id)
            .map((c) => [c.user_id as string, c.company_name as string])
    );

    const byUser = new Map<string, CompanyActivity>();
    const termCounts = new Map<string, { term: string; count: number; noResults: number }>();
    let loginCount = 0;
    let searchCount = 0;

    // Rows are newest first
    for (const row of logs.data ?? []) {
        let entry = byUser.get(row.user_id);
        if (!entry) {
            entry = {
                user_id: row.user_id,
                company_name:
                    companyByUser.get(row.user_id) || row.company_name || "Unknown company",
                last_activity: row.created_at,
                last_login: null,
                logins: [],
                searches: [],
            };
            byUser.set(row.user_id, entry);
        }

        if (row.action_type === "LOGIN") {
            loginCount++;
            if (!entry.last_login) entry.last_login = row.created_at;
            entry.logins.push(row.created_at);
            continue;
        }

        const details = (row.action_details ?? {}) as {
            search_term?: string;
            results_count?: number;
        };
        const term = (details.search_term || "").trim();
        if (!term) continue;

        searchCount++;
        const results = typeof details.results_count === "number" ? details.results_count : null;
        entry.searches.push({ term, results, at: row.created_at });

        const key = term.toLowerCase();
        const t = termCounts.get(key) ?? { term, count: 0, noResults: 0 };
        t.count++;
        if (results === 0) t.noResults++;
        termCounts.set(key, t);
    }

    const companies = [...byUser.values()].sort((a, b) =>
        b.last_activity.localeCompare(a.last_activity)
    );

    const topSearches = [...termCounts.values()]
        .sort((a, b) => b.count - a.count)
        .slice(0, 15);

    return NextResponse.json({
        companies,
        topSearches,
        summary: {
            logins: loginCount,
            searches: searchCount,
            activeCustomers: companies.length,
        },
    });
}
