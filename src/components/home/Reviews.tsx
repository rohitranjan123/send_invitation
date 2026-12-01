import { connection } from "next/server";
import { Star } from "lucide-react";
import { publicReviews } from "@/lib/reviews/store";
import { OCCASIONS, type OccasionId } from "@/remotion/occasions";

/**
 * Real reviews from verified buyers, approved for display. Renders nothing
 * until there are some: no placeholder or invented quotes.
 */
export async function Reviews() {
  await connection(); // read fresh on each request
  const reviews = publicReviews().filter((r) => r.text.trim()).slice(0, 6);
  if (reviews.length === 0) return null;
  const all = publicReviews();
  const average = Math.round((all.reduce((s, r) => s + r.rating, 0) / all.length) * 10) / 10;

  return (
    <section aria-labelledby="reviews-title" className="border-t border-stone-900/5 bg-white/60">
      <div className="mx-auto max-w-7xl px-5 py-20">
        <div className="mb-10 flex flex-col items-center gap-2 text-center">
          <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">From our customers</p>
          <h2 id="reviews-title" className="font-display text-4xl text-stone-900 sm:text-5xl">
            What families say
          </h2>
          <p className="text-stone-600">
            {average} out of 5 from {all.length} verified {all.length === 1 ? "buyer" : "buyers"}
          </p>
        </div>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {reviews.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 rounded-3xl bg-[#fbf7f1] p-6 ring-1 ring-stone-900/5">
              <span className="flex" aria-label={`${r.rating} out of 5`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} aria-hidden className={`size-4 ${r.rating >= n ? "fill-amber-400 text-amber-500" : "text-stone-300"}`} />
                ))}
              </span>
              <blockquote className="font-display text-xl leading-snug text-stone-800">“{r.text}”</blockquote>
              <p className="mt-auto text-sm text-stone-500">
                {r.name || "A customer"}
                {r.city && `, ${r.city}`} · {OCCASIONS[r.occasion as OccasionId]?.label ?? r.occasion} · Verified purchase
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
