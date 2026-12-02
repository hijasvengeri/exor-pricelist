import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabaseClient";

export interface ApprovedCustomerRow {
    id: string;
    username: string;
    company_name: string;
    is_active: boolean;
}

export type AccessResult =
    | { kind: "customer"; customer: ApprovedCustomerRow }
    | { kind: "admin" }
    | { kind: "denied" };

/** Decides whether a logged-in user is an approved customer, an admin, or neither. */
export async function resolveAccess(session: Session): Promise<AccessResult> {
    const { data: customer, error } = await supabase
        .from("approved_customers")
        .select("id, username, company_name, is_active")
        .eq("user_id", session.user.id)
        .maybeSingle();

    if (error) {
        console.error(
            `Approved customer check error: [${error.code}] ${error.message}`,
            error.hint ?? ""
        );
    }

    if (customer?.is_active) {
        return { kind: "customer", customer };
    }

    try {
        const res = await fetch("/api/admin/me", {
            headers: { Authorization: `Bearer ${session.access_token}` },
        });
        const json = await res.json();
        if (json.isAdmin) {
            return { kind: "admin" };
        }
    } catch (err) {
        console.error("Admin check error:", err);
    }

    return { kind: "denied" };
}
