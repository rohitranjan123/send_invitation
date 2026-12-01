"use client";

import { SignInForm } from "@/components/auth/SignInForm";

/** Sign in, then go back where the person came from (same site only). */
export function LoginPanel() {
  return (
    <SignInForm
      onDone={() => {
        const next = new URLSearchParams(window.location.search).get("next") ?? "/account";
        window.location.assign(next.startsWith("/") && !next.startsWith("//") ? next : "/account");
      }}
    />
  );
}
