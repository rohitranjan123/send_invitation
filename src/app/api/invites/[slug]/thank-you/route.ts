import { saveDraft } from "@/lib/growth/store";
import { checkKey, getInvite } from "@/lib/invites/store";
import type { LanguageCode } from "@/remotion/i18n";
import { newSlide, projectSchema, type Project } from "@/remotion/slides";

/** Thank-you wording per language (written by Claude; needs native review like the rest). */
const THANKS: Record<LanguageCode, { heading: string; message: string; closing: string }> = {
  en: { heading: "Thank you", message: "for being part of our celebration", closing: "With love and gratitude" },
  hi: { heading: "धन्यवाद", message: "हमारी खुशियों में शामिल होने के लिए", closing: "प्रेम और आभार सहित" },
  mr: { heading: "धन्यवाद", message: "आमच्या आनंदात सहभागी झाल्याबद्दल", closing: "प्रेम आणि कृतज्ञतेसह" },
  gu: { heading: "આભાર", message: "અમારી ખુશીમાં સહભાગી થવા બદલ", closing: "પ્રેમ અને આભાર સાથે" },
  bn: { heading: "ধন্যবাদ", message: "আমাদের আনন্দে অংশ নেওয়ার জন্য", closing: "ভালোবাসা ও কৃতজ্ঞতায়" },
  ta: { heading: "நன்றி", message: "எங்கள் கொண்டாட்டத்தில் கலந்துகொண்டதற்கு", closing: "அன்புடனும் நன்றியுடனும்" },
  te: { heading: "ధన్యవాదాలు", message: "మా వేడుకలో పాల్గొన్నందుకు", closing: "ప్రేమతో, కృతజ్ఞతతో" },
  kn: { heading: "ಧನ್ಯವಾದಗಳು", message: "ನಮ್ಮ ಸಂಭ್ರಮದಲ್ಲಿ ಭಾಗಿಯಾದದ್ದಕ್ಕೆ", closing: "ಪ್ರೀತಿ ಮತ್ತು ಕೃತಜ್ಞತೆಯೊಂದಿಗೆ" },
  ml: { heading: "നന്ദി", message: "ഞങ്ങളുടെ ആഘോഷത്തിൽ പങ്കുചേർന്നതിന്", closing: "സ്നേഹത്തോടെയും നന്ദിയോടെയും" },
  pa: { heading: "ਧੰਨਵਾਦ", message: "ਸਾਡੀ ਖੁਸ਼ੀ ਵਿੱਚ ਸ਼ਾਮਲ ਹੋਣ ਲਈ", closing: "ਪਿਆਰ ਅਤੇ ਸ਼ੁਕਰਾਨੇ ਸਹਿਤ" },
  or: { heading: "ଧନ୍ୟବାଦ", message: "ଆମ ଖୁସିରେ ସାମିଲ ହେବା ପାଇଁ", closing: "ସ୍ନେହ ଓ କୃତଜ୍ଞତା ସହ" },
  ur: { heading: "شکریہ", message: "ہماری خوشیوں میں شامل ہونے کے لیے", closing: "محبت اور تشکر کے ساتھ" },
};

/**
 * Start a matching thank-you video from the live invite: same design,
 * names, photo, colours and language, with thank-you wording. Opens as a
 * draft in the editor; the original purchase covers the same design.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/invites/[slug]/thank-you">) {
  const { slug } = await ctx.params;
  const invite = getInvite(slug);
  const body = await request.json().catch(() => ({}));
  if (!checkKey(invite, body.key)) return Response.json({ error: "Not found" }, { status: 404 });
  const parsed = projectSchema.safeParse(invite.project);
  if (!parsed.success) return Response.json({ error: "Invite not found" }, { status: 404 });
  const p = parsed.data;
  const t = THANKS[p.language] ?? THANKS.en;

  const couple = newSlide("couple");
  couple.values = { heading: t.heading, message: t.message };
  const slides = [couple];
  if (p.globals.photo) {
    const photo = newSlide("photo");
    photo.values = { caption: "" };
    slides.push(photo);
  }
  // Close with the families' names, as on the invite (no RSVP details).
  const from = p.slides.find((s) => s.type === "blessings");
  const signOff = newSlide("blessings");
  signOff.values = { ...(from?.values.families ? { families: from.values.families } : {}), heading: t.closing, message: "" };
  slides.push(signOff);

  const project: Project = { ...p, slides };
  const draft = saveDraft({ templateId: invite.templateId, format: "video", project, music: invite.music ?? null });
  return Response.json({ url: `/d/${draft.id}` });
}
