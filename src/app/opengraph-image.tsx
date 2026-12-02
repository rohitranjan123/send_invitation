import { ImageResponse } from "next/og";
import { OG_BG, OG_SIZE, posterDataUrl } from "@/lib/seo/og";
import { listTemplates } from "@/lib/templates/registry";
import { BRAND } from "@/lib/commerce/config";
import { ensureSettings } from "@/lib/settings/store";

export const alt = "Invite Studio: video, PDF and website invitations";
export const size = OG_SIZE;
export const contentType = "image/png";

/** The site's share image: the brand, the promise and three real designs. */
export default async function Image() {
  ensureSettings();
  const picks = listTemplates().filter((t) => t.featured).slice(0, 3);
  const posters = (await Promise.all(picks.map((t) => posterDataUrl(t.id, 240)))).filter(Boolean) as string[];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: OG_BG, color: "#fbe7b0", padding: 60, alignItems: "center", gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 18 }}>
          <div style={{ fontSize: 34, letterSpacing: 6, textTransform: "uppercase", color: "#e0b050" }}>{BRAND.name}</div>
          <div style={{ fontSize: 68, lineHeight: 1.05, color: "white", fontWeight: 700 }}>Invitations that feel like the occasion</div>
          <div style={{ fontSize: 30, color: "#f5d9a8" }}>Video · PDF card · Website invite · 12 Indian languages · Free to try</div>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {posters.map((p, i) => (
             
            <img key={i} src={p} width={170} height={300} style={{ borderRadius: 18, objectFit: "cover", border: "4px solid rgba(255,255,255,0.25)", marginTop: i === 1 ? -30 : 20 }} alt="" />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
