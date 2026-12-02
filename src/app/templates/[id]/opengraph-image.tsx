import { ImageResponse } from "next/og";
import { BRAND } from "@/lib/commerce/config";
import { shownPrice } from "@/lib/commerce/prices";
import { OG_BG, OG_SIZE, posterDataUrl } from "@/lib/seo/og";
import { ensureSettings } from "@/lib/settings/store";
import { getTemplate } from "@/lib/templates/registry";

export const alt = "Invitation design";
export const size = OG_SIZE;
export const contentType = "image/png";

/** A design's share image: its poster, name, formats and current price. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  ensureSettings();
  const { id } = await params;
  const t = getTemplate(id);
  const poster = t ? await posterDataUrl(t.id, 330) : null;
  const f = t?.formats[0] ?? "video";
  const p = t ? shownPrice(t.id, f) : null;
  const label = { video: "Video invite", pdf: "PDF card", website: "Website invite" } as const;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: OG_BG, color: "white", padding: 56, gap: 50, alignItems: "center" }}>
        {poster && (
           
          <img src={poster} width={330} height={520} style={{ borderRadius: 24, objectFit: "cover", border: "6px solid rgba(255,255,255,0.2)" }} alt="" />
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 16, flex: 1 }}>
          <div style={{ fontSize: 28, letterSpacing: 5, textTransform: "uppercase", color: "#e0b050" }}>{t ? t.formats.map((x) => label[x]).join(" · ") : BRAND.name}</div>
          <div style={{ fontSize: 80, fontWeight: 700, lineHeight: 1 }}>{t?.name ?? "Invitation"}</div>
          <div style={{ fontSize: 30, color: "#f5d9a8", lineHeight: 1.3 }}>{t?.description ?? ""}</div>
          {p && (
            <div style={{ display: "flex", alignItems: "baseline", gap: 16, marginTop: 10 }}>
              <div style={{ fontSize: 54, fontWeight: 700 }}>{`₹${p.now}`}</div>
              {p.sale && <div style={{ fontSize: 34, color: "#d9b7a0", textDecoration: "line-through" }}>{`₹${p.regular}`}</div>}
              {p.sale && <div style={{ fontSize: 26, background: "#e0b050", color: "#3f0918", padding: "4px 12px", borderRadius: 10 }}>{`${Math.round(p.sale.pct * 100)}% off`}</div>}
            </div>
          )}
          <div style={{ fontSize: 26, color: "#f5d9a8" }}>{`Free to try with your names · ${BRAND.name}`}</div>
        </div>
      </div>
    ),
    size,
  );
}
