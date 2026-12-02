"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { AccessRequest, formatDateTime, PageHead, useAdmin } from "../shared";

const EMPTY_EDIT = {
    username: "",
    company_name: "",
    contact_name: "",
    email: "",
    mobile_number: "",
    address: "",
    gst_number: "",
    message: "",
};

export default function RequestsPage() {
    const { apiFetch, refreshPendingCount } = useAdmin();

    const [pendingRequests, setPendingRequests] = useState<AccessRequest[]>([]);
    const [reviewedRequests, setReviewedRequests] = useState<AccessRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [showReviewed, setShowReviewed] = useState(false);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [error, setError] = useState("");

    const [editTarget, setEditTarget] = useState<AccessRequest | null>(null);
    const [editForm, setEditForm] = useState(EMPTY_EDIT);
    const [editError, setEditError] = useState("");
    const [editSaving, setEditSaving] = useState(false);

    const loadRequests = useCallback(async () => {
        setLoading(true);
        const { res, json } = await apiFetch("/api/admin/requests");
        setLoading(false);

        if (!res.ok) {
            setError(
                json.error ||
                    "Unable to load access requests. Make sure access_requests.sql has been run in Supabase."
            );
            return;
        }

        setError("");
        setPendingRequests(json.pending || []);
        setReviewedRequests(json.reviewed || []);
        refreshPendingCount();
    }, [apiFetch, refreshPendingCount]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadRequests();
    }, [loadRequests]);

    const handleReview = async (req: AccessRequest, action: "approve" | "reject") => {
        let reason = "";

        if (action === "approve") {
            if (!confirm(`Approve access for ${req.company_name} (username: ${req.username})?`)) {
                return;
            }
        } else {
            const input = prompt(
                `Reject the request from ${req.company_name}?\n\nOptional: enter a reason (for your records).`
            );
            if (input === null) return;
            reason = input;
        }

        setBusyId(req.id);
        const { res, json } = await apiFetch(`/api/admin/requests/${req.id}`, {
            method: "PATCH",
            body: JSON.stringify({ action, reason }),
        });
        setBusyId(null);

        if (!res.ok) {
            alert(json.error || `Unable to ${action} this request.`);
            return;
        }

        await loadRequests();
    };

    const openEditDialog = (req: AccessRequest) => {
        setEditTarget(req);
        setEditError("");
        setEditForm({
            username: req.username,
            company_name: req.company_name,
            contact_name: req.contact_name,
            email: req.email,
            mobile_number: req.mobile_number,
            address: req.address,
            gst_number: req.gst_number ?? "",
            message: req.message ?? "",
        });
    };

    const closeEditDialog = () => {
        if (editSaving) return;
        setEditTarget(null);
        setEditError("");
    };

    const setEditField = (key: keyof typeof EMPTY_EDIT, value: string) =>
        setEditForm((f) => ({ ...f, [key]: value }));

    const handleEditSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!editTarget) return;

        setEditError("");
        setEditSaving(true);
        const { res, json } = await apiFetch(`/api/admin/requests/${editTarget.id}`, {
            method: "PATCH",
            body: JSON.stringify({ action: "update", fields: editForm }),
        });
        setEditSaving(false);

        if (!res.ok) {
            setEditError(json.error || "Unable to save changes.");
            return;
        }

        setPendingRequests((list) => list.map((r) => (r.id === editTarget.id ? json.request : r)));
        setEditTarget(null);
    };

    return (
        <>
            <PageHead
                title={
                    <>
                        Access requests
                        {pendingRequests.length > 0 && (
                            <span className="adm-count">{pendingRequests.length}</span>
                        )}
                    </>
                }
                description="New customers who asked for a login from the login page."
            />

            <section className="adm-card">
                <div className="adm-list-head">
                    <div>
                        <h2>Pending</h2>
                    </div>
                    <button
                        className="adm-btn adm-ghost adm-small"
                        onClick={() => loadRequests()}
                        disabled={loading}
                    >
                        {loading ? "Loading..." : "Refresh"}
                    </button>
                </div>

                {error && <div className="adm-error">{error}</div>}

                {pendingRequests.length === 0 ? (
                    <div className="adm-empty">{loading ? "Loading..." : "No pending requests."}</div>
                ) : (
                    <div className="adm-requests">
                        {pendingRequests.map((r) => (
                            <div key={r.id} className="adm-request">
                                <div className="adm-request-head">
                                    <div>
                                        <div className="adm-request-company">{r.company_name}</div>
                                        <div className="adm-muted">Requested {formatDateTime(r.created_at)}</div>
                                    </div>
                                    <span className="adm-badge pending">Pending</span>
                                </div>

                                <dl className="adm-details">
                                    <div>
                                        <dt>Username</dt>
                                        <dd className="adm-mono">{r.username}</dd>
                                    </div>
                                    <div>
                                        <dt>Contact person</dt>
                                        <dd>{r.contact_name}</dd>
                                    </div>
                                    <div>
                                        <dt>Mobile</dt>
                                        <dd>
                                            <a href={`tel:${r.mobile_number}`}>{r.mobile_number}</a>
                                        </dd>
                                    </div>
                                    <div>
                                        <dt>Email</dt>
                                        <dd>
                                            <a href={`mailto:${r.email}`}>{r.email}</a>
                                        </dd>
                                    </div>
                                    {r.gst_number && (
                                        <div>
                                            <dt>GST number</dt>
                                            <dd className="adm-mono">{r.gst_number}</dd>
                                        </div>
                                    )}
                                    <div className="adm-details-full">
                                        <dt>Address</dt>
                                        <dd className="adm-pre">{r.address}</dd>
                                    </div>
                                    {r.message && (
                                        <div className="adm-details-full">
                                            <dt>Message</dt>
                                            <dd className="adm-pre">{r.message}</dd>
                                        </div>
                                    )}
                                </dl>

                                <div className="adm-request-actions">
                                    <button
                                        className="adm-btn adm-ghost adm-small"
                                        onClick={() => openEditDialog(r)}
                                        disabled={busyId === r.id}
                                    >
                                        Edit
                                    </button>
                                    <button
                                        className="adm-btn adm-danger adm-small"
                                        onClick={() => handleReview(r, "reject")}
                                        disabled={busyId === r.id}
                                    >
                                        Reject
                                    </button>
                                    <button
                                        className="adm-btn adm-primary adm-small"
                                        onClick={() => handleReview(r, "approve")}
                                        disabled={busyId === r.id}
                                    >
                                        {busyId === r.id ? "Working..." : "Approve"}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {reviewedRequests.length > 0 && (
                <section className="adm-card">
                    <div className="adm-list-head" style={{ marginBottom: showReviewed ? 14 : 0 }}>
                        <div>
                            <h2>Recently reviewed</h2>
                            <p className="adm-desc" style={{ margin: 0 }}>
                                Last {reviewedRequests.length} approved or rejected requests.
                            </p>
                        </div>
                        <button className="adm-btn adm-ghost adm-small" onClick={() => setShowReviewed((v) => !v)}>
                            {showReviewed ? "Hide" : "Show"}
                        </button>
                    </div>

                    {showReviewed && (
                        <div className="adm-table-wrap">
                            <table className="adm-table">
                                <thead>
                                    <tr>
                                        <th>Company</th>
                                        <th>Username</th>
                                        <th>Contact</th>
                                        <th>Status</th>
                                        <th>Reviewed</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {reviewedRequests.map((r) => (
                                        <tr key={r.id}>
                                            <td className="adm-strong">{r.company_name}</td>
                                            <td className="adm-mono">{r.username}</td>
                                            <td>
                                                <div>{r.contact_name}</div>
                                                <div className="adm-muted">{r.mobile_number}</div>
                                            </td>
                                            <td>
                                                <span className={`adm-badge ${r.status === "approved" ? "on" : "rejected"}`}>
                                                    {r.status === "approved" ? "Approved" : "Rejected"}
                                                </span>
                                                {r.reject_reason && <div className="adm-muted">{r.reject_reason}</div>}
                                            </td>
                                            <td className="adm-muted">{formatDateTime(r.reviewed_at)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}

            {editTarget && (
                <div className="adm-overlay" onClick={closeEditDialog}>
                    <form
                        className="adm-dialog adm-dialog-wide"
                        onClick={(e) => e.stopPropagation()}
                        onSubmit={handleEditSubmit}
                    >
                        <h2>Edit request</h2>
                        <p className="adm-desc">
                            Correct the details before approving. Changing the username also changes what the
                            customer types to log in. Their password stays the same.
                        </p>

                        <div className="adm-grid">
                            <div className="adm-full">
                                <label className="adm-label" htmlFor="ed-company">
                                    Company name <span className="adm-req">*</span>
                                </label>
                                <input
                                    id="ed-company"
                                    className="adm-input"
                                    value={editForm.company_name}
                                    onChange={(e) => setEditField("company_name", e.target.value)}
                                    disabled={editSaving}
                                    required
                                />
                            </div>

                            <div>
                                <label className="adm-label" htmlFor="ed-username">
                                    Username <span className="adm-req">*</span>
                                </label>
                                <input
                                    id="ed-username"
                                    className="adm-input mono"
                                    value={editForm.username}
                                    onChange={(e) =>
                                        setEditField(
                                            "username",
                                            e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 30)
                                        )
                                    }
                                    disabled={editSaving}
                                    required
                                />
                            </div>

                            <div>
                                <label className="adm-label" htmlFor="ed-contact">
                                    Contact person <span className="adm-req">*</span>
                                </label>
                                <input
                                    id="ed-contact"
                                    className="adm-input"
                                    value={editForm.contact_name}
                                    onChange={(e) => setEditField("contact_name", e.target.value)}
                                    disabled={editSaving}
                                    required
                                />
                            </div>

                            <div>
                                <label className="adm-label" htmlFor="ed-mobile">
                                    Mobile number <span className="adm-req">*</span>
                                </label>
                                <input
                                    id="ed-mobile"
                                    type="tel"
                                    inputMode="numeric"
                                    className="adm-input"
                                    value={editForm.mobile_number}
                                    onChange={(e) =>
                                        setEditField("mobile_number", e.target.value.replace(/\D/g, "").slice(0, 10))
                                    }
                                    disabled={editSaving}
                                    required
                                />
                            </div>

                            <div>
                                <label className="adm-label" htmlFor="ed-email">
                                    Email <span className="adm-req">*</span>
                                </label>
                                <input
                                    id="ed-email"
                                    type="email"
                                    className="adm-input"
                                    value={editForm.email}
                                    onChange={(e) => setEditField("email", e.target.value)}
                                    disabled={editSaving}
                                    required
                                />
                            </div>

                            <div>
                                <label className="adm-label" htmlFor="ed-gst">
                                    GST number
                                </label>
                                <input
                                    id="ed-gst"
                                    className="adm-input mono"
                                    value={editForm.gst_number}
                                    onChange={(e) => setEditField("gst_number", e.target.value.toUpperCase().slice(0, 15))}
                                    disabled={editSaving}
                                />
                            </div>

                            <div className="adm-full">
                                <label className="adm-label" htmlFor="ed-address">
                                    Address <span className="adm-req">*</span>
                                </label>
                                <textarea
                                    id="ed-address"
                                    className="adm-input"
                                    value={editForm.address}
                                    onChange={(e) => setEditField("address", e.target.value)}
                                    disabled={editSaving}
                                    required
                                />
                            </div>

                            <div className="adm-full">
                                <label className="adm-label" htmlFor="ed-message">
                                    Message / notes
                                </label>
                                <textarea
                                    id="ed-message"
                                    className="adm-input"
                                    value={editForm.message}
                                    onChange={(e) => setEditField("message", e.target.value)}
                                    disabled={editSaving}
                                />
                            </div>
                        </div>

                        {editError && <div className="adm-error">{editError}</div>}

                        <div className="adm-dialog-actions">
                            <button type="button" className="adm-btn adm-ghost" onClick={closeEditDialog} disabled={editSaving}>
                                Cancel
                            </button>
                            <button type="submit" className="adm-btn adm-primary" disabled={editSaving}>
                                {editSaving ? "Saving..." : "Save changes"}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
}
