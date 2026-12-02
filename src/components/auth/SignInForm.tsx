"use client";

import { useState } from "react";
import { KeyRound, Loader2, Mail, MessageCircle, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { syncLibraryAfterSignIn } from "@/lib/photo/library";
import { forgetJson } from "@/lib/client/fetch-once";

type Channel = "whatsapp" | "sms" | "email";
type EmailMode = "code" | "password" | "signup" | "forgot";
const FIELD = "h-11 border-stone-300 bg-white text-[15px]";

async function post(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong");
  return data;
}

/** Sign in or create an account: WhatsApp, SMS or email code, or email and password. */
export function SignInForm({ onDone, startWith, submitLabel }: { onDone: () => void; startWith?: "forgot"; submitLabel?: string }) {
  const [channel, setChannel] = useState<Channel>(startWith === "forgot" ? "email" : "whatsapp");
  const [emailMode, setEmailMode] = useState<EmailMode>(startWith === "forgot" ? "forgot" : "code");
  const [confirm, setConfirm] = useState("");
  const [to, setTo] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState<{ to: string; devCode?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const usesCode = channel !== "email" || emailMode === "code" || emailMode === "forgot";
  const reset = () => {
    setSent(null);
    setCode("");
    setError(null);
  };

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const finish = async () => {
    forgetJson("/api/auth/me");
    await syncLibraryAfterSignIn();
    onDone();
  };

  const sendCode = () =>
    run(async () => {
      const r = await post("/api/auth/code", { channel: channel === "email" ? "email" : channel, to });
      setSent({ to: r.to, devCode: r.devCode });
    });

  const verify = () =>
    run(async () => {
      if (channel === "email" && emailMode === "forgot") await post("/api/auth/password", { mode: "set", email: to, code, password });
      else await post("/api/auth/verify", { channel, to, code, name: name || undefined });
      await finish();
    });

  const tabs: { id: Channel; label: string; icon: React.ReactNode }[] = [
    { id: "whatsapp", label: "WhatsApp", icon: <MessageCircle className="size-4" /> },
    { id: "sms", label: "SMS", icon: <Smartphone className="size-4" /> },
    { id: "email", label: "Email", icon: <Mail className="size-4" /> },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" aria-label="Sign in with" className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={channel === t.id}
            onClick={() => {
              setChannel(t.id);
              setTo("");
              reset();
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium ${channel === t.id ? "bg-white text-stone-900 shadow-sm" : "text-stone-600 hover:text-stone-900"}`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {channel === "email" && !sent && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {(
            [
              ["code", "Email me a code"],
              ["password", "Use a password"],
              ["signup", "Create account"],
            ] as const
          ).map(([m, label]) => (
            <button key={m} type="button" onClick={() => setEmailMode(m)} className={emailMode === m ? "font-medium text-[#7a1230] underline underline-offset-4" : "text-stone-600 hover:text-stone-900"}>
              {label}
            </button>
          ))}
        </div>
      )}

      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const needsConfirm = channel === "email" && (emailMode === "signup" || (emailMode === "forgot" && sent));
          if (needsConfirm && password !== confirm) return setError("The passwords don't match");
          if (usesCode) return sent ? verify() : sendCode();
          run(async () => {
            await post("/api/auth/password", emailMode === "signup" ? { mode: "signup", name, email: to, password } : { mode: "login", email: to, password });
            await finish();
          });
        }}
      >
        {!sent && (
          <>
            {emailMode === "signup" && channel === "email" && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="su-name">Your name</Label>
                <Input id="su-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={60} required className={FIELD} />
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="si-to">{channel === "email" ? "Email" : channel === "whatsapp" ? "WhatsApp number" : "Mobile number"}</Label>
              <div className="flex">
                {channel !== "email" && <span className="flex items-center rounded-l-lg border border-r-0 border-stone-300 bg-stone-50 px-3 text-sm text-stone-600">+91</span>}
                <Input
                  id="si-to"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  type={channel === "email" ? "email" : "tel"}
                  inputMode={channel === "email" ? "email" : "tel"}
                  autoComplete={channel === "email" ? "email" : "tel-national"}
                  placeholder={channel === "email" ? "you@example.com" : "98765 43210"}
                  required
                  className={`${FIELD} ${channel !== "email" ? "rounded-l-none" : ""}`}
                />
              </div>
            </div>
            {channel === "email" && (emailMode === "password" || emailMode === "signup") && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="si-pw">
                  Password
                  {emailMode === "password" && (
                    <button type="button" onClick={() => setEmailMode("forgot")} className="ml-auto text-xs font-normal text-stone-600 underline underline-offset-4">
                      Forgot it?
                    </button>
                  )}
                </Label>
                <PasswordInput
                  id="si-pw"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={emailMode === "signup" ? "new-password" : "current-password"}
                  minLength={emailMode === "signup" ? 8 : 1}
                  required
                  className={FIELD}
                />
                {emailMode === "signup" && <p className="text-xs text-stone-600">At least 8 characters.</p>}
              </div>
            )}
            {channel === "email" && emailMode === "signup" && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="si-pw2">Confirm password</Label>
                <PasswordInput id="si-pw2" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required className={FIELD} />
              </div>
            )}
            {emailMode === "forgot" && channel === "email" && <p className="text-sm text-stone-600">We&apos;ll email you a code, then you choose a new password.</p>}
          </>
        )}

        {sent && (
          <>
            <p className="text-sm text-stone-700">
              We sent a 6-digit code to <span className="font-medium">{channel === "email" ? sent.to : `+${sent.to}`}</span>
              {channel === "whatsapp" ? " on WhatsApp" : ""}.{" "}
              <button type="button" onClick={reset} className="text-[#7a1230] underline underline-offset-4">
                Change
              </button>
            </p>
            {sent.devCode && (
              <p className="rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900 ring-1 ring-amber-200">
                Test mode (no {channel === "email" ? "email" : channel === "sms" ? "SMS" : "WhatsApp"} provider connected yet): your code is{" "}
                <span className="font-mono font-semibold tracking-widest">{sent.devCode}</span>. It&apos;s also in the{" "}
                <a href="/dev/inbox" target="_blank" className="underline underline-offset-2">
                  development inbox
                </a>
              </p>
            )}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="si-code">Code</Label>
              <Input
                id="si-code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                required
                autoFocus
                className={`${FIELD} text-center font-mono text-xl tracking-[0.5em]`}
              />
            </div>
            {emailMode === "forgot" && channel === "email" ? (
              <>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="si-newpw">New password</Label>
                <PasswordInput id="si-newpw" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required className={FIELD} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="si-newpw2">Confirm new password</Label>
                <PasswordInput id="si-newpw2" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required className={FIELD} />
              </div>
              </>
            ) : (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="si-name">Your name (if you&apos;re new)</Label>
                <Input id="si-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={60} className={FIELD} />
              </div>
            )}
          </>
        )}

        <Button type="submit" size="lg" disabled={busy} className="h-11 bg-gradient-to-br from-[#9b2335] to-[#6b1020] text-amber-50 hover:brightness-110">
          {busy ? <Loader2 className="animate-spin" /> : usesCode ? null : <KeyRound />}
          {usesCode ? (sent ? (submitLabel ?? "Verify and continue") : "Send code") : emailMode === "signup" ? "Create account" : (submitLabel ?? "Sign in")}
        </Button>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </form>
      <p className="text-xs text-stone-500">
        Your number or email is used only to sign you in and to send messages about your invites. By continuing you agree to our{" "}
        <a href="/terms" className="underline underline-offset-2">
          Terms
        </a>{" "}
        and{" "}
        <a href="/privacy" className="underline underline-offset-2">
          Privacy policy
        </a>
        .
      </p>
    </div>
  );
}
