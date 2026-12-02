import { z } from "zod";
import { getOrder, orderUnlocks } from "@/lib/commerce/orders";
import { walletForInvite } from "@/lib/commerce/referrals";
import { currentUser } from "@/server/session";
import { inviteDetails } from "@/lib/invites/details";
import { checkKey, createInvite, getInvite, saveInvite } from "@/lib/invites/store";
import { musicSchema } from "@/remotion/schema";
import { projectSchema } from "@/remotion/slides";
import { getTemplate } from "@/lib/templates/registry";

const bodySchema = z.object({
  orderId: z.string(),
  templateId: z.string(),
  project: projectSchema,
  music: musicSchema.nullable().optional(),
  /** The buyer's other paid orders for this design (for add-ons bought on them). */
  orderIds: z.array(z.string().max(40)).max(10).optional(),
  /** To update an existing live invite. */
  slug: z.string().optional(),
  manageKey: z.string().optional(),
});

/**
 * Publish (or update) the live invite page. Comes with the Website invite or the
 * Event pack for the template; guests see it without a watermark.
 */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const { orderId, templateId, project, music, slug, manageKey } = parsed.data;
  // Keep only real, paid orders for this design.
  const orderIds = (parsed.data.orderIds ?? []).filter((id) => {
    const o = getOrder(id);
    return o?.status === "paid" && o.templateId === templateId;
  });
  const template = getTemplate(templateId);
  if (!template) return Response.json({ error: "Unknown template" }, { status: 404 });
  const order = getOrder(orderId);
  if (!orderUnlocks(order, templateId, "website")) {
    return Response.json({ error: "The website invite comes with the Website invite or the Event pack for this design" }, { status: 402 });
  }

  const origin = new URL(request.url).origin;
  if (slug) {
    const existing = getInvite(slug);
    if (!checkKey(existing, manageKey)) return Response.json({ error: "Not allowed" }, { status: 403 });
    existing.project = project;
    existing.music = music ?? null;
    existing.orderIds = [...new Set([...(existing.orderIds ?? []), ...orderIds])];
    saveInvite(existing);
    return Response.json({ slug: existing.slug, manageKey: existing.manageKey, url: `${origin}/i/${existing.slug}`, manageUrl: `${origin}/i/${existing.slug}/manage?key=${existing.manageKey}` });
  }

  // The names as the slides show them (the template's defaults if not typed).
  const names = inviteDetails(template, project).names || "invite";
  const user = await currentUser();
  const invite = createInvite({ orderId, orderIds, templateId, project, music: music ?? null, names, userId: user?.id ?? order?.userId });
  walletForInvite(invite.slug); // referral link and credit for this family
  return Response.json({ slug: invite.slug, manageKey: invite.manageKey, url: `${origin}/i/${invite.slug}`, manageUrl: `${origin}/i/${invite.slug}/manage?key=${invite.manageKey}` });
}
