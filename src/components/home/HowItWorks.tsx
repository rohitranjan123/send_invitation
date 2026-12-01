import { Download, PenLine, Sparkles } from "lucide-react";

const STEPS = [
  { icon: Sparkles, title: "Pick your occasion", text: "Wedding, birthday, griha pravesh, puja and 30 more, in 12 Indian languages." },
  { icon: PenLine, title: "Type your names", text: "See them on real designs straight away. Change slides, fonts, colours and music." },
  { icon: Download, title: "Download and share", text: "Pay only when it's perfect. Get HD and WhatsApp-size video, or a print-ready PDF." },
];

export function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-title" className="scroll-mt-20 border-t border-stone-900/5 bg-white/60">
      <div className="mx-auto max-w-7xl px-5 py-20">
        <div className="mb-12 flex flex-col items-center gap-2 text-center">
          <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">How it works</p>
          <h2 id="how-title" className="font-display text-4xl text-stone-900 sm:text-5xl">
            Ready in minutes, not days
          </h2>
          <p className="max-w-lg text-stone-600">No waiting for a designer. You see every change as you make it.</p>
        </div>
        <ol className="grid gap-8 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="relative flex flex-col items-center gap-3 text-center">
              <span className="relative flex size-16 items-center justify-center rounded-full bg-[#fbf7f1] text-[#9b2335] ring-1 ring-stone-900/10">
                <Icon className="size-6" strokeWidth={1.6} aria-hidden />
                <span className="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full bg-[#7a1230] text-xs font-semibold text-white">{i + 1}</span>
              </span>
              <h3 className="font-display text-2xl text-stone-900">{title}</h3>
              <p className="max-w-xs text-sm text-stone-600">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
