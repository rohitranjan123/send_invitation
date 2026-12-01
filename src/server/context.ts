import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Per-request state for the Fastify API: the incoming cookies, and any
 * cookies a handler sets, so route code can read and write cookies without
 * passing the request around.
 */
export type RequestState = { cookies: Map<string, string>; setCookies: string[] };
export const requestContext = new AsyncLocalStorage<RequestState>();

export function parseCookies(header: string | undefined): Map<string, string> {
  const map = new Map<string, string>();
  for (const part of (header ?? "").split(";")) {
    const i = part.indexOf("=");
    if (i < 1) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    try {
      map.set(k, decodeURIComponent(v));
    } catch {
      map.set(k, v);
    }
  }
  return map;
}

type CookieOptions = { httpOnly?: boolean; sameSite?: "lax" | "strict" | "none"; secure?: boolean; path?: string; maxAge?: number };

/** The same small API route code used with Next's cookies(): get, set, delete. */
export function cookies() {
  const state = requestContext.getStore();
  if (!state) throw new Error("cookies() called outside an API request");
  return {
    get: (name: string) => {
      const value = state.cookies.get(name);
      return value === undefined ? undefined : { name, value };
    },
    set: (name: string, value: string, o: CookieOptions = {}) => {
      const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${o.path ?? "/"}`];
      if (o.maxAge !== undefined) parts.push(`Max-Age=${o.maxAge}`);
      if (o.httpOnly) parts.push("HttpOnly");
      if (o.secure) parts.push("Secure");
      parts.push(`SameSite=${(o.sameSite ?? "lax").replace(/^./, (c) => c.toUpperCase())}`);
      state.setCookies.push(parts.join("; "));
      state.cookies.set(name, value);
    },
    delete: (name: string) => {
      state.setCookies.push(`${name}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`);
      state.cookies.delete(name);
    },
  };
}
