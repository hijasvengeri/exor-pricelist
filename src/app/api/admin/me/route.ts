import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/adminAuth";

// Lets the browser ask "is the logged-in user an admin?" without
// exposing the ADMIN_EMAILS list.
export async function GET(request: NextRequest) {
    const check = await requireAdmin(request);
    return NextResponse.json({ isAdmin: check.ok });
}
