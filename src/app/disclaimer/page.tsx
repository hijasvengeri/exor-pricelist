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

type Lang = "en" | "ml";

const LANG_STORAGE_KEY = "exor_disclaimer_lang";

const CONTENT: Record<
    Lang,
    {
        heading: string;
        paragraphs: string[];
        agree: string;
        accept: string;
        decline: string;
        wait: string;
    }
> = {
    en: {
        heading: "DISCLAIMER",
        paragraphs: [
            "This price list is provided for reference purposes only and is the exclusive property of EXOR Medical Systems.",
            "Prices are subject to change without prior notice and may fluctuate on a daily basis. However, updated rates may not always be reflected in this price list immediately. Therefore, all prices must be verified with EXOR Medical Systems before issuing any quotation, especially when offering reduced margins or special discounts.",
            "This price list shall not be used as grounds for any disputes, arguments, or disagreements regarding price differences or rate changes. The rates confirmed by EXOR Medical Systems at the time of quotation shall be considered final.",
            "Unauthorized reproduction, distribution, or sharing of this price list is strictly prohibited.",
        ],
        agree: "I have read and understood the above disclaimer and agree to its terms.",
        accept: "I Accept",
        decline: "Decline & Logout",
        wait: "Please wait...",
    },
    ml: {
        heading: "നിരാകരണം",
        paragraphs: [
            "ഈ വിലവിവരപ്പട്ടിക റഫറൻസ് ആവശ്യങ്ങൾക്കായി മാത്രം നൽകുന്നതാണ്. ഇത് EXOR Medical Systems-ന്റെ പൂർണ്ണ ഉടമസ്ഥതയിലുള്ളതാണ്.",
            "മുൻകൂട്ടി അറിയിപ്പ് കൂടാതെ വിലകളിൽ മാറ്റം വരാം, കൂടാതെ ദിവസേന വ്യത്യാസപ്പെടാനും സാധ്യതയുണ്ട്. എന്നാൽ, പുതുക്കിയ നിരക്കുകൾ ഈ വിലവിവരപ്പട്ടികയിൽ ഉടനടി പ്രതിഫലിക്കണമെന്നില്ല. അതിനാൽ, ഏതൊരു ക്വട്ടേഷൻ നൽകുന്നതിന് മുമ്പും, പ്രത്യേകിച്ച് കുറഞ്ഞ മാർജിനോ പ്രത്യേക ഡിസ്കൗണ്ടുകളോ നൽകുമ്പോൾ, എല്ലാ വിലകളും EXOR Medical Systems-മായി സ്ഥിരീകരിക്കേണ്ടതാണ്.",
            "വിലവ്യത്യാസങ്ങളെക്കുറിച്ചോ നിരക്ക് മാറ്റങ്ങളെക്കുറിച്ചോ ഉള്ള യാതൊരു തർക്കങ്ങൾക്കോ വാദങ്ങൾക്കോ അഭിപ്രായവ്യത്യാസങ്ങൾക്കോ ഈ വിലവിവരപ്പട്ടിക അടിസ്ഥാനമായി ഉപയോഗിക്കാൻ പാടില്ല. ക്വട്ടേഷൻ നൽകുന്ന സമയത്ത് EXOR Medical Systems സ്ഥിരീകരിക്കുന്ന നിരക്കുകളായിരിക്കും അന്തിമം.",
            "അനുമതിയില്ലാതെ ഈ വിലവിവരപ്പട്ടിക പകർത്തുന്നതും വിതരണം ചെയ്യുന്നതും മറ്റുള്ളവരുമായി പങ്കുവെക്കുന്നതും കർശനമായി നിരോധിച്ചിരിക്കുന്നു.",
        ],
        agree: "മുകളിലുള്ള നിരാകരണം ഞാൻ വായിച്ച് മനസ്സിലാക്കിയിരിക്കുന്നു, അതിലെ വ്യവസ്ഥകൾ ഞാൻ അംഗീകരിക്കുന്നു.",
        accept: "ഞാൻ അംഗീകരിക്കുന്നു",
        decline: "നിരസിച്ച് ലോഗൗട്ട് ചെയ്യുക",
        wait: "ദയവായി കാത്തിരിക്കുക...",
    },
};

export default function DisclaimerPage() {
    const router = useRouter();

    const [lang, setLang] = useState<Lang>("en");
    const t = CONTENT[lang];

    const changeLang = (next: Lang) => {
        setLang(next);
        window.localStorage.setItem(LANG_STORAGE_KEY, next);
    };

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

            if (window.localStorage.getItem(LANG_STORAGE_KEY) === "ml") {
                setLang("ml");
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
            details: {
                language: lang === "ml" ? "malayalam" : "english",
            },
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

                .lang-switch {
                    display: flex;
                    width: fit-content;
                    margin: 0 auto 16px;
                    padding: 4px;
                    gap: 4px;
                    border-radius: 12px;
                    background: #f1f5f9;
                }

                .lang {
                    min-width: 96px;
                    height: 34px;
                    padding: 0 16px;
                    border: none;
                    border-radius: 9px;
                    background: transparent;
                    color: #64748b;
                    font-family: inherit;
                    font-size: 13px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
                }

                .lang:hover:not(.active):not(:disabled) {
                    color: #0f172a;
                }

                .lang.active {
                    background: #ffffff;
                    color: #1d4ed8;
                    box-shadow: 0 1px 4px rgba(15, 23, 42, 0.1);
                }

                .ml {
                    font-family: "Noto Sans Malayalam", "Manjari", "Kartika", Inter, sans-serif;
                    line-height: 1.85;
                }

                .heading-ml {
                    letter-spacing: 0;
                    line-height: 1.4;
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

                        <h1 className={lang === "ml" ? "heading ml heading-ml" : "heading"} lang={lang}>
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
                            {t.heading}
                        </h1>

                        <div className="lang-switch" role="group" aria-label="Language">
                            <button
                                type="button"
                                className={lang === "en" ? "lang active" : "lang"}
                                onClick={() => changeLang("en")}
                                aria-pressed={lang === "en"}
                                disabled={busy}
                            >
                                English
                            </button>
                            <button
                                type="button"
                                className={lang === "ml" ? "lang active" : "lang"}
                                onClick={() => changeLang("ml")}
                                aria-pressed={lang === "ml"}
                                disabled={busy}
                                lang="ml"
                            >
                                മലയാളം
                            </button>
                        </div>

                        <div className={lang === "ml" ? "body ml" : "body"} lang={lang}>
                            {t.paragraphs.map((text, i) => (
                                <p key={i}>{text}</p>
                            ))}
                        </div>

                        <label className={lang === "ml" ? "agree ml" : "agree"} lang={lang}>
                            <input
                                type="checkbox"
                                checked={agreed}
                                onChange={(e) => setAgreed(e.target.checked)}
                                disabled={busy}
                            />
                            {t.agree}
                        </label>

                        <div className="actions">
                            <button
                                type="button"
                                className="btn decline"
                                onClick={handleDecline}
                                disabled={busy}
                            >
                                {t.decline}
                            </button>
                            <button
                                type="button"
                                className="btn accept"
                                onClick={handleAccept}
                                disabled={!agreed || busy}
                            >
                                {busy ? t.wait : t.accept}
                            </button>
                        </div>
                    </div>
                )}
            </main>
        </>
    );
}
