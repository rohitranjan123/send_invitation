"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * One shared <audio> for previews in the music picker and trimmer, so only
 * one thing plays at a time. play(id, src, from, to) stops at `to` with a
 * short fade.
 */
export function usePreviewAudio() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [time, setTime] = useState(0);
  const stopAt = useRef<number | null>(null);
  const raf = useRef<number | null>(null);

  const stop = useCallback(() => {
    audio.current?.pause();
    if (raf.current) cancelAnimationFrame(raf.current);
    setPlaying(null);
  }, []);

  const play = useCallback(
    (id: string, src: string, from = 0, to?: number, volume = 1) => {
      if (!audio.current) audio.current = new Audio();
      const a = audio.current;
      if (playing === id) return stop();
      if (!a.src.endsWith(src)) a.src = src;
      a.currentTime = from;
      a.volume = volume;
      stopAt.current = to ?? null;
      a.play().catch(() => setPlaying(null));
      setPlaying(id);
      const tick = () => {
        setTime(a.currentTime);
        const end = stopAt.current;
        if (end != null) {
          const left = end - a.currentTime;
          if (left <= 0) return stop();
          if (left < 0.4) a.volume = Math.max(0, volume * (left / 0.4));
        }
        if (a.ended) return stop();
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    },
    [playing, stop],
  );

  useEffect(() => stop, [stop]);
  return { play, stop, playing, time };
}
