"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabaseClient";
import { resolveAccess } from "../../lib/customerAccess";
import { logCustomerActivity } from "../../lib/customerActivity";
import {
    clearDisclaimerAcceptance,
    hasAcceptedDisclaimer,
    markDisclaimerAccepted,
} from "../../lib/disclaimer";

export default function DisclaimerPage() {
    const router = useRouter();

    const [userId, setUserId] = useState<string | null>(null);
    const [agreed, setAgreed] = useState(false);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const check = async () => {
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session) {
                router.replace("/login");
                return;
            }

            const access = await resolveAccess(session);

            if (access.kind === "admin") {
                router.replace("/admin");
                return;
            }

            if (access.kind === "denied") {
                await supabase.auth.signOut();
                router.replace("/login");
                return;
            }

            if (hasAcceptedDisclaimer(session.user.id)) {
                router.replace("/");
                return;
            }

            setUserId(session.user.id);
        };

        check();
    }, [router]);

    const handleAccept = async () => {
        if (!userId || !agreed) return;

        setBusy(true);
        markDisclaimerAccepted(userId);

        await logCustomerActivity({
            actionType: "DISCLAIMER_ACCEPTED",
        });

        router.replace("/");
    };

    const handleDecline = async () => {
        setBusy(true);
        clearDisclaimerAcceptance();
        await supabase.auth.signOut();
        router.replace("/login");
    };

    return (
        <>
            <style jsx>{`
                * {
                    box-sizing: border-box;
                }

                .page {
                    min-height: 100vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 32px 16px;
                    background:
                        radial-gradient(circle at top left, rgba(37, 99, 235, 0.08), transparent 35%),
                        radial-gradient(circle at bottom right, rgba(14, 165, 233, 0.07), transparent 35%),
                        #f7f9fc;
                    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
                    color: #0f172a;
                }

                .loading {
                    color: #475569;
                    font-size: 14px;
                }

                .card {
                    width: 100%;
                    max-width: 620px;
                    background: #ffffff;
                    border: 1px solid #edf1f6;
                    border-radius: 22px;
                    padding: 32px 34px 28px;
                    box-shadow:
                        0 20px 60px rgba(15, 23, 42, 0.08),
                        0 4px 14px rgba(15, 23, 42, 0.04);
                }

                .brand {
                    margin: 0 0 18px;
                    text-align: center;
                    font-size: 13px;
                    font-weight: 700;
                    color: #0f172a;
                }

                .brand span {
                    display: block;
                    margin-top: 2px;
                    font-size: 12px;
                    font-weight: 500;
                    color: #94a3b8;
                }

                .heading {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 10px;
                    margin: 0 0 18px;
                    font-size: 22px;
                    font-weight: 800;
                    letter-spacing: 1.5px;
                    color: #b45309;
                }

                .heading svg {
                    width: 24px;
                    height: 24px;
                }

                .body {
                    max-height: 46vh;
                    overflow-y: auto;
                    padding: 18px 20px;
                    border: 1px solid #fde68a;
                    border-radius: 14px;
                    background: #fffbeb;
                    font-size: 14px;
                    line-height: 1.65;
                    color: #334155;
                }

                .body p {
                    margin: 0 0 12px;
                }

                .body p:last-child {
                    margin-bottom: 0;
                }

                .agree {
                    display: flex;
                    align-items: flex-start;
                    gap: 10px;
                    margin: 20px 0 18px;
                    font-size: 13.5px;
                    color: #334155;
                    cursor: pointer;
                    user-select: none;
                }

                .agree input {
                    width: 17px;
                    height: 17px;
                    margin-top: 1px;
                    flex: 0 0 auto;
                    accent-color: #2563eb;
                    cursor: pointer;
                }

                .actions {
                    display: flex;
                    gap: 10px;
                    justify-content: flex-end;
                }

                .btn {
                    height: 46px;
                    padding: 0 22px;
                    border-radius: 12px;
                    border: none;
                    font-family: inherit;
                    font-size: 14px;
                    font-weight: 700;
                    cursor: pointer;
                    transition: opacity 0.2s ease, transform 0.2s ease;
                }

                .btn:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .decline {
                    background: #f1f5f9;
                    color: #334155;
                }

                .decline:hover:not(:disabled) {
                    background: #e2e8f0;
                }

                .accept {
                    background: linear-gradient(135deg, #2563eb, #0ea5e9);
                    color: #ffffff;
                    box-shadow: 0 8px 20px rgba(37, 99, 235, 0.2);
                }

                .accept:hover:not(:disabled) {
                    transform: translateY(-1px);
                }

                @media (max-width: 520px) {
                    .page {
                        padding: 16px 12px;
                    }

                    .card {
                        padding: 24px 18px 20px;
                        border-radius: 18px;
                    }

                    .heading {
                        font-size: 19px;
                    }

                    .body {
                        padding: 14px 15px;
                        font-size: 13px;
                    }

                    .actions {
                        flex-direction: column-reverse;
                    }

                    .btn {
                        width: 100%;
                    }
                }
            `}</style>

            <main className="page">
                {!userId ? (
                    <div className="loading">Loading...</div>
                ) : (
                    <div className="card">
                        <p className="brand">
                            EXOR Medical Systems
                            <span>Customer Portal</span>
                        </p>

                        <h1 className="heading">
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
                                <path d="M12 9v4" />
                                <path d="M12 17h.01" />
                            </svg>
                            DISCLAIMER
                        </h1>

                        <div className="body">
                            <p>
                                This price list is provided for reference purposes only and is
                                the exclusive property of EXOR Medical Systems.
                            </p>
                            <p>
                                Prices are subject to change without prior notice and may
                                fluctuate on a daily basis. However, updated rates may not always
                                be reflected in this price list immediately. Therefore, all prices
                                must be verified with EXOR Medical Systems before issuing any
                                quotation, especially when offering reduced margins or special
                                discounts.
                            </p>
                            <p>
                                This price list shall not be used as grounds for any disputes,
                                arguments, or disagreements regarding price differences or rate
                                changes. The rates confirmed by EXOR Medical Systems at the time of
                                quotation shall be considered final.
                            </p>
                            <p>
                                Unauthorized reproduction, distribution, or sharing of this price
                                list is strictly prohibited.
                            </p>
                        </div>

                        <label className="agree">
                            <input
                                type="checkbox"
                                checked={agreed}
                                onChange={(e) => setAgreed(e.target.checked)}
                                disabled={busy}
                            />
                            I have read and understood the above disclaimer and agree to its terms.
                        </label>

                        <div className="actions">
                            <button
                                type="button"
                                className="btn decline"
                                onClick={handleDecline}
                                disabled={busy}
                            >
                                Decline &amp; Logout
                            </button>
                            <button
                                type="button"
                                className="btn accept"
                                onClick={handleAccept}
                                disabled={!agreed || busy}
                            >
                                {busy ? "Please wait..." : "I Accept"}
                            </button>
                        </div>
                    </div>
                )}
            </main>
        </>
    );
}
