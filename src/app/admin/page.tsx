import { redirect } from "next/navigation";

// /admin opens the Requests page
export default function AdminIndexPage() {
    redirect("/admin/requests");
}
