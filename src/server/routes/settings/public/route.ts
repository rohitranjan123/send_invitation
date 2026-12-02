import { publicSettings } from "@/lib/settings/live";
import { ensureSettings } from "@/lib/settings/store";

/** Prices, sales, offers, features and content for the browser (no admin details). */
export async function GET() {
  return Response.json(publicSettings(ensureSettings()), { headers: { "Cache-Control": "no-store" } });
}
