"use client";

import { Player, Thumbnail } from "@remotion/player";
import { defaultProject, slideDuration, slideStarts, totalDuration } from "@/remotion/build";
import { InvitationComposition } from "@/remotion/InvitationComposition";
import type { OccasionId } from "@/remotion/occasions";
import type { Template } from "@/remotion/schema";

/**
 * A template drawn live: a still, or (when `playing`) the animated video,
 * muted and looping. Client-only.
 */
export default function LivePreview({
  template,
  occasion,
  playing,
}: {
  template: Template;
  occasion?: OccasionId;
  playing: boolean;
}) {
  const project = defaultProject(template, occasion && template.occasions.includes(occasion) ? occasion : undefined);
  // The still shows the names slide (or the first slide) once it is fully drawn.
  const i = Math.max(0, project.slides.findIndex((s) => s.type === "couple"));
  const frame = slideStarts(template, project)[i] + Math.round(slideDuration(template, project.slides[i]) * 0.8);
  const common = {
    component: InvitationComposition,
    inputProps: { template, project },
    compositionWidth: template.width,
    compositionHeight: template.height,
    durationInFrames: totalDuration(template, project),
    fps: template.fps,
    style: { width: "100%", aspectRatio: `${template.width} / ${template.height}`, display: "block" },
  };
  return playing ? <Player {...common} autoPlay loop initiallyMuted clickToPlay={false} /> : <Thumbnail {...common} frameToDisplay={frame} />;
}
