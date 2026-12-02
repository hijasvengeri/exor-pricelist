"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import {
    Credentials,
    CredentialsBox,
    generatePassword,
    PageHead,
    slugify,
    useAdmin,
} from "../shared";

export default function CreateLoginPage() {
    const { apiFetch } = useAdmin();

    const [companyName, setCompanyName] = useState("");
    const [contactName, setContactName] = useState("");
    const [email, setEmail] = useState("");
    const [mobileNumber, setMobileNumber] = useState("");
    const [notes, setNotes] = useState("");
    const [username, setUsername] = useState("");
    const [usernameEdited, setUsernameEdited] = useState(false);
    const [password, setPassword] = useState(() => generatePassword());

    const [saving, setSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [credentials, setCredentials] = useState<Credentials | null>(null);

    const handleCompanyChange = (value: string) => {
        setCompanyName(value);
        if (!usernameEdited) setUsername(slugify(value));
    };

    const resetForm = () => {
        setCompanyName("");
        setContactName("");
        setEmail("");
        setMobileNumber("");
        setNotes("");
        setUsername("");
        setUsernameEdited(false);
        setPassword(generatePassword());
    };

    const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setErrorMessage("");
        setCredentials(null);

        setSaving(true);
        const { res, json } = await apiFetch("/api/admin/customers", {
            method: "POST",
            body: JSON.stringify({ username, password, companyName, contactName, email, mobileNumber, notes }),
        });
        setSaving(false);

        if (!res.ok) {
            setErrorMessage(json.error || "Unable to create customer.");
            return;
        }

        setCredentials({
            company: json.customer.company_name,
            username: json.username,
            password: json.password,
            isReset: false,
        });
        resetForm();
    };

    return (
        <>
            <PageHead
                title="Create customer login"
                description="Create a username and password for a company yourself. They can log in straight away."
            />

            {credentials && (
                <CredentialsBox credentials={credentials} onDismiss={() => setCredentials(null)} />
            )}

            <section className="adm-card">
                <form onSubmit={handleCreate}>
                    <div className="adm-grid">
                        <div>
                            <label className="adm-label" htmlFor="companyName">
                                Company name <span className="adm-req">*</span>
                            </label>
                            <input
                                id="companyName"
                                className="adm-input"
                                value={companyName}
                                onChange={(e) => handleCompanyChange(e.target.value)}
                                placeholder="e.g. City Care Hospital"
                                disabled={saving}
                                required
                            />
                        </div>

                        <div>
                            <label className="adm-label" htmlFor="contactName">
                                Contact person
                            </label>
                            <input
                                id="contactName"
                                className="adm-input"
                                value={contactName}
                                onChange={(e) => setContactName(e.target.value)}
                                placeholder="Name of the person"
                                disabled={saving}
                            />
                        </div>

                        <div>
                            <label className="adm-label" htmlFor="email">
                                Contact email
                            </label>
                            <input
                                id="email"
                                type="email"
                                className="adm-input"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="customer@company.com"
                                disabled={saving}
                            />
                        </div>

                        <div>
                            <label className="adm-label" htmlFor="mobile">
                                Mobile number
                            </label>
                            <input
                                id="mobile"
                                type="tel"
                                inputMode="numeric"
                                className="adm-input"
                                value={mobileNumber}
                                onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
                                placeholder="10-digit mobile number"
                                disabled={saving}
                            />
                        </div>

                        <div>
                            <label className="adm-label" htmlFor="username">
                                Username <span className="adm-req">*</span>
                            </label>
                            <input
                                id="username"
                                className="adm-input mono"
                                value={username}
                                onChange={(e) => {
                                    setUsernameEdited(true);
                                    setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 30));
                                }}
                                placeholder="city-care-hospital"
                                disabled={saving}
                                required
                            />
                            <div className="adm-hint">3–30 characters: a–z, 0–9, dot, dash, underscore</div>
                        </div>

                        <div>
                            <label className="adm-label" htmlFor="password">
                                Password <span className="adm-req">*</span>
                            </label>
                            <div className="adm-row">
                                <input
                                    id="password"
                                    className="adm-input mono"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    disabled={saving}
                                    required
                                    minLength={8}
                                />
                                <button
                                    type="button"
                                    className="adm-btn adm-ghost"
                                    onClick={() => setPassword(generatePassword())}
                                    disabled={saving}
                                >
                                    Generate
                                </button>
                            </div>
                            <div className="adm-hint">At least 8 characters</div>
                        </div>

                        <div className="adm-full">
                            <label className="adm-label" htmlFor="notes">
                                Notes
                            </label>
                            <textarea
                                id="notes"
                                className="adm-input"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Address, GST no., sales rep, etc. (optional)"
                                disabled={saving}
                            />
                        </div>
                    </div>

                    {errorMessage && <div className="adm-error">{errorMessage}</div>}

                    <div className="adm-actions" style={{ justifyContent: "space-between", alignItems: "center" }}>
                        <Link href="/admin/customers" className="adm-link-btn" style={{ margin: 0 }}>
                            View all customers →
                        </Link>
                        <button type="submit" className="adm-btn adm-primary" disabled={saving}>
                            {saving ? "Creating..." : "Create login"}
                        </button>
                    </div>
                </form>
            </section>
        </>
    );
}
