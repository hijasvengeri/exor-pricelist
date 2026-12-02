// Tracks whether the logged-in customer has accepted the disclaimer
// in this browser session. Stored in sessionStorage (like the login
// session), so it must be accepted again after every new login.
const DISCLAIMER_KEY = "exor_disclaimer_accepted";

export function hasAcceptedDisclaimer(userId: string) {
    if (typeof window === "undefined") return false;
    return window.sessionStorage.getItem(DISCLAIMER_KEY) === userId;
}

export function markDisclaimerAccepted(userId: string) {
    window.sessionStorage.setItem(DISCLAIMER_KEY, userId);
}

export function clearDisclaimerAcceptance() {
    if (typeof window === "undefined") return;
    window.sessionStorage.removeItem(DISCLAIMER_KEY);
}
