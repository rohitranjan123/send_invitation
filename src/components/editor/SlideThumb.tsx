"use client";

import { memo } from "react";
import { Thumbnail } from "@remotion/player";
import { slideDuration } from "@/remotion/build";
import { InvitationComposition } from "@/remotion/InvitationComposition";
import type { Template } from "@/remotion/schema";
import type { Project, Slide } from "@/remotion/slides";

/**
 * A still of one slide, rendered live from the template (no image files).
 * Shows the frame where the slide's entrance animations have settled.
 */
function SlideThumbInner({ template, project, slide, watermark, mapQr, fingerprint }: { template: Template; project: Project; slide: Slide; watermark?: boolean; mapQr?: "on" | "preview" | null; fingerprint?: string }) {
  const single: Project = { ...project, slides: [slide] };
  const duration = slideDuration(template, slide);
  return (
    <Thumbnail
      component={InvitationComposition}
      inputProps={{ template, project: single, watermark, mapQr, fingerprint }}
      compositionWidth={template.width}
      compositionHeight={template.height}
      durationInFrames={duration}
      fps={template.fps}
      frameToDisplay={Math.round(duration * 0.82)}
      style={{ width: "100%", aspectRatio: `${template.width} / ${template.height}`, display: "block" }}
    />
  );
}

export default memo(SlideThumbInner);
