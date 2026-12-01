"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Review } from "@/lib/reviews/store";

/** Approve reviews before they appear on the site. (Add a login before launch.) */
export default function ReviewModeration() {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const load = () => fetch("/api/reviews/moderate").then((r) => r.json()).then(setReviews);
  useEffect(() => {
    load();
  }, []);
  const set = async (id: string, status: Review["status"]) => {
    await fetch("/api/reviews/moderate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
    load();
  };
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 p-6">
      <h1 className="text-xl font-semibold">Reviews</h1>
      {!reviews ? (
        <p>Loading…</p>
      ) : reviews.length === 0 ? (
        <p className="text-stone-500">No reviews yet. Buyers are asked for one after they download.</p>
      ) : (
        reviews.map((r) => (
          <article key={r.id} className="flex flex-col gap-2 rounded-xl bg-white p-4 ring-1 ring-stone-200">
            <div className="flex items-center gap-2">
              <span className="flex" aria-label={`${r.rating} of 5`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className={`size-4 ${r.rating >= n ? "fill-amber-400 text-amber-500" : "text-stone-300"}`} />
                ))}
              </span>
              <span className="text-sm text-stone-600">
                {r.name || "Anonymous"}
                {r.city && `, ${r.city}`} · {r.templateId} · {r.occasion}
              </span>
              <span className="ml-auto rounded-full bg-stone-100 px-2 py-0.5 text-xs">{r.status}</span>
            </div>
            {r.text && <p className="text-sm">{r.text}</p>}
            {!r.consent && <p className="text-xs text-amber-700">The customer did not agree to show this publicly.</p>}
            <div className="flex gap-2">
              <Button size="sm" onClick={() => set(r.id, "approved")} disabled={r.status === "approved"}>
                Approve
              </Button>
              <Button size="sm" variant="outline" onClick={() => set(r.id, "rejected")} disabled={r.status === "rejected"}>
                Reject
              </Button>
            </div>
          </article>
        ))
      )}
    </main>
  );
}
