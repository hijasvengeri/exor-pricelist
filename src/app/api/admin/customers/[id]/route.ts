import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../../../../lib/adminAuth";
import { getSupabaseAdmin } from "../../../../../lib/supabaseAdmin";

interface UpdateCustomerBody {
    is_active?: boolean;
    password?: string;
}

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const check = await requireAdmin(request);
    if (!check.ok) return check.response;

    const { id } = await params;

    let body: UpdateCustomerBody;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const admin = getSupabaseAdmin();

    const { data: customer, error: findError } = await admin
        .from("approved_customers")
        .select("*")
        .eq("id", id)
        .maybeSingle();

    if (findError || !customer) {
        return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    }

    // Reset password
    if (typeof body.password === "string") {
        if (body.password.length < 8) {
            return NextResponse.json(
                { error: "Password must be at least 8 characters." },
                { status: 400 }
            );
        }

        if (!customer.user_id) {
            return NextResponse.json(
                { error: "This customer has no login account." },
                { status: 400 }
            );
        }

        const { error } = await admin.auth.admin.updateUserById(
            customer.user_id,
            { password: body.password }
        );

        if (error) {
            console.error("Reset password error:", error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({
            customer,
            username: customer.username,
            password: body.password,
        });
    }

    // Enable / disable
    if (typeof body.is_active === "boolean") {
        if (customer.user_id) {
            const { error: banError } =
                await admin.auth.admin.updateUserById(customer.user_id, {
                    ban_duration: body.is_active ? "none" : "876000h",
                });

            if (banError) {
                console.error("Update ban error:", banError);
                return NextResponse.json({ error: banError.message }, { status: 500 });
            }
        }

        const { data: updated, error } = await admin
            .from("approved_customers")
            .update({ is_active: body.is_active })
            .eq("id", id)
            .select()
            .single();

        if (error) {
            console.error("Update approved customer error:", error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ customer: updated });
    }

    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
}
