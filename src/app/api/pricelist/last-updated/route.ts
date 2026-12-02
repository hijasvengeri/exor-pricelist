import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../lib/supabaseAdmin";

// Returns only the time of the latest APPROVED price change.
// The activity_logs table itself is never exposed to customers.
export async function GET(request: NextRequest) {
    try {
        const authHeader = request.headers.get("authorization");

        if (!authHeader?.startsWith("Bearer ")) {
            return NextResponse.json({ error: "Missing authorization token" }, { status: 401 });
        }

        const accessToken = authHeader.substring("Bearer ".length);
        const admin = getSupabaseAdmin();

        const {
            data: { user },
            error: userError,
        } = await admin.auth.getUser(accessToken);

        if (userError || !user) {
            return NextResponse.json({ error: "Invalid session" }, { status: 401 });
        }

        const { data: customer } = await admin
            .from("approved_customers")
            .select("id")
            .eq("user_id", user.id)
            .eq("is_active", true)
            .maybeSingle();

        if (!customer) {
            return NextResponse.json({ error: "Not authorised" }, { status: 403 });
        }

        const { data, error } = await admin
            .from("activity_logs")
            .select("created_at")
            .eq("action_type", "APPROVED")
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

        if (error) {
            console.error("Last updated query error:", error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ lastUpdated: data?.created_at ?? null });
    } catch (error) {
        console.error("Last updated API error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
