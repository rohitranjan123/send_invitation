/** How customers reach us. Shown on the Contact and About pages, the footer and the legal pages. */
export const CONTACT = {
  email: "rohit2020official@gmail.com",
  phone: "+91 95691 14916",
  phoneHref: "tel:+919569114916",
  /** WhatsApp number in international format without "+". */
  whatsapp: "919569114916",
  whatsappHours: "24×7",
  callHours: "10 am to 7 pm IST, Monday to Saturday",
  /**
   * Social pages. Fill in the full https:// address of each page you have;
   * empty ones are not shown anywhere.
   */
  social: [
    { name: "Instagram", url: "" },
    { name: "Facebook", url: "" },
    { name: "YouTube", url: "" },
    { name: "Pinterest", url: "" },
    { name: "X (Twitter)", url: "" },
    { name: "LinkedIn", url: "" },
  ],
} as const;

export const whatsappLink = (text = "Hi! I need help with an invitation.") => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(text)}`;
export const socialLinks = () => CONTACT.social.filter((s) => s.url.startsWith("https://"));
