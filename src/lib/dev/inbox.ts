import { randomBytes } from "node:crypto";
import { readJson, writeJson } from "@/lib/growth/store";

/**
 * Development inbox: while no WhatsApp, SMS or email provider is connected,
 * every message the app would send is kept here instead, and shown at
 * /dev/inbox. Never used in production.
 */
export type DevMessage = { id: string; channel: "whatsapp" | "sms" | "email"; to: string; kind: string; subject?: string; text: string; at: number };

const FILE = "dev-inbox.json";
export const devInboxEnabled = () => process.env.NODE_ENV !== "production";

export function addDevMessage(m: Omit<DevMessage, "id" | "at">) {
  if (!devInboxEnabled()) return;
  const all = readJson<DevMessage[]>(FILE, []);
  all.unshift({ ...m, id: randomBytes(6).toString("hex"), at: Date.now() });
  writeJson(FILE, all.slice(0, 500));
}

export const readDevInbox = () => readJson<DevMessage[]>(FILE, []);
export const clearDevInbox = () => writeJson(FILE, []);
