"use client";

/**
 * "My photos": uploads the user chose to keep, remembered in this browser
 * (and, once signed in, on their account).
 */
export type LibraryPhoto = { src: string; original?: string; aspect: number; cutout: boolean; at: number };
const KEY = "photo-library";

export function readLibrary(): LibraryPhoto[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function addToLibrary(p: Omit<LibraryPhoto, "at">) {
  try {
    const list = readLibrary().filter((x) => x.src !== p.src);
    localStorage.setItem(KEY, JSON.stringify([{ ...p, at: Date.now() }, ...list].slice(0, 200)));
    window.dispatchEvent(new Event("photo-library"));
    void pushLibrary();
  } catch {
    // storage unavailable
  }
}

/** Replace the whole list (the account page's edits), here and on the account. */
export async function saveLibrary(list: LibraryPhoto[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 200)));
    window.dispatchEvent(new Event("photo-library"));
  } catch {
    // storage unavailable: the account copy below still saves
  }
  const res = await fetch("/api/auth/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ photos: forAccount(list) }) });
  if (!res.ok) throw new Error("Couldn't save your photos");
}

export function removeFromLibrary(src: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify(readLibrary().filter((x) => x.src !== src)));
    window.dispatchEvent(new Event("photo-library"));
    void pushLibrary();
  } catch {
    // ignore
  }
}

/** Upload an image (or a cut-out PNG); returns its URL and shape. */
export async function uploadPhoto(blob: Blob, cutout: boolean): Promise<{ src: string; aspect: number }> {
  const form = new FormData();
  form.set("file", new File([blob], cutout ? "photo.png" : "photo", { type: blob.type || "image/jpeg" }));
  form.set("cutout", String(cutout));
  const res = await fetch("/api/photos", { method: "POST", body: form });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? "Upload failed");
  return { src: body.url, aspect: await imageAspect(body.url) };
}

export function imageAspect(src: string): Promise<number> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth / Math.max(1, img.naturalHeight));
    img.onerror = () => resolve(1);
    img.src = src.startsWith("/") || src.startsWith("http") || src.startsWith("blob:") ? src : `/${src}`;
  });
}

/** Only uploaded photos go to the account (and only an uploaded original). */
function forAccount(list: LibraryPhoto[]): LibraryPhoto[] {
  return list
    .filter((p) => p.src.startsWith("/api/photos/"))
    .slice(0, 200)
    .map(({ original, ...p }) => (original && /^\/api\/photos\/[a-f0-9]{40}\.webp$/.test(original) ? { ...p, original } : p));
}

/** Keep "My photos" on the account when signed in (no-op otherwise). */
export async function pushLibrary() {
  try {
    await fetch("/api/auth/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ photos: forAccount(readLibrary()) }) });
  } catch {
    // offline or signed out: the browser copy stays
  }
}

/** After signing in: merge this browser's photos with the account's, both ways. */
export async function syncLibraryAfterSignIn() {
  try {
    const res = await fetch("/api/auth/me", { cache: "no-store" });
    const { user } = await res.json();
    if (!user) return;
    const merged = new Map<string, LibraryPhoto>();
    for (const p of [...(user.photos ?? []), ...readLibrary()]) merged.set(p.src, p);
    localStorage.setItem(KEY, JSON.stringify([...merged.values()].sort((a, b) => b.at - a.at).slice(0, 200)));
    window.dispatchEvent(new Event("photo-library"));
    await pushLibrary();
  } catch {
    // ignore
  }
}
