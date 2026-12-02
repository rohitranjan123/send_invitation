"use client";

import { useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { BRAND, DONE_FOR_YOU, inr } from "@/lib/commerce/config";
import { FEATURES } from "@/lib/settings/live";
import { useSettingsReady } from "@/lib/settings/client";
import { CONTACT } from "@/lib/site/contact";

const TOPICS = [
  { label: "Help me choose a design", text: "Hi! Can you help me choose an invitation design?" },
  { label: `Make it for me (${inr(DONE_FOR_YOU.price)})`, text: "Hi! I'd like your team to make my invitation for me." },
  { label: "Question about payment or download", text: "Hi! I have a question about my payment or download." },
];

/**
 * Floating WhatsApp help. Needs NEXT_PUBLIC_WHATSAPP_NUMBER; in development
 * without it, the button shows where it will appear.
 */
export function WhatsAppHelp({ context }: { context?: string }) {
  const [open, setOpen] = useState(false);
  useSettingsReady();
  const configured = CONTACT.whatsapp.length > 6;
  if (!FEATURES.whatsappHelp) return null;
  if (!configured && process.env.NODE_ENV === "production") return null;
  const link = (text: string) => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(context ? `${text} (${context})` : text)}`;

  return (
    <div className={`fixed right-4 z-40 flex flex-col items-end gap-3 sm:right-6 md:bottom-6 ${context?.startsWith("editor") ? "max-md:hidden" : "bottom-[calc(5.5rem+env(safe-area-inset-bottom))]"}`}>
      {open && (
        <div role="dialog" aria-label="WhatsApp help" className="w-72 overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-stone-900/10">
          <div className="bg-[#075e54] px-4 py-3 text-white">
            <p className="font-medium">Talk to a person</p>
            <p className="text-xs text-emerald-100">Replies {BRAND.supportHours}</p>
          </div>
          <ul className="flex flex-col p-2">
            {TOPICS.map((t) => (
              <li key={t.label}>
                {configured ? (
                  <a href={link(t.text)} target="_blank" rel="noopener noreferrer" className="block rounded-lg px-3 py-2.5 text-sm text-stone-800 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-[#25d366]">
                    {t.label}
                  </a>
                ) : (
                  <span className="block px-3 py-2.5 text-sm text-stone-400">{t.label}</span>
                )}
              </li>
            ))}
          </ul>
          {!configured && <p className="border-t border-stone-100 px-4 py-2 text-[11px] text-amber-700">Set NEXT_PUBLIC_WHATSAPP_NUMBER to turn this on.</p>}
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? "Close WhatsApp help" : "Get help on WhatsApp"}
        className="flex size-14 items-center justify-center rounded-full bg-[#25d366] text-white shadow-[0_10px_30px_-8px_rgba(37,211,102,0.7)] transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#075e54] motion-reduce:transition-none"
      >
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
      </button>
    </div>
  );
}
