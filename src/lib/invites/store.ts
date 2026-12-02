import { randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

/**
 * Live invites (a public page per invitation), their RSVPs, and family
 * feedback on drafts. Files under data/ for now; swap for a database later.
 */
const DATA = path.join(/* turbopackIgnore: true */ process.cwd(), "data");

function readFile<T>(rel: string, fallback: T): T {
  try {
    return JSON.parse(readFileSync(path.join(DATA, rel), "utf8"));
  } catch {
    return fallback;
  }
}
function writeFile(rel: string, value: unknown) {
  const p = path.join(DATA, rel);
  mkdirSync(path.dirname(p), { recursive: true });
  writeFileSync(`${p}.tmp`, JSON.stringify(value, null, 1));
  renameSync(`${p}.tmp`, p);
}
const token = (n: number) => randomBytes(n).toString("base64url");

/* ------------------------------ invites ------------------------------ */

export type InviteUpdate = { id: string; text: string; at: number };

export type Invite = {
  slug: string;
  /** Secret for the host dashboard; never shown to guests. */
  manageKey: string;
  orderId: string;
  /** Other paid orders for the same design (add-ons such as the map QR may be on them). */
  orderIds?: string[];
  /** The signed-in owner, if any. */
  userId?: string;
  templateId: string;
  project: unknown;
  music: unknown;
  updates: InviteUpdate[];
  rsvpOpen: boolean;
  /** Guests can add photos to the shared album (missing on older invites = open). */
  albumOpen?: boolean;
  createdAt: number;
  updatedAt: number;
};

export const validSlug = (s: string) => /^[a-z0-9-]{4,60}$/.test(s);
const inviteFile = (slug: string) => `invites/${slug}.json`;

export function getInvite(slug: string): Invite | undefined {
  if (!validSlug(slug) || !existsSync(path.join(DATA, inviteFile(slug)))) return undefined;
  return readFile<Invite | undefined>(inviteFile(slug), undefined);
}

export function checkKey(invite: Invite | undefined, key: string | null | undefined): invite is Invite {
  if (!invite || !key) return false;
  const a = Buffer.from(invite.manageKey);
  const b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Readable slug from the names, plus a random tail: "ananya-arjun-k3x9". */
function makeSlug(names: string) {
  const base =
    names
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32) || "invite";
  for (;;) {
    const slug = `${base}-${token(3).toLowerCase().replace(/[^a-z0-9]/g, "x")}`;
    if (!existsSync(path.join(DATA, inviteFile(slug)))) return slug;
  }
}

export function createInvite(i: { orderId: string; orderIds?: string[]; templateId: string; project: unknown; music: unknown; names: string; userId?: string }): Invite {
  const now = Date.now();
  const invite: Invite = {
    slug: makeSlug(i.names),
    manageKey: token(18),
    orderId: i.orderId,
    ...(i.orderIds?.length ? { orderIds: i.orderIds } : {}),
    ...(i.userId ? { userId: i.userId } : {}),
    templateId: i.templateId,
    project: i.project,
    music: i.music,
    updates: [],
    rsvpOpen: true,
    createdAt: now,
    updatedAt: now,
  };
  writeFile(inviteFile(invite.slug), invite);
  return invite;
}

export function saveInvite(invite: Invite) {
  invite.updatedAt = Date.now();
  writeFile(inviteFile(invite.slug), invite);
}

/* ------------------------------- RSVPs -------------------------------- */

export type Rsvp = {
  id: string;
  name: string;
  phone: string;
  /** People including the guest. 0 when not attending. */
  guests: number;
  /** Event slide ids they will attend; empty = cannot come. */
  attending: string[];
  side: "bride" | "groom" | "host" | "friend" | "";
  message: string;
  /** The personal link they came from, if any. */
  invitedAs: string;
  createdAt: number;
};

export const getRsvps = (slug: string) => (validSlug(slug) ? readFile<Rsvp[]>(`rsvps/${slug}.json`, []) : []);

export function addRsvp(slug: string, r: Omit<Rsvp, "id" | "createdAt">): Rsvp {
  const all = getRsvps(slug);
  const rsvp: Rsvp = { ...r, id: token(8), createdAt: Date.now() };
  // One answer per phone number: a new answer replaces the old one
  const rest = r.phone ? all.filter((x) => x.phone !== r.phone) : all;
  writeFile(`rsvps/${slug}.json`, [...rest, rsvp]);
  return rsvp;
}

/* ------------------------------ feedback ------------------------------ */

export type Feedback = { id: string; name: string; slideId: string | null; text: string; approve: boolean; at: number };

export const getFeedback = (draftId: string) => (/^[A-Za-z0-9]{10}$/.test(draftId) ? readFile<Feedback[]>(`feedback/${draftId}.json`, []) : []);

export function addFeedback(draftId: string, f: Omit<Feedback, "id" | "at">): Feedback {
  const item: Feedback = { ...f, id: token(8), at: Date.now() };
  writeFile(`feedback/${draftId}.json`, [...getFeedback(draftId), item]);
  return item;
}

/** Live invites owned by a signed-in user. */
export function invitesForUser(userId: string): Invite[] {
  const dir = path.join(DATA, "invites");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => readFile<Invite | undefined>(`invites/${f}`, undefined))
    .filter((i): i is Invite => !!i && i.userId === userId)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}
