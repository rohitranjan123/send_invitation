import { SESSION_COOKIE, sessionUser, type User } from "@/lib/auth/store";
import { ADMINS } from "@/lib/settings/live";
import { ensureSettings } from "@/lib/settings/store";

/**
 * Who may open the control panel: accounts whose phone or email is in the
 * admin list (control panel → Team), plus ADMIN_PHONES / ADMIN_EMAILS from
 * the server's environment (comma-separated), which can't be removed from
 * the panel, so nobody gets locked out.
 */
const envList = (v: string | undefined) => (v ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);

export function isAdmin(user: User | undefined | null): boolean {
  if (!user) return false;
  ensureSettings();
  const phones = new Set([...ADMINS.phones, ...envList(process.env.ADMIN_PHONES)]);
  const emails = new Set([...ADMINS.emails.map((e) => e.toLowerCase()), ...envList(process.env.ADMIN_EMAILS)]);
  return (!!user.phone && phones.has(user.phone)) || (!!user.email && emails.has(user.email.toLowerCase()));
}

/** The admin signed in with this cookie header, if any (for the API server's guard). */
export function adminFromCookieHeader(header: string | undefined): User | undefined {
  const token = (header ?? "")
    .split(";")
    .map((c) => c.trim().split("="))
    .find(([k]) => k === SESSION_COOKIE)?.[1];
  const user = sessionUser(token ? decodeURIComponent(token) : undefined);
  return isAdmin(user) ? user : undefined;
}
