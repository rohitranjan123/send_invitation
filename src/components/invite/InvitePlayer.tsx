"use client";

import { Player, Thumbnail } from "@remotion/player";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import { totalDuration } from "@/remotion/build";
import { InvitationComposition } from "@/remotion/InvitationComposition";
import type { MusicSettings, Template } from "@/remotion/schema";
import type { Project } from "@/remotion/slides";

/** The paid invite, played live in the guest's browser (no watermark). */
export default function InvitePlayer({ template, project, music, guestName, watermark = false }: { template: Template; project: Project; music: MusicSettings | null; guestName?: string; watermark?: boolean }) {
  const reduced = useReducedMotion();
  const common = {
    component: InvitationComposition,
    inputProps: { template, project, music, guestName: guestName || undefined, watermark },
    compositionWidth: template.width,
    compositionHeight: template.height,
    durationInFrames: totalDuration(template, project),
    fps: template.fps,
    style: { width: "100%", aspectRatio: `${template.width} / ${template.height}`, display: "block" },
  };
  return reduced ? <Thumbnail {...common} frameToDisplay={60} /> : <Player {...common} autoPlay loop initiallyMuted controls />;
}
