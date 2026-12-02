import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/adminAuth";
import { getSupabaseAdmin } from "../../../../lib/supabaseAdmin";

// Lists access requests: all pending ones plus the 50 most recent reviewed ones.
export async function GET(request: NextRequest) {
    const check = await requireAdmin(request);
    if (!check.ok) return check.response;

    const admin = getSupabaseAdmin();

    const [pending, reviewed] = await Promise.all([
        admin
            .from("access_requests")
            .select("*")
            .eq("status", "pending")
            .order("created_at", { ascending: true }),
        admin
            .from("access_requests")
            .select("*")
            .neq("status", "pending")
            .order("reviewed_at", { ascending: false })
            .limit(50),
    ]);

    const error = pending.error || reviewed.error;
    if (error) {
        console.error("List access requests error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
        pending: pending.data ?? [],
        reviewed: reviewed.data ?? [],
    });
}
