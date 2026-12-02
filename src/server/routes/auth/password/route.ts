import { z } from "zod";
import { currentUser, signIn } from "@/server/session";
import { checkPassword, findUser, hashPassword, normaliseEmail, publicUser, updateUser, upsertUser, verifyOtp } from "@/lib/auth/store";

const loginSchema = z.object({ mode: z.literal("login"), email: z.string().max(120), password: z.string().min(1).max(200) });
const signupSchema = z.object({ mode: z.literal("signup"), name: z.string().trim().min(1, "Add your name").max(60), email: z.string().max(120), password: z.string().min(8, "Use at least 8 characters").max(200) });
/** Set or reset a password with an emailed code (forgot password), or while signed in. */
const setSchema = z.object({ mode: z.literal("set"), email: z.string().max(120).optional(), code: z.string().optional(), currentPassword: z.string().max(200).optional(), password: z.string().min(8, "Use at least 8 characters").max(200) });
const bodySchema = z.discriminatedUnion("mode", [loginSchema, signupSchema, setSchema]);

// Same message for unknown email and wrong password, so accounts can't be guessed.
const WRONG = "Email or password isn't right";

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  const b = parsed.data;

  if (b.mode === "login") {
    const email = normaliseEmail(b.email);
    const user = email ? findUser({ email }) : undefined;
    if (!user || !checkPassword(b.password, user.passwordHash)) return Response.json({ error: WRONG }, { status: 401 });
    await signIn(user.id);
    return Response.json({ user: publicUser(user) });
  }

  if (b.mode === "signup") {
    const email = normaliseEmail(b.email);
    if (!email) return Response.json({ error: "Check the email address" }, { status: 400 });
    const existing = findUser({ email });
    if (existing?.passwordHash) return Response.json({ error: "There's already an account with this email. Sign in instead." }, { status: 409 });
    const user = upsertUser({ email, name: b.name });
    updateUser(user.id, { passwordHash: hashPassword(b.password) });
    await signIn(user.id);
    return Response.json({ user: publicUser({ ...user, passwordHash: "set" }) });
  }

  // mode "set": signed in, or proving the email with a code
  let user = await currentUser();
  const viaCode = !!(b.code && b.email);
  if (user && user.passwordHash && !viaCode) {
    // Changing an existing password needs the current one, so an unlocked
    // device left signed in can't be used to take over the account.
    if (!b.currentPassword || !checkPassword(b.currentPassword, user.passwordHash)) return Response.json({ error: "Your current password isn't right" }, { status: 401 });
    if (checkPassword(b.password, user.passwordHash)) return Response.json({ error: "Choose a password different from your current one" }, { status: 400 });
  }
  if (!user || viaCode) {
    const email = b.email ? normaliseEmail(b.email) : null;
    if (!email || !b.code || !verifyOtp("email", email, b.code)) return Response.json({ error: "That code isn't right or has expired" }, { status: 401 });
    user = upsertUser({ email });
    await signIn(user.id);
  }
  updateUser(user.id, { passwordHash: hashPassword(b.password) });
  return Response.json({ user: publicUser({ ...user, passwordHash: "set" }) });
}
