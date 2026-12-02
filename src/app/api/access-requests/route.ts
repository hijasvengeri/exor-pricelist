import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../lib/supabaseAdmin";
import {
    isValidUsername,
    normalizeUsername,
    usernameToEmail,
} from "../../../lib/customerUsername";

// Locked until approved (~100 years)
const LOCKED = "876000h";

interface AccessRequestBody {
    username?: string;
    password?: string;
    companyName?: string;
    contactName?: string;
    email?: string;
    mobileNumber?: string;
    address?: string;
    gstNumber?: string;
    message?: string;
    website?: string; // honeypot - must stay empty
}

const bad = (error: string, status = 400) =>
    NextResponse.json({ error }, { status });

// Public endpoint: a new customer requests a login.
export async function POST(request: NextRequest) {
    let body: AccessRequestBody;
    try {
        body = await request.json();
    } catch {
        return bad("Invalid request.");
    }

    // Bots fill hidden fields; pretend success and do nothing
    if (body.website) {
        return NextResponse.json({ success: true });
    }

    const username = normalizeUsername(body.username || "");
    const password = body.password || "";
    const companyName = (body.companyName || "").trim().slice(0, 200);
    const contactName = (body.contactName || "").trim().slice(0, 120);
    const email = (body.email || "").trim().toLowerCase().slice(0, 200);
    const mobileNumber = (body.mobileNumber || "").trim();
    const address = (body.address || "").trim().slice(0, 600);
    const gstNumber = (body.gstNumber || "").trim().toUpperCase().slice(0, 20);
    const message = (body.message || "").trim().slice(0, 1000);

    if (!companyName) return bad("Please enter your company name.");
    if (!contactName) return bad("Please enter the contact person's name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("Please enter a valid email address.");
    if (!/^\d{10}$/.test(mobileNumber)) return bad("Please enter a valid 10-digit mobile number.");
    if (!address) return bad("Please enter your address.");
    if (!isValidUsername(username)) {
        return bad(
            "Username must be 3-30 characters: lowercase letters, numbers, dot, dash or underscore."
        );
    }
    if (password.length < 8) return bad("Password must be at least 8 characters.");

    try {
        const admin = getSupabaseAdmin();

        // Username already in use or already requested?
        const [{ data: existingCustomer }, { data: pendingRequest }] = await Promise.all([
            admin.from("approved_customers").select("id").eq("username", username).maybeSingle(),
            admin
                .from("access_requests")
                .select("id")
                .eq("username", username)
                .eq("status", "pending")
                .maybeSingle(),
        ]);

        if (existingCustomer || pendingRequest) {
            return bad("This username is already taken. Please choose another one.", 409);
        }

        // Create the login now (password is stored hashed by Supabase),
        // but keep it locked until the admin approves.
        const { data: created, error: createError } = await admin.auth.admin.createUser({
            email: usernameToEmail(username),
            password,
            email_confirm: true,
            ban_duration: LOCKED,
            user_metadata: {
                username,
                customer_name: contactName,
                company_name: companyName,
                mobile_number: mobileNumber,
                email,
            },
        });

        if (createError || !created.user) {
            const msg = createError?.message || "";
            if (msg.toLowerCase().includes("already")) {
                return bad("This username is already taken. Please choose another one.", 409);
            }
            console.error("Access request createUser error:", createError);
            return bad("Unable to submit your request. Please try again.", 500);
        }

        const { error: insertError } = await admin.from("access_requests").insert({
            user_id: created.user.id,
            username,
            company_name: companyName,
            contact_name: contactName,
            email,
            mobile_number: mobileNumber,
            address,
            gst_number: gstNumber || null,
            message: message || null,
            status: "pending",
        });

        if (insertError) {
            console.error("Access request insert error:", insertError);
            await admin.auth.admin.deleteUser(created.user.id);
            if (insertError.code === "23505") {
                return bad("This username is already taken. Please choose another one.", 409);
            }
            return bad("Unable to submit your request. Please try again.", 500);
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Access request API error:", error);
        return bad("Unable to submit your request. Please try again.", 500);
    }
}
