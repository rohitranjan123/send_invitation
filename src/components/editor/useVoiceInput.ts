"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* Minimal typing for the Web Speech API (not in TypeScript's DOM lib). */
type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getRecognition(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Voice typing with the browser's speech recognition, in the invite's
 * language. Chrome sends the audio to Google to transcribe it; Safari can do
 * it on the device. Only one field listens at a time.
 */
export function useVoiceInput() {
  const [supported, setSupported] = useState(false);
  const [listeningId, setListeningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);

  // Detect support after mount so server and client render the same HTML.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(!!getRecognition());
  }, []);

  const stop = useCallback(() => {
    rec.current?.stop();
    rec.current = null;
    setListeningId(null);
  }, []);

  /** Start listening for field `id`; `onText` gets each finished phrase. */
  const start = useCallback(
    (id: string, lang: string, onText: (text: string) => void) => {
      const Ctor = getRecognition();
      if (!Ctor) return;
      if (listeningId === id) return stop();
      rec.current?.stop();
      const r = new Ctor();
      r.lang = lang;
      r.interimResults = false;
      r.continuous = true;
      r.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          if (res.isFinal) onText(res[0].transcript.trim());
        }
      };
      r.onerror = (e) => {
        setError(
          e.error === "not-allowed"
            ? "Microphone access was blocked. Allow it in the browser's address bar."
            : e.error === "language-not-supported"
              ? "This browser can't recognise speech in this language."
              : e.error === "no-speech"
                ? null
                : `Voice typing stopped (${e.error}).`,
        );
      };
      r.onend = () => setListeningId((cur) => (cur === id ? null : cur));
      setError(null);
      rec.current = r;
      setListeningId(id);
      r.start();
    },
    [listeningId, stop],
  );

  useEffect(() => stop, [stop]);
  return { supported, listeningId, error, start, stop };
}
