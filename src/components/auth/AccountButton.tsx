"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LogOut, UserRound } from "lucide-react";
import { fetchJsonOnce, forgetJson } from "@/lib/client/fetch-once";

type Me = { name: string; email: string; phone: string; admin?: boolean } | null;

/** "Sign in" for guests; an initial with a small menu for signed-in users. */
export function AccountButton({ compact = false }: { compact?: boolean }) {
  const [me, setMe] = useState<Me | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [here, setHere] = useState("/");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    fetchJsonOnce<{ user: Me }>("/api/auth/me").then((b) => live && setMe(b?.user ?? null));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL only exists in the browser
    setHere(window.location.pathname + window.location.search);
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  if (me === undefined) return <span className="size-9" aria-hidden />;
  if (!me)
    return (
      <Link
        href={`/login?next=${encodeURIComponent(here)}`}
        className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-stone-700 ring-1 ring-stone-300 hover:bg-white hover:text-stone-900"
      >
        <UserRound className="size-4" aria-hidden /> {compact ? <span className="sr-only">Sign in</span> : "Sign in"}
      </Link>
    );

  const label = me.name || me.email || (me.phone ? `+${me.phone}` : "Account");
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account: ${label}`}
        className="flex size-9 items-center justify-center rounded-full bg-[#7a1230] text-sm font-semibold text-amber-50 uppercase ring-2 ring-white hover:brightness-110"
      >
        {label.replace(/^\+/, "").charAt(0)}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl bg-white text-sm shadow-xl ring-1 ring-stone-200">
          <p className="truncate border-b border-stone-100 px-3 py-2 text-stone-600">{label}</p>
          {me.admin && (
            <Link role="menuitem" href="/admin" className="block px-3 py-2 font-medium text-[#7a1230] hover:bg-stone-50">
              Control panel
            </Link>
          )}
          <Link role="menuitem" href="/account" className="block px-3 py-2 hover:bg-stone-50">
            My invites and photos
          </Link>
          <button
            role="menuitem"
            type="button"
            onClick={async () => {
              await fetch("/api/auth/me", { method: "DELETE" });
              forgetJson("/api/auth/me");
              window.location.reload();
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-stone-700 hover:bg-stone-50"
          >
            <LogOut className="size-4" aria-hidden /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
