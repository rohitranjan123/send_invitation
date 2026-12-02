import { ImageResponse } from "next/og";
import { inviteDetails } from "@/lib/invites/details";
import { getInvite } from "@/lib/invites/store";
import { OG_BG, OG_SIZE, posterDataUrl } from "@/lib/seo/og";
import { getTemplate } from "@/lib/templates/registry";
import { projectSchema } from "@/remotion/slides";

export const alt = "You are invited";
export const size = OG_SIZE;
export const contentType = "image/png";

/** The preview WhatsApp and others show for an invite link: the names, the first function and the design. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const invite = getInvite(slug);
  const template = invite && getTemplate(invite.templateId);
  const project = invite && projectSchema.safeParse(invite.project);
  const d = template && project?.success ? inviteDetails(template, project.data) : null;
  const poster = template ? await posterDataUrl(template.id, 300) : null;
  const first = d?.events[0];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: OG_BG, color: "white", padding: 60, gap: 50, alignItems: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18, flex: 1 }}>
          <div style={{ fontSize: 30, letterSpacing: 8, textTransform: "uppercase", color: "#e0b050" }}>You are invited</div>
          <div style={{ fontSize: 86, fontWeight: 700, lineHeight: 1.05 }}>{d?.names ?? "Our celebration"}</div>
          {first && <div style={{ fontSize: 36, color: "#f5d9a8" }}>{[first.title, first.dateLabel].filter(Boolean).join(" · ")}</div>}
          {first?.venue && <div style={{ fontSize: 30, color: "#f5d9a8" }}>{first.venue}</div>}
          <div style={{ fontSize: 26, color: "#e9c9a0", marginTop: 12 }}>{"Tap to open the invitation and tell them if you're coming"}</div>
        </div>
        {poster && (
           
          <img src={poster} width={300} height={470} style={{ borderRadius: 24, objectFit: "cover", border: "6px solid rgba(255,255,255,0.2)" }} alt="" />
        )}
      </div>
    ),
    size,
  );
}
