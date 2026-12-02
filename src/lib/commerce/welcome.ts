import { readJson, writeJson } from "@/lib/growth/store";
import { WELCOME } from "./config";

/**
 * First-visit offer. The server remembers when each browser first came
 * (by its random anonymous id), so the countdown is real: it ends 48 hours
 * after the first visit and does not restart on reload.
 */
const FILE = "welcome.json";
const ANON = /^[0-9a-f-]{36}$|^anonymous-session$/;

export function welcomeWindow(anonId: string | null | undefined, now = Date.now()): { expiresAt: number; active: boolean } | null {
  if (!anonId || !ANON.test(anonId) || anonId === "anonymous-session") return null;
  const all = readJson<Record<string, number>>(FILE, {});
  let first = all[anonId];
  if (!first) {
    first = now;
    all[anonId] = first;
    writeJson(FILE, all);
  }
  const expiresAt = first + WELCOME.hours * 3_600_000;
  return { expiresAt, active: now < expiresAt };
}

/** Read only (no new first-visit record), for checkout. */
export function welcomeActive(anonId: string | null | undefined, now = Date.now()) {
  if (!anonId) return false;
  const first = readJson<Record<string, number>>(FILE, {})[anonId];
  return !!first && now < first + WELCOME.hours * 3_600_000;
}
