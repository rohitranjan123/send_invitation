import { REFERRAL } from "@/lib/commerce/config";
import { balance, walletForInvite } from "@/lib/commerce/referrals";
import { checkKey, getInvite, getRsvps, saveInvite } from "@/lib/invites/store";

/** Host dashboard data: the invite and all RSVPs. Needs the manage key. */
export async function GET(request: Request, ctx: RouteContext<"/api/invites/[slug]">) {
  const { slug } = await ctx.params;
  const invite = getInvite(slug);
  if (!checkKey(invite, new URL(request.url).searchParams.get("key"))) return Response.json({ error: "Not found" }, { status: 404 });
  const w = walletForInvite(slug);
  const referral = { code: w.code, creditKey: w.creditKey, friends: w.earned.length, balance: balance(w), ...REFERRAL };
  return Response.json({ invite, rsvps: getRsvps(slug), referral }, { headers: { "Cache-Control": "no-store" } });
}

/** Open or close RSVPs and the photo album. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/invites/[slug]">) {
  const { slug } = await ctx.params;
  const invite = getInvite(slug);
  const body = await request.json().catch(() => ({}));
  if (!checkKey(invite, body.key)) return Response.json({ error: "Not found" }, { status: 404 });
  if (typeof body.rsvpOpen === "boolean") invite.rsvpOpen = body.rsvpOpen;
  if (typeof body.albumOpen === "boolean") invite.albumOpen = body.albumOpen;
  saveInvite(invite);
  return Response.json({ ok: true });
}
