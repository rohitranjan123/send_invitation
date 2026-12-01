import type { FontKey } from "./fonts";
import type { LanguageCode } from "./i18n";

// Font sets without the font files, so server code can use them without
// loading Remotion.
/** How templates refer to type: by role, so the chosen font set fills it in. */
export const FONT_ROLES = ["script", "heading", "body", "accent"] as const;
export type FontRole = (typeof FONT_ROLES)[number];

export type FontSet = { id: string; name: string; roles: Record<FontRole, FontKey> };

const set = (id: string, name: string, script: FontKey, heading: FontKey, body: FontKey, accent: FontKey): FontSet => ({
  id,
  name,
  roles: { script, heading, body, accent },
});

/** Font sets offered for each language; the first is the default. */
export const FONT_SETS: Record<LanguageCode, FontSet[]> = {
  en: [
    set("classic", "Classic (Great Vibes + Playfair)", "greatVibes", "playfair", "cormorant", "marcellus"),
    set("royal", "Royal (Parisienne + Cinzel)", "parisienne", "cinzel", "ebGaramond", "cinzel"),
    set("modern", "Modern (Allura + Montserrat)", "allura", "montserrat", "poppins", "montserrat"),
    set("storybook", "Storybook (Dancing Script + Lora)", "dancingScript", "lora", "libreBaskerville", "lora"),
    set("elegant", "Elegant (Alex Brush + Garamond)", "alexBrush", "ebGaramond", "cormorant", "marcellus"),
    set("pinyon", "Romantic (Pinyon Script + Cormorant)", "pinyonScript", "cormorant", "cormorant", "marcellus"),
    set("regal", "Regal (Tangerine + Cinzel Decorative)", "tangerine", "cinzelDecorative", "ebGaramond", "cinzel"),
    set("minimal", "Minimal (Sacramento + Josefin Sans)", "sacramento", "josefinSans", "josefinSans", "josefinSans"),
    set("italian", "Italian (Italianno + Bodoni)", "italianno", "bodoniModa", "lora", "bodoniModa"),
    set("vintage", "Vintage (Rouge Script + Playfair)", "rougeScript", "playfair", "libreBaskerville", "marcellus"),
    set("luxe", "Luxe (Lavishly Yours + Bodoni)", "lavishlyYours", "bodoniModa", "cormorant", "cinzel"),
    set("flourish", "Flourish (Mea Culpa + Cormorant)", "meaCulpa", "cormorant", "ebGaramond", "marcellus"),
  ],
  hi: [
    set("traditional", "Traditional (Yatra One + Rozha One)", "yatraOne", "rozhaOne", "martel", "hind"),
    set("elegant", "Elegant (Amita + Tiro)", "amita", "tiroDevanagari", "sahitya", "mukta"),
    set("handwritten", "Handwritten (Kalam)", "kalam", "kalam", "kalam", "hind"),
    set("festive", "Festive (Tillana + Eczar)", "tillana", "eczar", "laila", "khand"),
    set("graceful", "Graceful (Kurale + Halant)", "kurale", "halant", "halant", "gotu"),
    set("bold", "Bold (Sura + Palanquin Dark)", "sura", "palanquinDark", "laila", "khand"),
  ],
  mr: [
    set("traditional", "Traditional (Yatra One + Rozha One)", "yatraOne", "rozhaOne", "martel", "hind"),
    set("elegant", "Elegant (Amita + Tiro)", "amita", "tiroDevanagari", "sahitya", "mukta"),
    set("handwritten", "Handwritten (Kalam)", "kalam", "kalam", "kalam", "hind"),
    set("festive", "Festive (Tillana + Eczar)", "tillana", "eczar", "laila", "khand"),
    set("graceful", "Graceful (Kurale + Halant)", "kurale", "halant", "halant", "gotu"),
  ],
  gu: [
    set("festive", "Festive (Shrikhand + Kumar One)", "shrikhand", "kumarOne", "rasa", "hindVadodara"),
    set("classic", "Classic (Rasa)", "rasa", "rasa", "hindVadodara", "hindVadodara"),
    set("playful", "Playful (Mogra + Farsan)", "mogra", "farsan", "hindVadodara", "farsan"),
  ],
  bn: [
    set("classic", "Classic (Galada + Tiro Bangla)", "galada", "tiroBangla", "hindSiliguri", "hindSiliguri"),
    set("serif", "Serif (Noto Serif Bengali)", "notoSerifBengali", "notoSerifBengali", "hindSiliguri", "hindSiliguri"),
    set("soft", "Soft (Atma + Mina)", "atma", "mina", "balooDa2", "balooDa2"),
  ],
  ta: [
    set("classic", "Classic (Arima + Tiro Tamil)", "arima", "tiroTamil", "hindMadurai", "hindMadurai"),
    set("soft", "Soft (Meera Inimai)", "meeraInimai", "arima", "hindMadurai", "hindMadurai"),
    set("modern", "Modern (Catamaran + Mukta Malar)", "catamaran", "muktaMalar", "muktaMalar", "pavanam"),
  ],
  te: [
    set("classic", "Classic (Ramabhadra + Tiro Telugu)", "ramabhadra", "tiroTelugu", "hindGuntur", "hindGuntur"),
    set("serif", "Serif (Suravaram)", "suravaram", "tiroTelugu", "hindGuntur", "hindGuntur"),
    set("decorative", "Decorative (Gidugu + NTR)", "gidugu", "ntr", "mallanna", "gurajada"),
  ],
  kn: [
    set("classic", "Classic (Baloo Tamma + Tiro Kannada)", "balooTamma2", "tiroKannada", "notoSerifKannada", "notoSerifKannada"),
  ],
  ml: [
    set("classic", "Classic (Chilanka + Manjari)", "chilanka", "manjari", "manjari", "manjari"),
    set("rounded", "Rounded (Baloo Chettan)", "balooChettan2", "balooChettan2", "manjari", "manjari"),
    set("clean", "Clean (Gayathri)", "gayathri", "gayathri", "manjari", "gayathri"),
  ],
  pa: [
    set("classic", "Classic (Baloo Paaji + Tiro Gurmukhi)", "balooPaaji2", "tiroGurmukhi", "muktaMahee", "muktaMahee"),
    set("modern", "Modern (Noto Sans Gurmukhi)", "balooPaaji2", "notoSansGurmukhi", "notoSansGurmukhi", "muktaMahee"),
  ],
  or: [
    set("classic", "Classic (Baloo Bhaina + Noto Serif Odia)", "balooBhaina2", "notoSerifOriya", "notoSerifOriya", "notoSerifOriya"),
  ],
  ur: [
    set("nastaliq", "Nastaliq (Gulzar + Noto Nastaliq)", "gulzar", "notoNastaliqUrdu", "notoNastaliqUrdu", "notoNastaliqUrdu"),
    set("naskh", "Naskh (Aref Ruqaa + Amiri)", "arefRuqaa", "amiri", "lateef", "mirza"),
  ],
};

export function getFontSet(lang: LanguageCode, id?: string): FontSet {
  const sets = FONT_SETS[lang];
  return sets.find((s) => s.id === id) ?? sets[0];
}
