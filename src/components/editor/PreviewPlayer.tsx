"use client";

import { useEffect, type RefObject } from "react";
import { Player, type PlayerRef } from "@remotion/player";
import { totalDuration } from "@/remotion/build";
import { InvitationComposition } from "@/remotion/InvitationComposition";
import type { InvitationProps } from "@/remotion/schema";

/**
 * Client-only: the Player reads the clock and measures the DOM, so it isn't
 * server-rendered.
 *
 * `loop` keeps playback inside one slide. It seeks rather than changing the
 * Player's in/out frames, which would reset the Player and flash black.
 */
export default function PreviewPlayer({
  inputProps,
  playerRef,
  loop,
}: {
  inputProps: InvitationProps;
  playerRef: RefObject<PlayerRef | null>;
  loop?: [number, number] | null;
}) {
  const { template, project } = inputProps;
  const duration = totalDuration(template, project);
  // Never loop outside the video the Player actually has (a seek past the end
  // is clamped back, which would otherwise re-trigger the seek forever).
  const start = loop ? Math.min(Math.max(0, loop[0]), duration - 1) : undefined;
  const end = loop ? Math.min(Math.max(loop[0], loop[1]), duration - 1) : undefined;

  // Jump to the slide when it changes, then keep looping it.
  useEffect(() => {
    const player = playerRef.current;
    if (!player || start === undefined || end === undefined) return;
    player.seekTo(start);
    player.play();
    let seeking = false;
    const onFrame = (e: { detail: { frame: number } }) => {
      const f = e.detail.frame;
      if (seeking) {
        seeking = false;
        return;
      }
      if (f > end || f < start) {
        seeking = true;
        player.seekTo(start);
      }
    };
    player.addEventListener("frameupdate", onFrame);
    return () => player.removeEventListener("frameupdate", onFrame);
  }, [playerRef, start, end]);

  return (
    <Player
      ref={playerRef}
      component={InvitationComposition}
      inputProps={inputProps}
      durationInFrames={duration}
      fps={template.fps}
      compositionWidth={template.width}
      compositionHeight={template.height}
      style={{ width: "100%", aspectRatio: `${template.width} / ${template.height}` }}
      controls
      loop
      autoPlay
      initiallyMuted
    />
  );
}
