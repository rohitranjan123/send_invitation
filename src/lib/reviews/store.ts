import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

/**
 * Customer reviews. Only verified buyers can leave one, and a review is
 * shown publicly only after the customer agreed and it was approved.
 */
export type Review = {
  id: string;
  orderId: string;
  templateId: string;
  occasion: string;
  rating: number;
  text: string;
  name: string;
  city: string;
  consent: boolean;
  status: "pending" | "approved" | "rejected";
  createdAt: number;
};

const FILE = path.join(/* turbopackIgnore: true */ process.cwd(), "data/reviews.json");

export function readReviews(): Review[] {
  try {
    return JSON.parse(readFileSync(FILE, "utf8"));
  } catch {
    return [];
  }
}

function writeReviews(all: Review[]) {
  mkdirSync(path.dirname(FILE), { recursive: true });
  writeFileSync(`${FILE}.tmp`, JSON.stringify(all, null, 1));
  renameSync(`${FILE}.tmp`, FILE);
}

export function addReview(r: Omit<Review, "id" | "status" | "createdAt">): Review {
  const all = readReviews();
  const existing = all.find((x) => x.orderId === r.orderId);
  const review: Review = { ...r, id: existing?.id ?? randomUUID(), status: "pending", createdAt: Date.now() };
  writeReviews([...all.filter((x) => x.orderId !== r.orderId), review]);
  return review;
}

export function setReviewStatus(id: string, status: Review["status"]) {
  const all = readReviews();
  const r = all.find((x) => x.id === id);
  if (!r) throw new Error("Not found");
  r.status = status;
  writeReviews(all);
}

/** Approved reviews customers agreed to show. */
export function publicReviews(): Review[] {
  return readReviews()
    .filter((r) => r.status === "approved" && r.consent)
    .sort((a, b) => b.createdAt - a.createdAt);
}

/** Average rating per template, only once there are enough reviews to mean something. */
export function ratingsByTemplate(min = 3): Record<string, { average: number; count: number }> {
  const out: Record<string, { sum: number; count: number }> = {};
  for (const r of readReviews().filter((r) => r.status === "approved")) {
    out[r.templateId] ??= { sum: 0, count: 0 };
    out[r.templateId].sum += r.rating;
    out[r.templateId].count++;
  }
  return Object.fromEntries(
    Object.entries(out)
      .filter(([, v]) => v.count >= min)
      .map(([k, v]) => [k, { average: Math.round((v.sum / v.count) * 10) / 10, count: v.count }]),
  );
}
