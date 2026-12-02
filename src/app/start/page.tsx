import { redirect } from "next/navigation";
import { Suspense } from "react";

async function Redirect({ searchParams }: { searchParams: PageProps<"/start">["searchParams"] }) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) if (typeof v === "string") q.set(k, v);
  q.set("start", "1");
  redirect(`/?${q.toString()}`);
  return null;
}

/** Old and shared /start links open the start window on the home page, keeping their settings. */
export default function StartPage({ searchParams }: PageProps<"/start">) {
  return (
    <Suspense fallback={null}>
      <Redirect searchParams={searchParams} />
    </Suspense>
  );
}
