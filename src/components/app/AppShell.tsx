"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Copy, Download, ExternalLink, Home, LayoutGrid, Plus, Share, ShoppingBag, SquarePlus, User, X } from "lucide-react";
import { openStart } from "@/components/start/StartModal";
import { useCart } from "@/lib/cart/client";
import { fetchJsonOnce } from "@/lib/client/fetch-once";
import { chromeIntentUrl, inAppBrowser, isAndroid, isIOS, isStandalone, promptInstall, useInstallable } from "./pwa";

/** Pages that are full-screen tools or someone else's invite: no tab bar or app prompts there. */
const BARE = [/^\/editor\//, /^\/admin/, /^\/i\//, /^\/print\//, /^\/site-preview\//, /^\/dev\//, /^\/review\//, /^\/d\//, /^\/offline/];
export const isBare = (path: string) => BARE.some((r) => r.test(path));

const DISMISS = "install-dismissed-at";
const VISITS = "app-visits";

/** Register the service worker (in production, or in development with ?sw=1 once). */
function useServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    try {
      if (new URLSearchParams(location.search).get("sw") === "1") localStorage.setItem("sw-dev", "1");
    } catch {
      // ignore
    }
    const dev = process.env.NODE_ENV !== "production";
    let devOn = false;
    try {
      devOn = localStorage.getItem("sw-dev") === "1";
    } catch {
      // ignore
    }
    if (dev && !devOn) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  }, []);
}

/** The bottom tab bar on phones, like a native app. */
function TabBar({ path }: { path: string }) {
  const lines = useCart();
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    fetchJsonOnce<{ user: unknown }>("/api/auth/me").then((b) => setSignedIn(!!b?.user));
  }, [path]);
  const tab = (href: string, label: string, Icon: typeof Home, active: boolean, badge?: number) => (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`relative flex flex-1 flex-col items-center gap-0.5 pt-2 pb-1 text-[11px] font-medium ${active ? "text-[#7a1230]" : "text-stone-500"}`}
    >
      <Icon className={`size-[22px] ${active ? "stroke-[2.2]" : ""}`} aria-hidden />
      {label}
      {!!badge && <span className="absolute top-1 left-1/2 ml-2 flex min-w-4 items-center justify-center rounded-full bg-[#7a1230] px-1 text-[10px] leading-4 text-white">{badge}</span>}
    </Link>
  );
  return (
    <nav
      aria-label="App"
      className="fixed inset-x-0 bottom-0 z-40 flex items-end border-t border-stone-900/10 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      {tab("/", "Home", Home, path === "/")}
      {tab("/templates", "Templates", LayoutGrid, path.startsWith("/templates") || path.startsWith("/invitations"))}
      <div className="flex flex-1 justify-center">
        <button
          type="button"
          onClick={() => openStart()}
          aria-label="Make an invitation"
          className="-mt-5 mb-1 flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-[#9b2335] to-[#6b1020] text-amber-50 shadow-[0_10px_25px_-8px_rgba(107,16,32,0.8)] ring-4 ring-white active:scale-95"
        >
          <Plus className="size-7" aria-hidden />
        </button>
      </div>
      {tab("/cart", "Cart", ShoppingBag, path === "/cart", lines.length)}
      {tab(signedIn ? "/account" : "/login?next=/account", signedIn ? "Me" : "Sign in", User, path.startsWith("/account") || path === "/login")}
    </nav>
  );
}

/** "Add to home screen": the browser's prompt on Android, step-by-step help on iPhone. Shown after a little use, at most weekly. */
function InstallCard({ path }: { path: string }) {
  const installable = useInstallable();
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);
  useEffect(() => {
    if (isStandalone() || inAppBrowser()) return;
    let visits = 0;
    try {
      if (Date.now() - Number(localStorage.getItem(DISMISS) ?? 0) < 7 * 86_400_000) return;
      visits = Number(sessionStorage.getItem(VISITS) ?? 0) + 1;
      sessionStorage.setItem(VISITS, String(visits));
    } catch {
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- platform is only known in the browser
    setIos(isIOS());
    const t = setTimeout(() => setShow(true), visits >= 2 ? 1500 : 25_000);
    return () => clearTimeout(t);
  }, [path]);
  if (!show || isBare(path) || (!installable && !ios)) return null;
  const close = () => {
    setShow(false);
    try {
      localStorage.setItem(DISMISS, String(Date.now()));
    } catch {
      // ignore
    }
  };
  return (
    <div role="dialog" aria-labelledby="install-title" className="fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-50 rounded-3xl bg-white p-4 shadow-2xl ring-1 ring-stone-900/10 md:right-6 md:bottom-6 md:left-auto md:w-96">
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- app icon */}
        <img src="/icon-192.png" alt="" className="size-12 rounded-2xl" />
        <div className="flex-1">
          <p id="install-title" className="font-medium text-stone-900">
            Get the Invite Studio app
          </p>
          <p className="text-sm text-stone-600">Opens full screen from your home screen, faster, with your invites one tap away. Free, no app store.</p>
        </div>
        <button onClick={close} aria-label="Not now" className="flex size-8 items-center justify-center rounded-full text-stone-500 hover:bg-stone-100">
          <X className="size-4" aria-hidden />
        </button>
      </div>
      {ios ? (
        <ol className="mt-3 flex flex-col gap-2 rounded-2xl bg-stone-50 p-3 text-sm text-stone-700">
          <li className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-full bg-white text-xs font-semibold ring-1 ring-stone-200">1</span> Tap <Share className="size-4 text-sky-600" aria-label="Share" /> at the bottom of Safari
          </li>
          <li className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-full bg-white text-xs font-semibold ring-1 ring-stone-200">2</span> Choose <SquarePlus className="size-4" aria-hidden /> <span className="font-medium">Add to Home Screen</span>
          </li>
        </ol>
      ) : (
        <button
          onClick={async () => {
            if (await promptInstall()) setShow(false);
          }}
          className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[#9b2335] to-[#6b1020] font-medium text-amber-50"
        >
          <Download className="size-4" aria-hidden /> Install the app
        </button>
      )}
    </div>
  );
}

/**
 * Inside Instagram, Facebook and similar apps, links open in their built-in
 * browser, which can't install apps or open ours. Offer the phone's real
 * browser: one tap on Android (and if our app is installed, Chrome offers to
 * open it); on iPhone, the two taps to get there.
 */
function InAppBanner() {
  const [app, setApp] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    try {
      if (sessionStorage.getItem("inapp-dismissed")) return;
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows its own name
    setApp(inAppBrowser());
  }, []);
  if (!app) return null;
  const android = isAndroid();
  return (
    <div role="region" aria-label="Open in your browser" className="fixed inset-x-0 top-0 z-[60] flex items-center gap-3 bg-stone-900 px-3 pt-[calc(0.625rem+env(safe-area-inset-top))] pb-2.5 text-sm text-white shadow-lg">
      <p className="flex-1 leading-snug">
        {android ? "For the full app experience, open in Chrome." : `You're in ${app}'s browser. Tap ••• and choose “Open in browser” for the full app.`}
      </p>
      {android ? (
        <a href={chromeIntentUrl()} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white px-3 font-medium text-stone-900">
          <ExternalLink className="size-4" aria-hidden /> Open
        </a>
      ) : (
        <button
          onClick={async () => {
            await navigator.clipboard?.writeText(location.href).catch(() => {});
            setCopied(true);
          }}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white px-3 font-medium text-stone-900"
        >
          <Copy className="size-4" aria-hidden /> {copied ? "Copied" : "Copy link"}
        </button>
      )}
      <button
        onClick={() => {
          setApp(null);
          try {
            sessionStorage.setItem("inapp-dismissed", "1");
          } catch {
            // ignore
          }
        }}
        aria-label="Close"
        className="flex size-8 shrink-0 items-center justify-center rounded-full hover:bg-white/10"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}

/** The app layer: service worker, tab bar, install prompt, in-app browser help. */
export function AppShell() {
  const path = usePathname();
  useServiceWorker();
  useEffect(() => {
    document.documentElement.classList.toggle("standalone", isStandalone());
  }, []);
  const bare = isBare(path);
  return (
    <>
      <InAppBanner />
      {!bare && <TabBar path={path} />}
      {!bare && <div aria-hidden className="h-[calc(4.5rem+env(safe-area-inset-bottom))] shrink-0 md:hidden" />}
      <InstallCard path={path} />
    </>
  );
}

/** A plain "Install the app" button for menus and footers. */
export function InstallButton({ className = "" }: { className?: string }) {
  const installable = useInstallable();
  const [ios, setIos] = useState(false);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- platform is only known in the browser
    setIos(isIOS() && !isStandalone());
  }, []);
  if (!installable && !ios) return null;
  return (
    <>
      <button onClick={() => (installable ? promptInstall() : setHelp((h) => !h))} className={className}>
        <Download className="size-4" aria-hidden /> Install the app
      </button>
      {help && <p className="text-xs text-stone-500">In Safari, tap Share, then “Add to Home Screen”.</p>}
    </>
  );
}
