import type { OccasionId } from "@/remotion/occasions";

/** Words for each occasion's landing page: what people search for, answered plainly. */
export const OCCASION_COPY: Partial<Record<OccasionId, { h1: string; intro: string; points: string[] }>> = {
  wedding: {
    h1: "Wedding invitation maker: video, PDF card and website",
    intro: "Make your wedding invitation online in minutes. Choose an animated wedding video for WhatsApp, a printable PDF wedding card with your parents' names and every function, or a wedding website where guests reply (RSVP), with maps and a photo album. Type your names, pick a language and preview free.",
    points: ["Haldi, mehendi, sangeet, wedding and reception on one invite", "Hindi, Marathi, Gujarati, Punjabi, Tamil, Telugu, Bengali and more", "Personal links that greet each family by name", "Map QR code to the venue on every function"],
  },
  engagement: {
    h1: "Engagement and roka invitation maker",
    intro: "Create an engagement or roka invitation as a short video, an elegant PDF card or an invitation website. Add the couple's names, the date and venue, and share on WhatsApp the same day.",
    points: ["Ready in minutes, free to preview", "Video, PDF or website invite", "12 Indian languages", "Guest replies and directions built in"],
  },
  birthday: {
    h1: "Birthday invitation maker: video and digital cards",
    intro: "Make a birthday invitation for a first birthday, a milestone or a party. Pick a playful design, add the name, age, date and venue, and send it on WhatsApp as a video, a PDF card or a link where guests reply.",
    points: ["First birthday and kids' party designs", "Add photos and music", "Guest replies and headcount on the website invite", "Free to try"],
  },
  housewarming: {
    h1: "Griha pravesh invitation maker",
    intro: "Invite family and friends to your griha pravesh or housewarming with a traditional video or PDF card in your language. Add the puja time, the new address and a map QR code so everyone finds the way.",
    points: ["Traditional and modern designs", "Puja muhurat and address", "Map QR code to your new home", "Hindi and regional languages"],
  },
  religious: {
    h1: "Puja, kirtan and katha invitation maker",
    intro: "Make an invitation for a puja, satyanarayan katha, kirtan or thread ceremony. Choose a devotional design, add the family name, date and venue, and share it on WhatsApp in minutes.",
    points: ["Devotional designs and blessings", "Hindi, Marathi, Gujarati and more", "Video or PDF", "Free preview"],
  },
  baby: {
    h1: "Baby shower and naming ceremony invitations",
    intro: "Celebrate a godh bharai, baby shower, naamkaran or annaprashan with a soft, joyful invitation as a video, PDF card or website where guests reply.",
    points: ["Baby shower and naming ceremony designs", "Add photos", "Guest replies on the website invite", "Free to try"],
  },
  anniversary: {
    h1: "Anniversary invitation maker",
    intro: "Invite loved ones to celebrate an anniversary, from the first to the golden jubilee, with a video, PDF card or website invite in your language.",
    points: ["Elegant designs for every milestone", "Add your photos and music", "Video, PDF or website", "Free preview"],
  },
};

export const genericCopy = (label: string) => ({
  h1: `${label} invitation maker`,
  intro: `Make a ${label.toLowerCase()} invitation online as an animated video, a PDF card or a website where guests reply. Type the names and details, preview free, and share on WhatsApp in minutes.`,
  points: ["Ready in minutes", "12 Indian languages", "Video, PDF or website invite", "Free preview"],
});
