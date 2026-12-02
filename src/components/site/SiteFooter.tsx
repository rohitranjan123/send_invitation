import Link from "next/link";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { CONTACT, socialLinks, whatsappLink } from "@/lib/site/contact";
import { InstallButton } from "@/components/app/AppShell";

/** Footer shared by the marketing pages. */
export function SiteFooter() {
  const social = socialLinks();
  return (
    <footer className="border-t border-stone-900/5 bg-white/50">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 text-sm text-stone-600 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-2">
          <span className="font-display text-2xl text-stone-800">
            Invite <em>Studio</em>
          </span>
          <p>Video, PDF and website invitations for every Indian celebration, in 12 languages.</p>
          <p className="text-xs text-stone-500">Original designs · licensed music · no film songs</p>
        </div>
        <nav aria-label="Company" className="flex flex-col gap-2">
          <p className="font-medium text-stone-900">Company</p>
          <Link href="/about" className="hover:text-stone-900">
            About us
          </Link>
          <Link href="/contact" className="hover:text-stone-900">
            Contact us
          </Link>
          <Link href="/faq" className="hover:text-stone-900">
            FAQ
          </Link>
          <Link href="/done-for-you" className="hover:text-stone-900">
            Made for you
          </Link>
        </nav>
        <nav aria-label="Legal" className="flex flex-col gap-2">
          <p className="font-medium text-stone-900">Policies</p>
          <Link href="/terms" className="hover:text-stone-900">
            Terms of service
          </Link>
          <Link href="/privacy" className="hover:text-stone-900">
            Privacy policy
          </Link>
          <Link href="/refunds" className="hover:text-stone-900">
            Refunds and changes
          </Link>
        </nav>
        <div className="flex flex-col gap-2">
          <p className="font-medium text-stone-900">Talk to us</p>
          <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-stone-900">
            <MessageCircle className="size-4 text-emerald-700" aria-hidden /> WhatsApp {CONTACT.whatsappHours}
          </a>
          <a href={CONTACT.phoneHref} className="inline-flex items-center gap-2 hover:text-stone-900">
            <Phone className="size-4" aria-hidden /> {CONTACT.phone}
          </a>
          <a href={`mailto:${CONTACT.email}`} className="inline-flex items-center gap-2 break-all hover:text-stone-900">
            <Mail className="size-4 shrink-0" aria-hidden /> {CONTACT.email}
          </a>
          <InstallButton className="mt-1 inline-flex items-center gap-2 self-start rounded-full bg-stone-900 px-4 py-2 text-white hover:bg-stone-800" />
          {social.length > 0 && (
            <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1" aria-label="Follow us">
              {social.map((s) => (
                <li key={s.name}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-stone-900 hover:underline">
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <p className="border-t border-stone-900/5 py-5 text-center text-xs text-stone-500">© Invite Studio. Prices include GST.</p>
    </footer>
  );
}
