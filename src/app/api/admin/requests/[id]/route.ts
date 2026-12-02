import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../../../../lib/adminAuth";
import { getSupabaseAdmin } from "../../../../../lib/supabaseAdmin";
import {
    isValidUsername,
    normalizeUsername,
    usernameToEmail,
} from "../../../../../lib/customerUsername";

interface RequestFields {
    username?: string;
    company_name?: string;
    contact_name?: string;
    email?: string;
    mobile_number?: string;
    address?: string;
    gst_number?: string;
    message?: string;
}

interface ReviewBody {
    action?: "approve" | "reject" | "update";
    reason?: string;
    fields?: RequestFields;
}

// Approve or reject a pending access request.
export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const check = await requireAdmin(request);
    if (!check.ok) return check.response;

    const { id } = await params;

    let body: ReviewBody;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    if (body.action !== "approve" && body.action !== "reject" && body.action !== "update") {
        return NextResponse.json({ error: "Unknown action." }, { status: 400 });
    }

    const admin = getSupabaseAdmin();

    const { data: req, error: findError } = await admin
        .from("access_requests")
        .select("*")
        .eq("id", id)
        .maybeSingle();

    if (findError || !req) {
        return NextResponse.json({ error: "Request not found." }, { status: 404 });
    }

    if (req.status !== "pending") {
        return NextResponse.json(
            { error: `This request was already ${req.status}.` },
            { status: 409 }
        );
    }

    // ---------------- UPDATE (edit before approving) ----------------
    if (body.action === "update") {
        const f = body.fields || {};
        const bad = (error: string, status = 400) =>
            NextResponse.json({ error }, { status });

        const username = normalizeUsername(f.username ?? req.username);
        const companyName = (f.company_name ?? req.company_name).trim().slice(0, 200);
        const contactName = (f.contact_name ?? req.contact_name).trim().slice(0, 120);
        const email = (f.email ?? req.email).trim().toLowerCase().slice(0, 200);
        const mobileNumber = (f.mobile_number ?? req.mobile_number).trim();
        const address = (f.address ?? req.address).trim().slice(0, 600);
        const gstNumber = (f.gst_number ?? req.gst_number ?? "").trim().toUpperCase().slice(0, 20);
        const message = (f.message ?? req.message ?? "").trim().slice(0, 1000);

        if (!companyName) return bad("Company name is required.");
        if (!contactName) return bad("Contact person is required.");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("Email address is not valid.");
        if (!/^\d{10}$/.test(mobileNumber)) return bad("Mobile number must be 10 digits.");
        if (!address) return bad("Address is required.");
        if (!isValidUsername(username)) {
            return bad(
                "Username must be 3-30 characters: lowercase letters, numbers, dot, dash or underscore."
            );
        }

        const usernameChanged = username !== req.username;

        if (usernameChanged) {
            const [{ data: takenCustomer }, { data: takenRequest }] = await Promise.all([
                admin.from("approved_customers").select("id").eq("username", username).maybeSingle(),
                admin
                    .from("access_requests")
                    .select("id")
                    .eq("username", username)
                    .eq("status", "pending")
                    .neq("id", id)
                    .maybeSingle(),
            ]);

            if (takenCustomer || takenRequest) {
                return bad("This username is already taken.", 409);
            }
        }

        // Keep the locked login in sync (its email is derived from the username)
        if (req.user_id) {
            const { error: authError } = await admin.auth.admin.updateUserById(req.user_id, {
                ...(usernameChanged
                    ? { email: usernameToEmail(username), email_confirm: true }
                    : {}),
                user_metadata: {
                    username,
                    customer_name: contactName,
                    company_name: companyName,
                    mobile_number: mobileNumber,
                    email,
                },
            });

            if (authError) {
                console.error("Update request auth user error:", authError);
                const msg = authError.message.toLowerCase();
                return bad(
                    msg.includes("already") ? "This username is already taken." : authError.message,
                    msg.includes("already") ? 409 : 500
                );
            }
        }

        const { data: updated, error } = await admin
            .from("access_requests")
            .update({
                username,
                company_name: companyName,
                contact_name: contactName,
                email,
                mobile_number: mobileNumber,
                address,
                gst_number: gstNumber || null,
                message: message || null,
            })
            .eq("id", id)
            .select()
            .single();

        if (error) {
            console.error("Update request error:", error);
            if (error.code === "23505") return bad("This username is already taken.", 409);
            return bad(error.message, 500);
        }

        return NextResponse.json({ request: updated });
    }

    const reviewedBy = check.user.email ?? null;
    const reviewedAt = new Date().toISOString();

    // ---------------- REJECT ----------------
    if (body.action === "reject") {
        if (req.user_id) {
            // Remove the locked login so the username is free again
            const { error } = await admin.auth.admin.deleteUser(req.user_id);
            if (error) {
                console.error("Reject deleteUser error:", error);
                return NextResponse.json({ error: error.message }, { status: 500 });
            }
        }

        const { data: updated, error } = await admin
            .from("access_requests")
            .update({
                status: "rejected",
                reject_reason: (body.reason || "").trim() || null,
                reviewed_by: reviewedBy,
                reviewed_at: reviewedAt,
                user_id: null,
            })
            .eq("id", id)
            .select()
            .single();

        if (error) {
            console.error("Reject update error:", error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ request: updated });
    }

    // ---------------- APPROVE ----------------
    if (!req.user_id) {
        return NextResponse.json(
            { error: "This request has no login account. Please ask the customer to request again." },
            { status: 400 }
        );
    }

    const { data: taken } = await admin
        .from("approved_customers")
        .select("id")
        .eq("username", req.username)
        .maybeSingle();

    if (taken) {
        return NextResponse.json(
            { error: "An approved customer with this username already exists." },
            { status: 409 }
        );
    }

    const { data: customer, error: insertError } = await admin
        .from("approved_customers")
        .insert({
            user_id: req.user_id,
            username: req.username,
            company_name: req.company_name,
            contact_name: req.contact_name,
            email: req.email,
            mobile_number: req.mobile_number,
            address: req.address,
            gst_number: req.gst_number,
            notes: req.message,
            is_active: true,
            created_by: reviewedBy,
        })
        .select()
        .single();

    if (insertError) {
        console.error("Approve insert error:", insertError);
        return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    // Unlock the login
    const { error: unbanError } = await admin.auth.admin.updateUserById(req.user_id, {
        ban_duration: "none",
    });

    if (unbanError) {
        console.error("Approve unban error:", unbanError);
        await admin.from("approved_customers").delete().eq("id", customer.id);
        return NextResponse.json({ error: unbanError.message }, { status: 500 });
    }

    const { data: updated, error: updateError } = await admin
        .from("access_requests")
        .update({
            status: "approved",
            reviewed_by: reviewedBy,
            reviewed_at: reviewedAt,
        })
        .eq("id", id)
        .select()
        .single();

    if (updateError) {
        console.error("Approve status update error:", updateError);
    }

    return NextResponse.json({ request: updated ?? req, customer });
}
