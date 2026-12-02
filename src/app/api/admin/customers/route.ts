import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/adminAuth";
import { getSupabaseAdmin } from "../../../../lib/supabaseAdmin";
import {
    isValidUsername,
    normalizeUsername,
    usernameToEmail,
} from "../../../../lib/customerUsername";

export async function GET(request: NextRequest) {
    const check = await requireAdmin(request);
    if (!check.ok) return check.response;

    const admin = getSupabaseAdmin();

    const { data, error } = await admin
        .from("approved_customers")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("List approved customers error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Last login per customer (from the activity log)
    const lastLogin = new Map<string, string>();
    const { data: logins, error: loginError } = await admin
        .from("customer_activity_logs")
        .select("user_id, created_at")
        .eq("action_type", "LOGIN")
        .order("created_at", { ascending: false })
        .limit(5000);

    if (loginError) {
        console.error("Last login lookup error:", loginError);
    }

    for (const row of logins ?? []) {
        if (!lastLogin.has(row.user_id)) lastLogin.set(row.user_id, row.created_at);
    }

    const customers = (data ?? []).map((c) => ({
        ...c,
        last_login_at: c.user_id ? lastLogin.get(c.user_id) ?? null : null,
    }));

    return NextResponse.json({ customers });
}

interface CreateCustomerBody {
    username?: string;
    password?: string;
    companyName?: string;
    contactName?: string;
    email?: string;
    mobileNumber?: string;
    notes?: string;
}

export async function POST(request: NextRequest) {
    const check = await requireAdmin(request);
    if (!check.ok) return check.response;

    let body: CreateCustomerBody;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const username = normalizeUsername(body.username || "");
    const password = body.password || "";
    const companyName = (body.companyName || "").trim();
    const contactName = (body.contactName || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const mobileNumber = (body.mobileNumber || "").trim();
    const notes = (body.notes || "").trim();

    if (!companyName) {
        return NextResponse.json({ error: "Company name is required." }, { status: 400 });
    }
    if (!isValidUsername(username)) {
        return NextResponse.json(
            {
                error:
                    "Username must be 3-30 characters: lowercase letters, numbers, dot, dash or underscore.",
            },
            { status: 400 }
        );
    }
    if (password.length < 8) {
        return NextResponse.json(
            { error: "Password must be at least 8 characters." },
            { status: 400 }
        );
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json({ error: "Contact email is not valid." }, { status: 400 });
    }
    if (mobileNumber && !/^\d{10}$/.test(mobileNumber)) {
        return NextResponse.json(
            { error: "Mobile number must be 10 digits." },
            { status: 400 }
        );
    }

    const admin = getSupabaseAdmin();

    const { data: existing } = await admin
        .from("approved_customers")
        .select("id")
        .eq("username", username)
        .maybeSingle();

    if (existing) {
        return NextResponse.json(
            { error: "This username is already taken." },
            { status: 409 }
        );
    }

    // Create the login account
    const { data: created, error: createError } =
        await admin.auth.admin.createUser({
            email: usernameToEmail(username),
            password,
            email_confirm: true,
            user_metadata: {
                username,
                customer_name: contactName,
                company_name: companyName,
                mobile_number: mobileNumber,
                email,
            },
        });

    if (createError || !created.user) {
        console.error("Create customer auth user error:", createError);
        const msg = createError?.message || "Unable to create the account.";
        const status = msg.toLowerCase().includes("already") ? 409 : 500;
        return NextResponse.json(
            { error: status === 409 ? "This username is already taken." : msg },
            { status }
        );
    }

    // Save the approved customer details
    const { data: customer, error: insertError } = await admin
        .from("approved_customers")
        .insert({
            user_id: created.user.id,
            username,
            company_name: companyName,
            contact_name: contactName || null,
            email: email || null,
            mobile_number: mobileNumber || null,
            notes: notes || null,
            is_active: true,
            created_by: check.user.email ?? null,
        })
        .select()
        .single();

    if (insertError) {
        console.error("Insert approved customer error:", insertError);
        // Roll back so we don't leave a login without an approval row
        await admin.auth.admin.deleteUser(created.user.id);
        return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ customer, username, password });
}
