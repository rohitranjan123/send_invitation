"use client";

import { useSearchParams } from "next/navigation";
import { SignInForm } from "@/components/auth/SignInForm";

/** Sign in, then go back where the person came from (same site only). ?forgot=1 opens the password reset. */
export function LoginPanel() {
  const forgot = useSearchParams().get("forgot") === "1";
  return (
    <SignInForm
      key={forgot ? "forgot" : "signin"}
      startWith={forgot ? "forgot" : undefined}
      onDone={() => {
        const next = new URLSearchParams(window.location.search).get("next") ?? "/account";
        window.location.assign(next.startsWith("/") && !next.startsWith("//") ? next : "/account");
      }}
    />
  );
}
