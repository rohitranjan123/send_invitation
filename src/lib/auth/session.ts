import { cookies } from "next/headers";
import { createSession, endSession, SESSION_COOKIE, sessionUser } from "./store";

/** The signed-in user for this request, if any. */
export async function currentUser() {
  const jar = await cookies();
  return sessionUser(jar.get(SESSION_COOKIE)?.value);
}

/** Start a session and set its cookie (http-only, so page scripts can't read it). */
export async function signIn(userId: string) {
  const { token, maxAge } = createSession(userId);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge });
}

export async function signOut() {
  const jar = await cookies();
  endSession(jar.get(SESSION_COOKIE)?.value);
  jar.delete(SESSION_COOKIE);
}
