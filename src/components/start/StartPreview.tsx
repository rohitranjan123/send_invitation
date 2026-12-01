"use client";

import { Player, Thumbnail } from "@remotion/player";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import { slideDuration, slideStarts, totalDuration } from "@/remotion/build";
import { InvitationComposition } from "@/remotion/InvitationComposition";
import type { Template } from "@/remotion/schema";
import type { Project } from "@/remotion/slides";

/** A visitor's own invite, playing with a preview watermark. Stills only if they prefer less motion. */
export default function StartPreview({ template, project }: { template: Template; project: Project }) {
  const reduced = useReducedMotion();
  const common = {
    component: InvitationComposition,
    inputProps: { template, project, watermark: true },
    compositionWidth: template.width,
    compositionHeight: template.height,
    durationInFrames: totalDuration(template, project),
    fps: template.fps,
    style: { width: "100%", aspectRatio: `${template.width} / ${template.height}`, display: "block" },
  };
  if (reduced) {
    const i = Math.max(0, project.slides.findIndex((s) => s.type === "couple"));
    const frame = slideStarts(template, project)[i] + Math.round(slideDuration(template, project.slides[i]) * 0.8);
    return <Thumbnail {...common} frameToDisplay={frame} />;
  }
  return <Player {...common} autoPlay loop initiallyMuted controls />;
}
