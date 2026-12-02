"use client";

import { useEffect, useState } from "react";
import { Thumbnail } from "@remotion/player";
import { slideDuration } from "@/remotion/build";
import { InvitationComposition } from "@/remotion/InvitationComposition";
import type { InvitationProps } from "@/remotion/schema";

/**
 * Print layout for vector PDFs: every slide as real DOM (SVG and live text),
 * one per page. The render worker opens this in headless Chrome and prints
 * it, so text stays selectable and fonts are embedded.
 */
export function PrintSheet({ id }: { id: string }) {
  const [props, setProps] = useState<InvitationProps | null>(null);

  useEffect(() => {
    fetch(`/api/print/${id}`)
      .then((r) => r.json())
      .then(setProps);
  }, [id]);

  // Tell the renderer when fonts and drawings are ready.
  useEffect(() => {
    if (!props) return;
    let cancelled = false;
    (async () => {
      await new Promise((r) => setTimeout(r, 400));
      await document.fonts.ready;
      await new Promise((r) => setTimeout(r, 600));
      if (!cancelled) (window as unknown as { __printReady: boolean }).__printReady = true;
    })();
    return () => {
      cancelled = true;
    };
  }, [props]);

  if (!props) return null;
  const { template, project } = props;

  return (
    <>
      <style>{`
        @page { size: ${template.width / 192}in ${template.height / 192}in; margin: 0; }
        html, body { margin: 0; padding: 0; background: #fff; }
        .print-page { width: ${template.width}px; height: ${template.height}px; overflow: hidden; break-after: page; position: relative; }
        .print-page:last-child { break-after: auto; }
      `}</style>
      {project.slides.map((slide) => {
        const single = { ...project, slides: [slide] };
        const duration = slideDuration(template, slide);
        return (
          <div key={slide.id} className="print-page">
            <Thumbnail
              component={InvitationComposition}
              inputProps={{ template, project: single, music: null, watermark: props.watermark, mapQr: props.mapQr, fingerprint: props.fingerprint }}
              compositionWidth={template.width}
              compositionHeight={template.height}
              durationInFrames={duration}
              fps={template.fps}
              frameToDisplay={Math.round(duration * 0.82)}
              style={{ width: template.width, height: template.height }}
            />
          </div>
        );
      })}
    </>
  );
}
