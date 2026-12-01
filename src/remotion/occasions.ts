import { LANGUAGES, type EventType, type LanguageCode } from "./i18n";

/**
 * Occasions group the events (for dropdowns and the home page filter) and
 * decide how the names slide works: a couple joined with "&", or one name
 * with a subtitle.
 */
export const OCCASION_IDS = [
  "wedding",
  "engagement",
  "birthday",
  "baby",
  "housewarming",
  "inauguration",
  "religious",
  "anniversary",
  "farewell",
  "festival",
  "party",
] as const;
export type OccasionId = (typeof OCCASION_IDS)[number];

export type Occasion = {
  id: OccasionId;
  label: string;
  events: EventType[];
  /** Two names joined by "&" (couples), or one name and a subtitle. */
  couple: boolean;
  name1Label: string;
  name2Label: string;
  /** Opens with a religious blessing line by default. */
  auspicious: boolean;
};

export const OCCASIONS: Record<OccasionId, Occasion> = {
  wedding: { id: "wedding", label: "Wedding", events: ["wedding", "haldi", "mehendi", "sangeet", "reception", "baraat", "cocktail", "tilak"], couple: true, name1Label: "Bride's name", name2Label: "Groom's name", auspicious: true },
  engagement: { id: "engagement", label: "Engagement & Roka", events: ["engagement", "roka"], couple: true, name1Label: "Bride's name", name2Label: "Groom's name", auspicious: true },
  birthday: { id: "birthday", label: "Birthday", events: ["birthday", "firstBirthday"], couple: false, name1Label: "Birthday star", name2Label: "Subtitle (e.g. turns 30!)", auspicious: false },
  baby: { id: "baby", label: "Baby & kids", events: ["babyShower", "namingCeremony", "annaprashan", "mundan"], couple: false, name1Label: "Name (baby or parents)", name2Label: "Subtitle", auspicious: true },
  housewarming: { id: "housewarming", label: "Griha Pravesh", events: ["housewarming"], couple: false, name1Label: "Family name", name2Label: "Subtitle (e.g. our new home)", auspicious: true },
  inauguration: { id: "inauguration", label: "Inauguration & opening", events: ["inauguration", "shopOpening"], couple: false, name1Label: "Business or venue name", name2Label: "Tagline", auspicious: true },
  religious: { id: "religious", label: "Puja & religious", events: ["puja", "kirtan", "satyanarayan", "threadCeremony"], couple: false, name1Label: "Host family", name2Label: "Subtitle", auspicious: true },
  anniversary: { id: "anniversary", label: "Anniversary", events: ["anniversary"], couple: true, name1Label: "First name", name2Label: "Second name", auspicious: false },
  farewell: { id: "farewell", label: "Retirement & farewell", events: ["retirement", "farewell"], couple: false, name1Label: "Name", name2Label: "Role or subtitle", auspicious: false },
  festival: { id: "festival", label: "Festivals", events: ["diwali", "holi", "navratri", "eid", "christmas", "newYear"], couple: false, name1Label: "Host", name2Label: "Subtitle", auspicious: false },
  party: { id: "party", label: "Get-together & other", events: ["getTogether", "custom"], couple: false, name1Label: "Host", name2Label: "Subtitle", auspicious: false },
};

export function occasionOfEvent(event: EventType): OccasionId {
  return OCCASION_IDS.find((o) => OCCASIONS[o].events.includes(event)) ?? "party";
}

/** Default names for an occasion, in the invite's language. */
export function defaultNames(occasion: OccasionId, lang: LanguageCode): { name1: string; name2: string } {
  const s = LANGUAGES[lang].samples;
  const L = LANGUAGES[lang];
  const family = s.families.split("\n")[0];
  switch (occasion) {
    case "wedding":
    case "engagement":
    case "anniversary":
      return { name1: s.bride, name2: s.groom };
    case "birthday":
      return { name1: s.bride, name2: L.events.birthday };
    case "farewell":
      return { name1: s.groom, name2: "" };
    case "inauguration":
      return { name1: s.venue, name2: L.events.inauguration };
    case "baby":
      return { name1: family, name2: "" };
    default:
      return { name1: family, name2: "" };
  }
}
