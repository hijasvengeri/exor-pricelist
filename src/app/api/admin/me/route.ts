import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/adminAuth";

// Lets the browser ask "is the logged-in user an admin?" without
// exposing the ADMIN_EMAILS list.
export async function GET(request: NextRequest) {
    const check = await requireAdmin(request);

    if (!check.ok && check.response.status === 500) {
        // Pass configuration errors through so they are visible
        return check.response;
    }

    return NextResponse.json({ isAdmin: check.ok });
}
