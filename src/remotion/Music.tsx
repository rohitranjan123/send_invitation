import React from "react";
import { Audio, Sequence, useVideoConfig } from "remotion";
import type { MusicSettings } from "./schema";

/** Short ramps where a loop restarts, so the seam doesn't click. */
const SEAM_SECONDS = 0.25;

/**
 * Plays the chosen slice of a track under the whole video. If the slice is
 * shorter than the video it repeats. Fades apply to the video's start and end.
 */
export const Music: React.FC<{ music: MusicSettings }> = ({ music }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const clip = Math.max(fps, Math.round((music.end - music.start) * fps));
  const loops = Math.ceil(durationInFrames / clip);
  const fadeIn = music.fadeIn * fps;
  const fadeOut = music.fadeOut * fps;
  const seam = SEAM_SECONDS * fps;

  return (
    <>
      {Array.from({ length: loops }, (_, k) => {
        const from = k * clip;
        const length = Math.min(clip, durationInFrames - from);
        const last = k === loops - 1;
        return (
          <Sequence key={k} from={from} durationInFrames={length} name={`Music ${k + 1}`} layout="none">
            <Audio
              src={music.src}
              trimBefore={Math.round(music.start * fps)}
              volume={(f) => {
                const g = from + f; // frame in the whole video
                let v = music.volume;
                if (fadeIn > 0) v *= Math.min(1, g / fadeIn);
                if (fadeOut > 0) v *= Math.min(1, (durationInFrames - g) / fadeOut);
                if (k > 0) v *= Math.min(1, f / seam);
                if (!last) v *= Math.min(1, (length - f) / seam);
                return Math.max(0, v);
              }}
            />
          </Sequence>
        );
      })}
    </>
  );
};
