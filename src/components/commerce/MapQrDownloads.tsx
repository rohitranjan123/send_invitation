"use client";

import { useMemo } from "react";
import { Download, MapPin } from "lucide-react";
import { toString as qrSvg } from "qrcode";
import { inviteDetails, mapUrl } from "@/lib/invites/details";
import { getTemplate } from "@/remotion/templates";
import type { Project } from "@/remotion/slides";

/** Print-ready QR codes (SVG) for each function's venue: part of the map add-on. */
export function MapQrDownloads({ templateId, project }: { templateId: string; project: Project }) {
  const events = useMemo(() => {
    const t = getTemplate(templateId);
    return t ? inviteDetails(t, project).events.filter((e) => e.venue || e.address || e.mapLink) : [];
  }, [templateId, project]);
  if (!events.length) return null;

  const download = async (title: string, url: string) => {
    const svg = await qrSvg(url, { type: "svg", errorCorrectionLevel: "M", margin: 2 });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    a.download = `${title.replace(/[^\w\s-]/g, "").trim() || "venue"} directions QR.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  return (
    <section aria-labelledby="qr-title" className="flex flex-col gap-2 rounded-xl bg-sky-50 p-4 ring-1 ring-sky-200">
      <h3 id="qr-title" className="flex items-center gap-1.5 font-medium text-sky-950">
        <MapPin className="size-4" aria-hidden /> Map QR codes
      </h3>
      <p className="text-xs text-sky-900/80">Your files show a directions QR on each function. Download them separately for printed cards, standees or the venue gate.</p>
      <ul className="flex flex-wrap gap-2">
        {events.map((e) => (
          <li key={e.id}>
            <button onClick={() => download(e.title, mapUrl(e))} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-sm ring-1 ring-sky-200 hover:bg-sky-100">
              <Download className="size-4" aria-hidden /> {e.title}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
