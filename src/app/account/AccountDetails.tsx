"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { forgetJson } from "@/lib/client/fetch-once";
import type { LibraryPhoto } from "@/lib/photo/library";
import { MyPhotos } from "./MyPhotos";

type Props = { name: string; email: string; phone: string; hasPassword: boolean; photos: LibraryPhoto[] };
const FIELD = "h-11 border-stone-300 bg-white";

/** Change or add a password. Changing one needs the current password. */
function PasswordForm({ hasPassword: initiallySet }: { hasPassword: boolean }) {
  const [hasPassword, setHasPassword] = useState(initiallySet);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [state, setState] = useState<{ busy?: boolean; done?: boolean; error?: string }>({});

  const mismatch = confirm.length > 0 && next !== confirm;
  const tooShort = next.length > 0 && next.length < 8;
  const ready = next.length >= 8 && next === confirm && (!hasPassword || current.length > 0);

  return (
    <form
      className="flex flex-col gap-3 rounded-2xl bg-white p-5 ring-1 ring-stone-200"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ready) return;
        setState({ busy: true });
        const res = await fetch("/api/auth/password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "set", password: next, ...(hasPassword ? { currentPassword: current } : {}) }),
        });
        const b = await res.json().catch(() => ({}));
        if (!res.ok) return setState({ error: b.error ?? "Couldn't change the password" });
        setCurrent("");
        setNext("");
        setConfirm("");
        setHasPassword(true);
        setState({ done: true });
      }}
    >
      <h3 className="font-medium">{hasPassword ? "Change password" : "Add a password"}</h3>
      {!hasPassword && <p className="text-xs text-stone-600">Optional: sign in with your email and a password instead of a code.</p>}
      {hasPassword && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="acc-pw-current">Current password</Label>
          <PasswordInput id="acc-pw-current" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required className={FIELD} />
          <a href="/login?forgot=1" className="self-start text-xs text-stone-600 underline underline-offset-4">
            Forgot it? Reset with an email code
          </a>
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="acc-pw-new">New password</Label>
        <PasswordInput
          id="acc-pw-new"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          autoComplete="new-password"
          minLength={8}
          required
          aria-invalid={tooShort || undefined}
          aria-describedby="acc-pw-hint"
          className={FIELD}
        />
        <p id="acc-pw-hint" className={`text-xs ${tooShort ? "text-destructive" : "text-stone-600"}`}>
          At least 8 characters.
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="acc-pw-confirm">Confirm new password</Label>
        <PasswordInput
          id="acc-pw-confirm"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          required
          aria-invalid={mismatch || undefined}
          aria-describedby="acc-pw-match"
          className={FIELD}
        />
        <p id="acc-pw-match" aria-live="polite" className="text-xs text-destructive">
          {mismatch ? "The passwords don't match" : ""}
        </p>
      </div>
      <Button type="submit" variant="outline" className="self-start" disabled={!ready || state.busy}>
        {state.busy ? <Loader2 className="animate-spin" /> : state.done ? <Check /> : null} {hasPassword && !state.done ? "Change password" : "Save password"}
      </Button>
      <p aria-live="polite" className="text-sm">
        {state.error ? <span className="text-destructive">{state.error}</span> : state.done ? <span className="text-emerald-800">Password saved.</span> : null}
      </p>
    </form>
  );
}

/** Name, sign-in methods, password, and the saved photos. */
export function AccountDetails({ initial }: { initial: Props }) {
  const [name, setName] = useState(initial.name);
  const [state, setState] = useState<{ busy?: boolean; done?: boolean; error?: string }>({});

  return (
    <section aria-labelledby="details" className="grid gap-4 md:grid-cols-2">
      <h2 id="details" className="text-lg font-semibold md:col-span-2">
        Profile and sign-in
      </h2>
      <form
        className="flex flex-col gap-3 rounded-2xl bg-white p-5 ring-1 ring-stone-200"
        onSubmit={async (e) => {
          e.preventDefault();
          setState({ busy: true });
          const res = await fetch("/api/auth/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
          forgetJson("/api/auth/me");
          setState(res.ok ? { done: true } : { error: "Couldn't save your name" });
        }}
      >
        <h3 className="font-medium">Your details</h3>
        <Label htmlFor="acc-name">Name</Label>
        <Input id="acc-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={FIELD} />
        <p className="text-xs text-stone-600">
          Signs in with {[initial.phone && `+${initial.phone} (WhatsApp or SMS)`, initial.email && `${initial.email}`].filter(Boolean).join(" and ")}
          {initial.hasPassword ? " · password set" : ""}.
        </p>
        <Button type="submit" variant="outline" className="self-start" disabled={state.busy}>
          {state.busy ? <Loader2 className="animate-spin" /> : state.done ? <Check /> : null} Save name
        </Button>
        {state.error && (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        )}
      </form>

      {initial.email ? (
        <PasswordForm hasPassword={initial.hasPassword} />
      ) : (
        <div className="flex flex-col gap-2 rounded-2xl bg-white p-5 text-sm text-stone-600 ring-1 ring-stone-200">
          <h3 className="font-medium text-stone-900">Password</h3>
          You sign in with a code on WhatsApp or SMS, so there&apos;s no password to manage.
        </div>
      )}

      <MyPhotos initial={initial.photos} />
    </section>
  );
}
