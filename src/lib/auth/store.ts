import { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";
import { readJson, writeJson } from "@/lib/growth/store";

/**
 * Accounts: sign in with a one-time code (WhatsApp, SMS or email) or with
 * email and password. Files under data/ for now; same shapes in a database later.
 */
export type User = {
  id: string;
  name: string;
  email: string; // lowercased, "" if none
  phone: string; // digits with country code, "" if none
  passwordHash?: string; // scrypt:salt:hash
  photos: { src: string; original?: string; aspect: number; cutout: boolean; at: number }[];
  createdAt: number;
  lastLoginAt: number;
};

export type Channel = "whatsapp" | "sms" | "email";

const USERS = "users.json";
const SESSIONS = "sessions.json";
const OTPS = "otps.json";
const SESSION_DAYS = 30;

const users = () => readJson<User[]>(USERS, []);
const saveUsers = (u: User[]) => writeJson(USERS, u);
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const newId = () => randomBytes(9).toString("base64url");

export function normalisePhone(raw: string) {
  const d = raw.replace(/\D/g, "");
  const p = d.length === 10 ? `91${d}` : d;
  return p.length >= 11 && p.length <= 15 ? p : null;
}
export function normaliseEmail(raw: string) {
  const e = raw.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 120 ? e : null;
}

export const findUser = (q: { id?: string; email?: string; phone?: string }) =>
  users().find((u) => (q.id && u.id === q.id) || (q.email && u.email === q.email) || (q.phone && u.phone === q.phone));

export function upsertUser(q: { email?: string; phone?: string; name?: string }): User {
  const all = users();
  let u = all.find((x) => (q.email && x.email === q.email) || (q.phone && x.phone === q.phone));
  if (!u) {
    u = { id: newId(), name: q.name?.trim().slice(0, 60) ?? "", email: q.email ?? "", phone: q.phone ?? "", photos: [], createdAt: Date.now(), lastLoginAt: Date.now() };
    all.push(u);
  } else if (q.name && !u.name) u.name = q.name.trim().slice(0, 60);
  u.lastLoginAt = Date.now();
  saveUsers(all);
  return u;
}

export function updateUser(userId: string, patch: Partial<Pick<User, "name" | "photos" | "passwordHash">>) {
  const all = users();
  const u = all.find((x) => x.id === userId);
  if (!u) return undefined;
  Object.assign(u, patch);
  saveUsers(all);
  return u;
}

/* ----------------------------- passwords ----------------------------- */

export function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  return ["scrypt", salt, scryptSync(pw, salt, 64).toString("hex")].join(":");
}

export function checkPassword(pw: string, stored: string | undefined) {
  if (!stored) return false;
  const [, salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, "hex");
  const b = scryptSync(pw, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}

/* ----------------------------- one-time codes ----------------------------- */

type Otp = { codeHash: string; expires: number; attempts: number; sentAt: number[] };

/** Make a code for this channel and address. Limits: one per 30 s, five per hour. */
export function createOtp(channel: Channel, to: string): { code: string } | { error: string } {
  const all = readJson<Record<string, Otp>>(OTPS, {});
  const key = `${channel}:${to}`;
  const now = Date.now();
  const sent = (all[key]?.sentAt ?? []).filter((t) => now - t < 3600_000);
  if (sent.length && now - sent[sent.length - 1] < 30_000) return { error: "Please wait 30 seconds before asking for another code" };
  if (sent.length >= 5) return { error: "Too many codes. Try again in an hour" };
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  all[key] = { codeHash: sha(`${key}:${code}`), expires: now + 10 * 60_000, attempts: 0, sentAt: [...sent, now] };
  for (const [k, v] of Object.entries(all)) if (v.expires < now - 3600_000 && !v.sentAt.some((t) => now - t < 3600_000)) delete all[k];
  writeJson(OTPS, all);
  return { code };
}

export function verifyOtp(channel: Channel, to: string, code: string): boolean {
  const all = readJson<Record<string, Otp>>(OTPS, {});
  const key = `${channel}:${to}`;
  const o = all[key];
  if (!o || o.expires < Date.now() || o.attempts >= 5) return false;
  o.attempts++;
  const ok = timingSafeEqual(Buffer.from(o.codeHash), Buffer.from(sha(`${key}:${code.trim()}`)));
  if (ok) o.expires = 0; // single use
  writeJson(OTPS, all);
  return ok;
}

/* ----------------------------- sessions ----------------------------- */

export const SESSION_COOKIE = "is_session";
type Sessions = Record<string, { userId: string; expires: number }>;

export function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const all = readJson<Sessions>(SESSIONS, {});
  const now = Date.now();
  for (const [k, v] of Object.entries(all)) if (v.expires < now) delete all[k];
  all[sha(token)] = { userId, expires: now + SESSION_DAYS * 86_400_000 };
  writeJson(SESSIONS, all);
  return { token, maxAge: SESSION_DAYS * 86_400 };
}

export function sessionUser(token: string | undefined): User | undefined {
  if (!token) return undefined;
  const s = readJson<Sessions>(SESSIONS, {})[sha(token)];
  if (!s || s.expires < Date.now()) return undefined;
  return findUser({ id: s.userId });
}

export function endSession(token: string | undefined) {
  if (!token) return;
  const all = readJson<Sessions>(SESSIONS, {});
  delete all[sha(token)];
  writeJson(SESSIONS, all);
}

/** What the browser may see about a user. */
export const publicUser = (u: User) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, hasPassword: !!u.passwordHash });

/** Every account, newest first (control panel). */
export function allUsers(): User[] {
  return [...users()].sort((a, b) => b.createdAt - a.createdAt);
}
