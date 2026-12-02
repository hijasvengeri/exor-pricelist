import { NextRequest, NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "./supabaseAdmin";

export function getAdminEmails() {
    return (process.env.ADMIN_EMAILS || "")
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined) {
    return !!email && getAdminEmails().includes(email.toLowerCase());
}

type AdminCheck =
    | { ok: true; user: User }
    | { ok: false; response: NextResponse };

/**
 * Validates the Bearer token on the request and checks that the user
 * is listed in ADMIN_EMAILS.
 */
export async function requireAdmin(
    request: NextRequest
): Promise<AdminCheck> {
    const authHeader = request.headers.get("authorization");

    if (!authHeader?.startsWith("Bearer ")) {
        return {
            ok: false,
            response: NextResponse.json(
                { error: "Missing authorization token" },
                { status: 401 }
            ),
        };
    }

    const accessToken = authHeader.substring("Bearer ".length);

    const missing = [
        !process.env.SUPABASE_SERVICE_ROLE_KEY && "SUPABASE_SERVICE_ROLE_KEY",
        !process.env.ADMIN_EMAILS && "ADMIN_EMAILS",
    ].filter(Boolean);

    if (missing.length > 0) {
        console.error(
            `Admin check failed: missing environment variable(s): ${missing.join(", ")}`
        );
        return {
            ok: false,
            response: NextResponse.json(
                {
                    error: `Server is missing environment variable(s): ${missing.join(", ")}`,
                },
                { status: 500 }
            ),
        };
    }

    const {
        data: { user },
        error,
    } = await getSupabaseAdmin().auth.getUser(accessToken);

    if (error || !user) {
        return {
            ok: false,
            response: NextResponse.json(
                { error: "Invalid session" },
                { status: 401 }
            ),
        };
    }

    if (!isAdminEmail(user.email)) {
        return {
            ok: false,
            response: NextResponse.json(
                { error: "Not authorised" },
                { status: 403 }
            ),
        };
    }

    return { ok: true, user };
}
