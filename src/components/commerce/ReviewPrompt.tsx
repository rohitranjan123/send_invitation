"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

/** Ask a buyer for a review right after their download. */
export function ReviewPrompt({ orderId, occasion }: { orderId: string; occasion: string }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [consent, setConsent] = useState(true);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  if (state === "done") {
    return <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 ring-1 ring-emerald-200">Thank you! Your review helps other families choose.</p>;
  }

  return (
    <form
      className="flex flex-col gap-3 rounded-xl bg-stone-50 p-4 ring-1 ring-stone-200"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!rating) return;
        setState("sending");
        const res = await fetch("/api/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId, occasion, rating, text, name, city, consent }),
        });
        setState(res.ok ? "done" : "error");
      }}
    >
      <fieldset>
        <legend className="text-sm font-medium">How did your invite turn out?</legend>
        <div className="mt-1 flex gap-1" role="radiogroup" aria-label="Rating out of 5" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              type="button"
              key={n}
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              onMouseEnter={() => setHover(n)}
              onClick={() => setRating(n)}
              className="rounded p-0.5 focus-visible:outline-2 focus-visible:outline-[#b8860b]"
            >
              <Star className={`size-7 ${(hover || rating) >= n ? "fill-amber-400 text-amber-500" : "text-stone-300"}`} />
            </button>
          ))}
        </div>
      </fieldset>
      {rating > 0 && (
        <>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={400} rows={3} placeholder="What did your family and guests think? (optional)" aria-label="Your review" />
          <div className="grid grid-cols-2 gap-2">
            <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Your first name" aria-label="Your first name" />
            <Input value={city} onChange={(e) => setCity(e.target.value)} maxLength={40} placeholder="City" aria-label="City" />
          </div>
          <label className="flex items-start gap-2 text-xs text-stone-600">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-[#7a1230]" />
            Show my review, first name and city on the website
          </label>
          <Button type="submit" disabled={state === "sending"}>
            Send review
          </Button>
          {state === "error" && <p className="text-xs text-destructive">Couldn&apos;t send your review. Please try again.</p>}
        </>
      )}
    </form>
  );
}
