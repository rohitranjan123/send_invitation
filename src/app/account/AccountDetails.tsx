"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { forgetJson } from "@/lib/client/fetch-once";

type Props = { name: string; email: string; phone: string; hasPassword: boolean; photos: { src: string; aspect: number; cutout: boolean; at: number }[] };

/** Name, sign-in methods, password, and the saved photos. */
export function AccountDetails({ initial }: { initial: Props }) {
  const [name, setName] = useState(initial.name);
  const [password, setPassword] = useState("");
  const [state, setState] = useState<{ busy?: string; done?: string; error?: string }>({});

  const save = async (what: string, url: string, method: string, body: unknown) => {
    setState({ busy: what });
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const b = await res.json().catch(() => ({}));
    forgetJson("/api/auth/me");
    setState(res.ok ? { done: what } : { error: b.error ?? "Couldn't save" });
  };

  return (
    <section aria-labelledby="details" className="grid gap-4 md:grid-cols-2">
      <h2 id="details" className="text-lg font-semibold md:col-span-2">
        Profile and sign-in
      </h2>
      <form
        className="flex flex-col gap-3 rounded-2xl bg-white p-5 ring-1 ring-stone-200"
        onSubmit={(e) => {
          e.preventDefault();
          save("name", "/api/auth/me", "PATCH", { name });
        }}
      >
        <Label htmlFor="acc-name">Name</Label>
        <Input id="acc-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="h-11 border-stone-300 bg-white" />
        <p className="text-xs text-stone-600">
          Signs in with {[initial.phone && `+${initial.phone} (WhatsApp or SMS)`, initial.email && `${initial.email}`].filter(Boolean).join(" and ")}
          {initial.hasPassword ? " · password set" : ""}.
        </p>
        <Button type="submit" variant="outline" className="self-start" disabled={state.busy === "name"}>
          {state.busy === "name" ? <Loader2 className="animate-spin" /> : state.done === "name" ? <Check /> : null} Save name
        </Button>
      </form>

      {initial.email && (
        <form
          className="flex flex-col gap-3 rounded-2xl bg-white p-5 ring-1 ring-stone-200"
          onSubmit={(e) => {
            e.preventDefault();
            save("password", "/api/auth/password", "POST", { mode: "set", password }).then(() => setPassword(""));
          }}
        >
          <Label htmlFor="acc-pw">{initial.hasPassword ? "Change password" : "Add a password"}</Label>
          <Input id="acc-pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} autoComplete="new-password" className="h-11 border-stone-300 bg-white" />
          <p className="text-xs text-stone-600">Optional: sign in with email and password instead of a code. At least 8 characters.</p>
          <Button type="submit" variant="outline" className="self-start" disabled={password.length < 8 || state.busy === "password"}>
            {state.busy === "password" ? <Loader2 className="animate-spin" /> : state.done === "password" ? <Check /> : null} Save password
          </Button>
        </form>
      )}

      <div className="flex flex-col gap-3 rounded-2xl bg-white p-5 ring-1 ring-stone-200 md:col-span-2">
        <h3 className="font-medium">My photos ({initial.photos.length})</h3>
        {initial.photos.length === 0 ? (
          <p className="text-sm text-stone-600">Photos you keep while editing appear here and in the photo picker on any device.</p>
        ) : (
          <ul className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {initial.photos.map((p) => (
              <li key={p.src} className="aspect-square overflow-hidden rounded-lg bg-[repeating-conic-gradient(#eee_0%_25%,#fff_0%_50%)] bg-[length:12px_12px] ring-1 ring-stone-200">
                {/* eslint-disable-next-line @next/next/no-img-element -- user photo */}
                <img src={p.src} alt="" className="h-full w-full object-cover" />
              </li>
            ))}
          </ul>
        )}
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-destructive md:col-span-2">
          {state.error}
        </p>
      )}
    </section>
  );
}
