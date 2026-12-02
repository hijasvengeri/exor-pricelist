// Customers log in with a username. Supabase Auth needs an email, so each
// username is mapped to a placeholder address that never receives mail.
export const USERNAME_EMAIL_DOMAIN = "customers.exor.local";

export function normalizeUsername(username: string) {
    return username.trim().toLowerCase();
}

export function usernameToEmail(username: string) {
    return `${normalizeUsername(username)}@${USERNAME_EMAIL_DOMAIN}`;
}

export function isValidUsername(username: string) {
    return /^[a-z0-9._-]{3,30}$/.test(username);
}

/** Turns what was typed in the login box into the email used for sign-in. */
export function loginIdToEmail(loginId: string) {
    const clean = loginId.trim().toLowerCase();
    return clean.includes("@") ? clean : usernameToEmail(clean);
}
