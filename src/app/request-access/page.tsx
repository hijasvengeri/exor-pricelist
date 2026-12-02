"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import BrandLogo from "../../components/BrandLogo";

interface FormState {
    companyName: string;
    contactName: string;
    email: string;
    mobileNumber: string;
    address: string;
    gstNumber: string;
    username: string;
    password: string;
    confirmPassword: string;
    message: string;
    website: string; // honeypot
}

const EMPTY: FormState = {
    companyName: "",
    contactName: "",
    email: "",
    mobileNumber: "",
    address: "",
    gstNumber: "",
    username: "",
    password: "",
    confirmPassword: "",
    message: "",
    website: "",
};

/** "City Care Hospital, Kochi" -> "city-care-hospital-kochi" */
function companyToUsername(company: string) {
    return company
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 30)
        .replace(/-+$/g, "");
}

function EyeIcon({ open }: { open: boolean }) {
    return open ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 3l18 18" />
            <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
            <path d="M9.9 4.2A10.7 10.7 0 0 1 12 4c5 0 8.5 4 9.5 6-.4.8-1.3 2-2.7 3.1" />
            <path d="M6.2 6.2C4.4 7.4 3.2 9 2.5 10c1 2 4.5 6 9.5 6 1 0 1.9-.2 2.8-.5" />
        </svg>
    ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
            <circle cx="12" cy="12" r="2.5" />
        </svg>
    );
}

export default function RequestAccessPage() {
    const [form, setForm] = useState<FormState>(EMPTY);
    const [usernameEdited, setUsernameEdited] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [submitted, setSubmitted] = useState(false);

    const set = (key: keyof FormState, value: string) =>
        setForm((f) => ({ ...f, [key]: value }));

    const handleCompanyChange = (value: string) => {
        setForm((f) => ({
            ...f,
            companyName: value,
            // Follow the company name until the customer edits the username
            username: usernameEdited ? f.username : companyToUsername(value),
        }));
    };

    const handleUsernameChange = (value: string) => {
        const clean = value.toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 30);
        // If cleared, go back to following the company name
        setUsernameEdited(clean !== "");
        set("username", clean);
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setErrorMessage("");

        const username = form.username.trim().toLowerCase();

        if (!form.companyName.trim()) {
            setErrorMessage("Please enter your company name.");
            return;
        }
        if (!form.contactName.trim()) {
            setErrorMessage("Please enter the contact person's name.");
            return;
        }
        if (!/^\d{10}$/.test(form.mobileNumber)) {
            setErrorMessage("Please enter a valid 10-digit mobile number.");
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
            setErrorMessage("Please enter a valid email address.");
            return;
        }
        if (!form.address.trim()) {
            setErrorMessage("Please enter your address.");
            return;
        }
        if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
            setErrorMessage(
                "Username must be 3–30 characters: lowercase letters, numbers, dot, dash or underscore."
            );
            return;
        }
        if (form.password.length < 8) {
            setErrorMessage("Password must be at least 8 characters.");
            return;
        }
        if (form.password !== form.confirmPassword) {
            setErrorMessage("Passwords do not match.");
            return;
        }

        setLoading(true);
        try {
            const res = await fetch("/api/access-requests", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    companyName: form.companyName,
                    contactName: form.contactName,
                    email: form.email,
                    mobileNumber: form.mobileNumber,
                    address: form.address,
                    gstNumber: form.gstNumber,
                    username,
                    password: form.password,
                    message: form.message,
                    website: form.website,
                }),
            });

            const json = await res.json().catch(() => ({}));

            if (!res.ok) {
                setErrorMessage(json.error || "Unable to submit your request. Please try again.");
                return;
            }

            setSubmitted(true);
            setForm(EMPTY);
            setUsernameEdited(false);
        } catch {
            setErrorMessage("Unable to submit your request. Please check your connection and try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <style jsx>{`
                * {
                    box-sizing: border-box;
                }

                /* Whole form fits in the screen; scrolls only on very small devices */
                .page {
                    height: 100dvh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 12px 16px;
                    overflow-y: auto;
                    background:
                        radial-gradient(circle at top left, rgba(37, 99, 235, 0.08), transparent 35%),
                        radial-gradient(circle at bottom right, rgba(14, 165, 233, 0.07), transparent 35%),
                        #f7f9fc;
                    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
                    color: #0f172a;
                }

                .card {
                    width: 100%;
                    max-width: 780px;
                    margin: auto;
                    background: #ffffff;
                    border: 1px solid #edf1f6;
                    border-radius: 20px;
                    padding: 20px 28px 16px;
                    box-shadow:
                        0 20px 60px rgba(15, 23, 42, 0.08),
                        0 4px 14px rgba(15, 23, 42, 0.04);
                }

                .top {
                    display: flex;
                    align-items: flex-end;
                    justify-content: space-between;
                    gap: 12px;
                    margin-bottom: 12px;
                }

                .brand {
                    margin: 0 0 2px;
                    font-size: 11.5px;
                    font-weight: 700;
                    color: #2563eb;
                    letter-spacing: 0.3px;
                }

                h1 {
                    margin: 0;
                    font-size: 21px;
                    font-weight: 750;
                    letter-spacing: -0.5px;
                }

                .intro {
                    margin: 0;
                    max-width: 300px;
                    text-align: right;
                    font-size: 11.5px;
                    line-height: 1.4;
                    color: #64748b;
                }

                .section-title {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    margin: 0 0 8px;
                    padding-bottom: 4px;
                    border-bottom: 1px solid #eef2f6;
                    font-size: 10.5px;
                    font-weight: 700;
                    text-transform: uppercase;
                    letter-spacing: 0.6px;
                    color: #64748b;
                }

                .grid {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 8px 12px;
                    margin-bottom: 12px;
                }

                .span2 {
                    grid-column: span 2;
                }

                .span3 {
                    grid-column: 1 / -1;
                }

                .label {
                    display: block;
                    margin-bottom: 3px;
                    font-size: 11px;
                    font-weight: 650;
                    color: #334155;
                }

                .req {
                    color: #dc2626;
                }

                .optional {
                    font-weight: 500;
                    color: #94a3b8;
                }

                .input {
                    width: 100%;
                    height: 36px;
                    padding: 0 11px;
                    border: 1px solid #dce3ec;
                    border-radius: 9px;
                    background: #ffffff;
                    font-family: inherit;
                    font-size: 12.5px;
                    color: #0f172a;
                    outline: none;
                    transition: border-color 0.2s ease, box-shadow 0.2s ease;
                }

                textarea.input {
                    height: 48px;
                    padding: 7px 11px;
                    resize: none;
                    line-height: 1.4;
                }

                .input::placeholder {
                    color: #a8b2c1;
                }

                .input:hover {
                    border-color: #b9c6d6;
                }

                .input:focus {
                    border-color: #2563eb;
                    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
                }

                .username-wrap {
                    position: relative;
                }

                .auto-tag {
                    position: absolute;
                    right: 8px;
                    top: 50%;
                    transform: translateY(-50%);
                    padding: 1px 7px;
                    border-radius: 999px;
                    background: #eff6ff;
                    color: #2563eb;
                    font-size: 10px;
                    font-weight: 700;
                    pointer-events: none;
                }

                .username-wrap .input {
                    padding-right: 52px;
                }

                .pass-wrap {
                    position: relative;
                }

                .pass-wrap .input {
                    padding-right: 38px;
                }

                .eye {
                    position: absolute;
                    right: 5px;
                    top: 50%;
                    transform: translateY(-50%);
                    width: 28px;
                    height: 28px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border: none;
                    border-radius: 7px;
                    background: transparent;
                    color: #94a3b8;
                    cursor: pointer;
                    transition: background 0.2s ease, color 0.2s ease;
                }

                .eye:hover:not(:disabled) {
                    background: #f1f5f9;
                    color: #475569;
                }

                .show-pass {
                    display: inline-flex;
                    align-items: center;
                    gap: 5px;
                    font-size: 11px;
                    font-weight: 600;
                    text-transform: none;
                    letter-spacing: 0;
                    color: #64748b;
                    cursor: pointer;
                    user-select: none;
                }

                .show-pass input {
                    margin: 0;
                    accent-color: #2563eb;
                }

                .honeypot {
                    position: absolute;
                    left: -10000px;
                    width: 1px;
                    height: 1px;
                    overflow: hidden;
                }

                .error {
                    margin-bottom: 10px;
                    padding: 7px 11px;
                    border: 1px solid #fecaca;
                    border-radius: 9px;
                    background: #fff5f5;
                    color: #b42318;
                    font-size: 12px;
                    line-height: 1.4;
                }

                .bottom {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                }

                .submit {
                    flex: 0 0 auto;
                    min-width: 220px;
                    height: 42px;
                    padding: 0 22px;
                    border: none;
                    border-radius: 11px;
                    background: linear-gradient(135deg, #2563eb, #0ea5e9);
                    color: #ffffff;
                    font-family: inherit;
                    font-size: 13.5px;
                    font-weight: 700;
                    cursor: pointer;
                    box-shadow: 0 8px 20px rgba(37, 99, 235, 0.2);
                    transition: transform 0.2s ease, opacity 0.2s ease;
                }

                .submit:hover:not(:disabled) {
                    transform: translateY(-1px);
                }

                .submit:disabled {
                    opacity: 0.65;
                    cursor: not-allowed;
                }

                .back {
                    font-size: 12.5px;
                    color: #64748b;
                }

                .back :global(a) {
                    color: #2563eb;
                    font-weight: 700;
                    margin-left: 4px;
                }

                .back :global(a:hover) {
                    text-decoration: underline;
                }

                .success {
                    text-align: center;
                    padding: 16px 0 8px;
                }

                .success-icon {
                    width: 58px;
                    height: 58px;
                    margin: 0 auto 14px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 50%;
                    background: #ecfdf5;
                    color: #059669;
                }

                .success p {
                    margin: 8px auto 16px;
                    max-width: 440px;
                    font-size: 13.5px;
                    line-height: 1.6;
                    color: #475569;
                }

                /* ---------- Phones ---------- */
                @media (max-width: 640px) {
                    .page {
                        padding: 6px 8px;
                    }

                    .card {
                        padding: 14px 14px 12px;
                        border-radius: 16px;
                    }

                    .top {
                        margin-bottom: 8px;
                    }

                    h1 {
                        font-size: 18px;
                    }

                    .intro {
                        display: none;
                    }

                    .grid {
                        grid-template-columns: 1fr 1fr;
                        gap: 6px 8px;
                        margin-bottom: 8px;
                    }

                    .span2,
                    .span3,
                    .m-full {
                        grid-column: 1 / -1;
                    }

                    .label {
                        margin-bottom: 2px;
                        font-size: 10.5px;
                    }

                    .input {
                        height: 34px;
                        font-size: 13px;
                    }

                    textarea.input {
                        height: 42px;
                    }

                    .section-title {
                        margin-bottom: 6px;
                    }

                    .bottom {
                        flex-direction: column;
                        gap: 8px;
                    }

                    .submit {
                        width: 100%;
                        min-width: 0;
                        height: 40px;
                    }
                }

                /* ---------- Short screens (landscape / small laptops) ---------- */
                @media (max-height: 640px) and (min-width: 641px) {
                    .card {
                        padding-top: 14px;
                        padding-bottom: 12px;
                    }

                    .input {
                        height: 32px;
                    }

                    textarea.input {
                        height: 40px;
                    }

                    .grid {
                        gap: 6px 12px;
                        margin-bottom: 8px;
                    }

                    .submit {
                        height: 38px;
                    }
                }
            `}</style>

            <main className="page">
                <div className="card">
                    {submitted ? (
                        <div className="success">
                            <BrandLogo height={34} style={{ margin: "0 auto 18px" }} />
                            <div className="success-icon">
                                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="m5 12 4.5 4.5L19 7" />
                                </svg>
                            </div>
                            <h1>Request submitted</h1>
                            <p>
                                Thank you. Your request has been sent to EXOR Medical Systems for
                                approval. Once approved, you can log in with the username and
                                password you chose.
                            </p>
                            <div className="back">
                                <Link href="/login">Back to Login</Link>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="top">
                                <div>
                                    <BrandLogo height={30} style={{ marginBottom: 8 }} />
                                    <h1>Request access</h1>
                                </div>
                                <p className="intro">
                                    Fill in your details. Your login will work once EXOR Medical
                                    Systems approves your request.
                                </p>
                            </div>

                            <form onSubmit={handleSubmit} noValidate>
                                <div className="section-title">Company details</div>
                                <div className="grid">
                                    <div className="span2">
                                        <label className="label" htmlFor="companyName">
                                            Company name <span className="req">*</span>
                                        </label>
                                        <input
                                            id="companyName"
                                            className="input"
                                            value={form.companyName}
                                            onChange={(e) => handleCompanyChange(e.target.value)}
                                            placeholder="Company / hospital / clinic name"
                                            autoComplete="organization"
                                            disabled={loading}
                                        />
                                    </div>

                                    <div>
                                        <label className="label" htmlFor="contactName">
                                            Contact person <span className="req">*</span>
                                        </label>
                                        <input
                                            id="contactName"
                                            className="input"
                                            value={form.contactName}
                                            onChange={(e) => set("contactName", e.target.value)}
                                            placeholder="Full name"
                                            autoComplete="name"
                                            disabled={loading}
                                        />
                                    </div>

                                    <div>
                                        <label className="label" htmlFor="mobile">
                                            Contact number <span className="req">*</span>
                                        </label>
                                        <input
                                            id="mobile"
                                            type="tel"
                                            inputMode="numeric"
                                            className="input"
                                            value={form.mobileNumber}
                                            onChange={(e) =>
                                                set("mobileNumber", e.target.value.replace(/\D/g, "").slice(0, 10))
                                            }
                                            placeholder="10-digit mobile"
                                            autoComplete="tel"
                                            disabled={loading}
                                        />
                                    </div>

                                    <div>
                                        <label className="label" htmlFor="email">
                                            Email address <span className="req">*</span>
                                        </label>
                                        <input
                                            id="email"
                                            type="email"
                                            className="input"
                                            value={form.email}
                                            onChange={(e) => set("email", e.target.value)}
                                            placeholder="you@company.com"
                                            autoComplete="email"
                                            disabled={loading}
                                        />
                                    </div>

                                    <div>
                                        <label className="label" htmlFor="gst">
                                            GST number <span className="optional">(optional)</span>
                                        </label>
                                        <input
                                            id="gst"
                                            className="input"
                                            value={form.gstNumber}
                                            onChange={(e) =>
                                                set("gstNumber", e.target.value.toUpperCase().slice(0, 15))
                                            }
                                            placeholder="GSTIN"
                                            disabled={loading}
                                        />
                                    </div>

                                    <div className="span3">
                                        <label className="label" htmlFor="address">
                                            Address <span className="req">*</span>
                                        </label>
                                        <textarea
                                            id="address"
                                            className="input"
                                            value={form.address}
                                            onChange={(e) => set("address", e.target.value)}
                                            placeholder="Building, street, city, district, PIN code"
                                            autoComplete="street-address"
                                            disabled={loading}
                                        />
                                    </div>
                                </div>

                                <div className="section-title">
                                    <span>Login details</span>
                                </div>
                                <div className="grid">
                                    <div className="m-full">
                                        <label className="label" htmlFor="username">
                                            Username <span className="req">*</span>
                                        </label>
                                        <div className="username-wrap">
                                            <input
                                                id="username"
                                                className="input"
                                                value={form.username}
                                                onChange={(e) => handleUsernameChange(e.target.value)}
                                                placeholder="Filled from company name"
                                                autoComplete="username"
                                                autoCapitalize="none"
                                                spellCheck={false}
                                                title="3–30 characters: lowercase letters, numbers, dot, dash or underscore"
                                                disabled={loading}
                                            />
                                            {!usernameEdited && form.username && (
                                                <span className="auto-tag"></span>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="label" htmlFor="password">
                                            Password <span className="req">*</span>
                                        </label>
                                        <div className="pass-wrap">
                                            <input
                                                id="password"
                                                type={showPassword ? "text" : "password"}
                                                className="input"
                                                value={form.password}
                                                onChange={(e) => set("password", e.target.value)}
                                                placeholder="Min. 8 characters"
                                                autoComplete="new-password"
                                                disabled={loading}
                                            />
                                            <button
                                                type="button"
                                                className="eye"
                                                onClick={() => setShowPassword((v) => !v)}
                                                aria-label={showPassword ? "Hide password" : "Show password"}
                                                title={showPassword ? "Hide password" : "Show password"}
                                                disabled={loading}
                                            >
                                                <EyeIcon open={showPassword} />
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="label" htmlFor="confirmPassword">
                                            Confirm password <span className="req">*</span>
                                        </label>
                                        <div className="pass-wrap">
                                            <input
                                                id="confirmPassword"
                                                type={showConfirmPassword ? "text" : "password"}
                                                className="input"
                                                value={form.confirmPassword}
                                                onChange={(e) => set("confirmPassword", e.target.value)}
                                                placeholder="Re-enter password"
                                                autoComplete="new-password"
                                                disabled={loading}
                                            />
                                            <button
                                                type="button"
                                                className="eye"
                                                onClick={() => setShowConfirmPassword((v) => !v)}
                                                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                                title={showConfirmPassword ? "Hide password" : "Show password"}
                                                disabled={loading}
                                            >
                                                <EyeIcon open={showConfirmPassword} />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="span3">
                                        <label className="label" htmlFor="message">
                                            Message <span className="optional">(optional)</span>
                                        </label>
                                        <input
                                            id="message"
                                            className="input"
                                            value={form.message}
                                            onChange={(e) => set("message", e.target.value)}
                                            placeholder="Anything you'd like us to know"
                                            disabled={loading}
                                        />
                                    </div>
                                </div>

                                {/* Hidden from people; bots tend to fill it */}
                                <div className="honeypot" aria-hidden="true">
                                    <label htmlFor="website">Website</label>
                                    <input
                                        id="website"
                                        tabIndex={-1}
                                        autoComplete="off"
                                        value={form.website}
                                        onChange={(e) => set("website", e.target.value)}
                                    />
                                </div>

                                {errorMessage && <div className="error">{errorMessage}</div>}

                                <div className="bottom">
                                    <button type="submit" className="submit" disabled={loading}>
                                        {loading ? "Submitting..." : "Submit Request"}
                                    </button>
                                    <div className="back">
                                        Already have a login?
                                        <Link href="/login">Login</Link>
                                    </div>
                                </div>
                            </form>
                        </>
                    )}
                </div>
            </main>
        </>
    );
}
