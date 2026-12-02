"use client";

import { useEffect, useRef, useState } from "react";
import { Music2, VolumeX } from "lucide-react";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import type { MusicSettings } from "@/remotion/schema";

/**
 * Pieces of the website invite: the opening doors, scroll parallax, reveal
 * on scroll, a scratch-to-reveal card and background music. All of them
 * calm down to simple fades for people who prefer reduced motion.
 */

/** Two carved doors that swing open when the guest taps the seal. */
export function OpeningCover({ names, guest, onOpen }: { names: string; guest: string; onOpen: () => void }) {
  const [opening, setOpening] = useState(false);
  const [gone, setGone] = useState(false);
  const reduced = useReducedMotion();
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (gone) return;
    button.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [gone]);

  if (gone) return null;
  const open = () => {
    if (opening) return;
    setOpening(true);
    onOpen();
    setTimeout(() => setGone(true), reduced ? 300 : 1500);
  };
  const initials = names
    .split(/\s*(?:&|and|weds|\+)\s*/i)
    .map((n) => n.trim()[0])
    .filter(Boolean)
    .slice(0, 2)
    .join(" · ");
  const door =
    "absolute top-0 h-full w-1/2 bg-[radial-gradient(circle_at_50%_40%,#8f1d33,#4a0a18_70%)] shadow-[inset_0_0_80px_rgba(0,0,0,0.5)] transition-transform ease-[cubic-bezier(.6,.05,.3,1)] motion-reduce:transition-none";
  const panel = "absolute inset-6 rounded-t-[999px] border-2 border-[#e0b050]/60 sm:inset-10";

  return (
    <div className={`fixed inset-0 z-50 [perspective:1600px] ${opening && reduced ? "opacity-0 transition-opacity duration-300" : ""}`} role="dialog" aria-modal="true" aria-label="Invitation">
      <div className={`${door} left-0 origin-left duration-[1400ms]`} style={{ transform: opening && !reduced ? "rotateY(-105deg)" : undefined }}>
        <div className={panel} />
        <div className="absolute inset-y-0 right-0 w-3 bg-gradient-to-r from-transparent to-black/40" />
      </div>
      <div className={`${door} right-0 origin-right duration-[1400ms]`} style={{ transform: opening && !reduced ? "rotateY(105deg)" : undefined }}>
        <div className={panel} />
        <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-l from-transparent to-black/40" />
      </div>
      <div className={`absolute inset-0 flex flex-col items-center justify-center gap-6 px-6 text-center transition-opacity duration-500 ${opening ? "opacity-0" : ""}`}>
        {guest && <p className="text-sm tracking-[0.2em] text-amber-100/90 uppercase">Dear {guest}</p>}
        <p className="font-display text-4xl text-amber-50 sm:text-5xl">You are invited</p>
        <button
          ref={button}
          onClick={open}
          className="group relative flex size-36 flex-col items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#f6d98b,#b8860b_60%,#7a5300)] text-stone-900 shadow-[0_20px_50px_rgba(0,0,0,0.5)] ring-4 ring-[#e0b050]/40 transition hover:scale-105 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-amber-200"
        >
          <span className="font-display text-2xl">{initials || "✦"}</span>
          <span className="text-[11px] font-semibold tracking-[0.2em] uppercase">Tap to open</span>
          <span className="absolute inset-0 animate-ping rounded-full ring-2 ring-amber-200/40 motion-reduce:hidden" aria-hidden />
        </button>
      </div>
    </div>
  );
}

/** Moves its children against the scroll, for depth. `speed` 0.2 means 20% of the scroll distance. */
export function Parallax({ speed, children, className = "" }: { speed: number; children: React.ReactNode; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      if (el.current) el.current.style.transform = `translate3d(0, ${window.scrollY * speed}px, 0)`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [speed, reduced]);
  return (
    <div ref={el} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
}

/** Fades and lifts its content in as it scrolls into view. */
export function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={el}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out motion-reduce:transition-none ${shown ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100"} ${className}`}
    >
      {children}
    </div>
  );
}

/** Gold foil the guest scratches away (or taps) to reveal the date. */
export function ScratchReveal({ label, children }: { label: string; children: React.ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [revealed, setRevealed] = useState(false);
  const drawing = useRef(false);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.width = r.width * devicePixelRatio;
    c.height = r.height * devicePixelRatio;
    const ctx = c.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, c.width, c.height);
    g.addColorStop(0, "#f6d98b");
    g.addColorStop(0.5, "#c9962a");
    g.addColorStop(1, "#f1cf73");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "rgba(60,30,0,0.75)";
    ctx.font = `${600} ${16 * devicePixelRatio}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(label, c.width / 2, c.height / 2 + 6 * devicePixelRatio);
  }, [label]);

  const scratch = (x: number, y: number) => {
    const c = canvas.current;
    if (!c || revealed) return;
    const r = c.getBoundingClientRect();
    const ctx = c.getContext("2d")!;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc((x - r.left) * devicePixelRatio, (y - r.top) * devicePixelRatio, 26 * devicePixelRatio, 0, Math.PI * 2);
    ctx.fill();
    // Reveal fully once about half is scratched.
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    let clear = 0;
    for (let i = 3; i < data.length; i += 64) if (data[i] === 0) clear++;
    if (clear / (data.length / 64) > 0.45) setRevealed(true);
  };

  return (
    <div className="relative overflow-hidden rounded-3xl">
      <div className="p-8 text-center">{children}</div>
      <canvas
        ref={canvas}
        aria-hidden
        className={`absolute inset-0 h-full w-full cursor-grab touch-none transition-opacity duration-700 ${revealed ? "pointer-events-none opacity-0" : ""}`}
        onPointerDown={(e) => {
          drawing.current = true;
          scratch(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => drawing.current && scratch(e.clientX, e.clientY)}
        onPointerUp={() => (drawing.current = false)}
        onPointerLeave={() => (drawing.current = false)}
      />
      {!revealed && (
        <button onClick={() => setRevealed(true)} className="absolute right-3 bottom-3 rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-stone-800 backdrop-blur">
          Reveal
        </button>
      )}
    </div>
  );
}

/** Falling petals behind the hero (decorative). */
export function Petals() {
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: 14 }, (_, i) => (
        <span
          key={i}
          className="absolute top-[-5%] block size-3 rounded-[60%_0] bg-gradient-to-br from-[#f4a6b4] to-[#d9536b] opacity-80"
          style={{ left: `${(i * 37) % 100}%`, animation: `petal-fall ${9 + (i % 5) * 2}s linear ${i * 0.8}s infinite` }}
        />
      ))}
    </div>
  );
}

/** Background music from the invite, started by the guest's tap on the seal. */
export function useInviteMusic(music: MusicSettings | null) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!music) return;
    const a = new Audio(music.src);
    a.volume = Math.min(1, music.volume ?? 0.8);
    a.loop = false;
    const onTime = () => {
      if (a.currentTime >= music.end) a.currentTime = music.start;
    };
    a.addEventListener("timeupdate", onTime);
    audio.current = a;
    return () => {
      a.pause();
      a.removeEventListener("timeupdate", onTime);
      audio.current = null;
    };
  }, [music]);
  const play = () => {
    const a = audio.current;
    if (!a || !music) return;
    a.currentTime = music.start;
    a.play()
      .then(() => setPlaying(true))
      .catch(() => {});
  };
  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) a.play().then(() => setPlaying(true)).catch(() => {});
    else {
      a.pause();
      setPlaying(false);
    }
  };
  return { play, toggle, playing, has: !!music };
}

export function MusicButton({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      aria-label={playing ? "Pause music" : "Play music"}
      aria-pressed={playing}
      className="fixed right-4 bottom-4 z-40 flex size-12 items-center justify-center rounded-full bg-stone-900/80 text-amber-100 shadow-lg backdrop-blur hover:bg-stone-900"
    >
      {playing ? <Music2 className="size-5 animate-pulse motion-reduce:animate-none" aria-hidden /> : <VolumeX className="size-5" aria-hidden />}
    </button>
  );
}
