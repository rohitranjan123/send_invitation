import { createSession, endSession, SESSION_COOKIE, sessionUser } from "@/lib/auth/store";
import { cookies } from "./context";

/** The signed-in user for this API request, if any. */
export async function currentUser() {
  return sessionUser(cookies().get(SESSION_COOKIE)?.value);
}

/** Start a session and set its cookie (http-only, so page scripts can't read it). */
export async function signIn(userId: string) {
  const { token, maxAge } = createSession(userId);
  cookies().set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge });
}

export async function signOut() {
  endSession(cookies().get(SESSION_COOKIE)?.value);
  cookies().delete(SESSION_COOKIE);
}
