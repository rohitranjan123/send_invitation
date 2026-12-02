import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ShieldAlert } from "lucide-react";
import { AdminNav } from "@/components/admin/AdminNav";
import { isAdmin } from "@/lib/admin/auth";
import { currentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Control panel · Invite Studio", robots: { index: false, follow: false } };

async function Guard({ children }: { children: React.ReactNode }) {
  await connection();
  const user = await currentUser();
  if (!isAdmin(user)) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-5 text-center">
        <ShieldAlert className="size-10 text-[#9b2335]" aria-hidden />
        <h1 className="font-display text-4xl">Control panel</h1>
        <p className="text-stone-600">{user ? "This account isn't an admin. Ask an admin to add your phone number or email under Team." : "Sign in with an admin account to continue."}</p>
        <Link href="/login?next=/admin" className="inline-flex h-11 items-center rounded-full bg-stone-900 px-6 font-medium text-white">
          {user ? "Sign in with another account" : "Sign in"}
        </Link>
      </main>
    );
  }
  return (
    <div className="mx-auto grid min-h-screen max-w-[1400px] gap-6 px-4 py-6 lg:grid-cols-[230px_1fr]">
      <aside className="lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] lg:overflow-y-auto">
        <AdminNav />
      </aside>
      <main id="main" className="min-w-0">
        {children}
      </main>
    </div>
  );
}

/** Everything under /admin needs an admin account. */
export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <Suspense fallback={<div className="p-10 text-center text-stone-500">Loading…</div>}>
        <Guard>{children}</Guard>
      </Suspense>
    </div>
  );
}
