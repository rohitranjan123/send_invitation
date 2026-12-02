/**
 * Languages for a whole invite: the fixed phrases templates use ({{t.key}}),
 * event names, sample text for new slides, locale for dates and the speech
 * recognition language for voice typing.
 *
 * Translations were written by Claude and should be checked by a native
 * speaker before launch.
 */

export const LANGUAGE_CODES = ["en", "hi", "mr", "gu", "bn", "ta", "te", "kn", "ml", "pa", "or", "ur"] as const;
export type LanguageCode = (typeof LANGUAGE_CODES)[number];

export const EVENT_TYPES = ["haldi", "mehendi", "sangeet", "wedding", "reception", "baraat", "cocktail", "engagement", "roka", "tilak", "birthday", "firstBirthday", "babyShower", "namingCeremony", "annaprashan", "mundan", "housewarming", "inauguration", "shopOpening", "puja", "kirtan", "satyanarayan", "threadCeremony", "anniversary", "retirement", "farewell", "diwali", "holi", "navratri", "eid", "christmas", "newYear", "getTogether", "custom"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

type Phrases = {
  weddingOf: string;
  together: string;
  requestPleasure: string;
  saveTheDate: string;
  withBlessings: string;
  presenceBlessing: string;
  rsvp: string;
  onwards: string;
  dressCode: string;
  /** Opening blessing for weddings. */
  invocation: string;
  /** Opening blessing for other auspicious occasions (defaults to `invocation`). */
  invocationGeneral?: string;
  joinUs: string;
  lookForward: string;
};

type Samples = { bride: string; groom: string; families: string; venue: string; address: string };

export type Language = {
  code: LanguageCode;
  name: string;
  nativeName: string;
  /** Intl locale for dates and times. */
  locale: string;
  /** Web Speech API language for the microphone. */
  speech: string;
  dir: "ltr" | "rtl";
  phrases: Phrases;
  events: Record<EventType, string>;
  samples: Samples;
};

const EN_EVENT_MESSAGES: Partial<Record<EventType, string>> = {
  haldi: "Come, colour us yellow as we begin our forever",
  mehendi: "Join us for an evening of henna, music and laughter",
  sangeet: "Get ready to dance the night away",
  wedding: "as we take the seven vows",
  reception: "Join us for dinner and celebrations",
  engagement: "as we exchange rings and promises",
  roka: "as two families come together",
  tilak: "Join us as the families come together",
  baraat: "Dance with us as the groom arrives",
  cocktail: "Raise a glass with us",
  birthday: "Come celebrate with cake, laughter and love",
  firstBirthday: "Our little one is turning one!",
  babyShower: "Shower the mother-to-be with love and blessings",
  namingCeremony: "Bless our little one as we give them a name",
  annaprashan: "Join us for our baby's first taste of rice",
  mundan: "Join us for our little one's mundan sanskar",
  housewarming: "Bless our new home with your presence",
  inauguration: "Be our guest as we open our doors",
  shopOpening: "Join us for the grand opening",
  puja: "Seek blessings with us",
  kirtan: "Join us for an evening of devotion and bhajans",
  satyanarayan: "Join us for the Satyanarayan Katha and prasad",
  threadCeremony: "Bless him as he begins a new chapter",
  anniversary: "Celebrate our years of togetherness with us",
  retirement: "Celebrate a wonderful career with us",
  farewell: "Let's make it a memorable goodbye",
  diwali: "Light up the evening with us",
  holi: "Come play with colours",
  navratri: "Dance garba and dandiya with us",
  eid: "Celebrate Eid with us",
  christmas: "Celebrate the season of joy with us",
  newYear: "Ring in the new year with us",
  getTogether: "Let's catch up over good food",
};
const HI_EVENT_MESSAGES: Partial<Record<EventType, string>> = {
  haldi: "आइए, हल्दी के रंग में रंग जाएँ",
  mehendi: "मेहंदी, संगीत और हँसी की एक शाम",
  sangeet: "आइए, पूरी रात साथ नाचें",
  wedding: "सात फेरों के पावन अवसर पर",
  reception: "प्रीतिभोज एवं उत्सव में पधारें",
  engagement: "अंगूठी और वादों की इस रस्म पर",
  roka: "दो परिवारों के मिलन पर",
  tilak: "दोनों परिवारों के इस मिलन पर",
  baraat: "दूल्हे के स्वागत में साथ नाचें",
  cocktail: "हमारे साथ जश्न मनाएँ",
  birthday: "केक, हँसी और प्यार के साथ जश्न मनाएँ",
  firstBirthday: "हमारा नन्हा एक साल का हो गया!",
  babyShower: "होने वाली माँ को प्यार और आशीर्वाद दें",
  namingCeremony: "हमारे लाडले के नामकरण पर आशीर्वाद दें",
  annaprashan: "हमारे शिशु के पहले अन्न ग्रहण पर पधारें",
  mundan: "हमारे लाडले के मुंडन संस्कार में पधारें",
  housewarming: "हमारे नए घर को अपनी उपस्थिति से पावन करें",
  inauguration: "हमारे शुभारंभ पर सादर आमंत्रित",
  shopOpening: "दुकान के शुभारंभ पर पधारें",
  puja: "पूजा एवं आशीर्वाद हेतु सादर आमंत्रित",
  kirtan: "भक्ति और भजन की एक संध्या",
  satyanarayan: "कथा एवं प्रसाद हेतु पधारें",
  threadCeremony: "जनेऊ संस्कार पर आशीर्वाद दें",
  anniversary: "हमारे साथ के इन वर्षों का जश्न मनाएँ",
  retirement: "एक शानदार सफ़र का जश्न मनाएँ",
  farewell: "इस विदाई को यादगार बनाएँ",
  diwali: "दीपों के इस उत्सव में शामिल हों",
  holi: "आइए, रंगों से खेलें",
  navratri: "गरबा और डांडिया में साथ नाचें",
  eid: "ईद की खुशियों में शामिल हों",
  christmas: "क्रिसमस की खुशियाँ साथ मनाएँ",
  newYear: "नए साल का स्वागत साथ करें",
  getTogether: "अच्छे खाने पर मिलते हैं",
};

/** A default message for an event slide in a language. */
export function eventMessage(lang: LanguageCode, event: EventType): string {
  if (lang === "en") return EN_EVENT_MESSAGES[event] ?? LANGUAGES.en.phrases.joinUs;
  if (lang === "hi") return HI_EVENT_MESSAGES[event] ?? LANGUAGES.hi.phrases.joinUs;
  return LANGUAGES[lang].phrases.joinUs;
}

export const LANGUAGES: Record<LanguageCode, Language> = {
  en: {
    code: "en", name: "English", nativeName: "English", locale: "en-IN", speech: "en-IN", dir: "ltr",
    phrases: {
      weddingOf: "The wedding of", together: "Together with their families", requestPleasure: "request the pleasure of your company",
      saveTheDate: "Save the date", withBlessings: "With the blessings of", presenceBlessing: "Your presence is our blessing",
      rsvp: "Kindly confirm", onwards: "onwards", dressCode: "Dress code", invocation: "॥ Shubh Vivah ॥", invocationGeneral: "॥ Shree Ganeshaya Namah ॥",
      joinUs: "Join us to celebrate", lookForward: "We look forward to celebrating with you",
    },
    events: { haldi: "Haldi", mehendi: "Mehendi", sangeet: "Sangeet", wedding: "Wedding", reception: "Reception", baraat: "Baraat", cocktail: "Cocktail Night", engagement: "Engagement", roka: "Roka", tilak: "Tilak", birthday: "Birthday", firstBirthday: "First Birthday", babyShower: "Baby Shower", namingCeremony: "Naming Ceremony", annaprashan: "Annaprashan", mundan: "Mundan", housewarming: "Griha Pravesh", inauguration: "Inauguration", shopOpening: "Shop Opening", puja: "Puja", kirtan: "Kirtan", satyanarayan: "Satyanarayan Katha", threadCeremony: "Thread Ceremony", anniversary: "Anniversary", retirement: "Retirement", farewell: "Farewell", diwali: "Diwali Party", holi: "Holi Party", navratri: "Garba Night", eid: "Eid Milan", christmas: "Christmas Party", newYear: "New Year Party", getTogether: "Get-together", custom: "Celebration" },
    samples: { bride: "Ananya", groom: "Arjun", families: "Mrs. & Mr. Sharma\nMrs. & Mr. Mehta", venue: "The Lake Palace Gardens", address: "Lake Road, Udaipur, Rajasthan" },
  },
  hi: {
    code: "hi", name: "Hindi", nativeName: "हिन्दी", locale: "hi-IN", speech: "hi-IN", dir: "ltr",
    phrases: {
      weddingOf: "शुभ विवाह", together: "अपने परिवारों के साथ", requestPleasure: "आपकी उपस्थिति की कामना करते हैं",
      saveTheDate: "तिथि याद रखें", withBlessings: "आशीर्वाद", presenceBlessing: "आपकी उपस्थिति ही हमारा आशीर्वाद है",
      rsvp: "संपर्क", onwards: "से", dressCode: "ड्रेस कोड", invocation: "॥ श्री गणेशाय नमः ॥",
      joinUs: "हमारे साथ इस उत्सव में शामिल हों", lookForward: "आपके आगमन की प्रतीक्षा रहेगी",
    },
    events: { haldi: "हल्दी", mehendi: "मेहंदी", sangeet: "संगीत", wedding: "विवाह", reception: "स्वागत समारोह", baraat: "बारात", cocktail: "कॉकटेल पार्टी", engagement: "सगाई", roka: "रोका", tilak: "तिलक", birthday: "जन्मदिन", firstBirthday: "पहला जन्मदिन", babyShower: "गोद भराई", namingCeremony: "नामकरण संस्कार", annaprashan: "अन्नप्राशन", mundan: "मुंडन संस्कार", housewarming: "गृह प्रवेश", inauguration: "उद्घाटन समारोह", shopOpening: "दुकान का शुभारंभ", puja: "पूजा", kirtan: "कीर्तन", satyanarayan: "सत्यनारायण कथा", threadCeremony: "जनेऊ संस्कार", anniversary: "वैवाहिक वर्षगांठ", retirement: "सेवानिवृत्ति समारोह", farewell: "विदाई समारोह", diwali: "दीपावली मिलन", holi: "होली मिलन", navratri: "गरबा रात्रि", eid: "ईद मिलन", christmas: "क्रिसमस पार्टी", newYear: "नववर्ष पार्टी", getTogether: "मिलन समारोह", custom: "समारोह" },
    samples: { bride: "अनन्या", groom: "अर्जुन", families: "श्रीमती एवं श्री शर्मा\nश्रीमती एवं श्री मेहता", venue: "लेक पैलेस गार्डन्स", address: "लेक रोड, उदयपुर, राजस्थान" },
  },
  mr: {
    code: "mr", name: "Marathi", nativeName: "मराठी", locale: "mr-IN", speech: "mr-IN", dir: "ltr",
    phrases: {
      weddingOf: "शुभ विवाह", together: "आमच्या कुटुंबियांसह", requestPleasure: "आपल्या उपस्थितीची विनंती करतो",
      saveTheDate: "तारीख लक्षात ठेवा", withBlessings: "आशीर्वाद", presenceBlessing: "आपली उपस्थिती हाच आमचा आशीर्वाद",
      rsvp: "संपर्क", onwards: "पासून", dressCode: "ड्रेस कोड", invocation: "॥ श्री गणेशाय नमः ॥",
      joinUs: "या आनंदसोहळ्यात सहभागी व्हा", lookForward: "आपल्या आगमनाची वाट पाहत आहोत",
    },
    events: { haldi: "हळद", mehendi: "मेहंदी", sangeet: "संगीत", wedding: "विवाह", reception: "स्वागत समारंभ", baraat: "वरात", cocktail: "कॉकटेल पार्टी", engagement: "साखरपुडा", roka: "रोका", tilak: "टिळा", birthday: "वाढदिवस", firstBirthday: "पहिला वाढदिवस", babyShower: "डोहाळे जेवण", namingCeremony: "बारसे", annaprashan: "उष्टावण", mundan: "जावळ", housewarming: "गृहप्रवेश", inauguration: "उद्घाटन सोहळा", shopOpening: "दुकानाचे उद्घाटन", puja: "पूजा", kirtan: "कीर्तन", satyanarayan: "सत्यनारायण पूजा", threadCeremony: "मुंज", anniversary: "लग्नाचा वाढदिवस", retirement: "सेवानिवृत्ती समारंभ", farewell: "निरोप समारंभ", diwali: "दिवाळी मिलन", holi: "होळी उत्सव", navratri: "गरबा रात्र", eid: "ईद मिलन", christmas: "नाताळ पार्टी", newYear: "नववर्ष पार्टी", getTogether: "स्नेहमेळावा", custom: "समारंभ" },
    samples: { bride: "अनन्या", groom: "अर्जुन", families: "श्रीमती व श्री शर्मा\nश्रीमती व श्री मेहता", venue: "लेक पॅलेस गार्डन्स", address: "लेक रोड, उदयपूर, राजस्थान" },
  },
  gu: {
    code: "gu", name: "Gujarati", nativeName: "ગુજરાતી", locale: "gu-IN", speech: "gu-IN", dir: "ltr",
    phrases: {
      weddingOf: "શુભ લગ્ન", together: "પરિવારજનો સાથે", requestPleasure: "આપની ઉપસ્થિતિ પ્રાર્થનીય છે",
      saveTheDate: "તારીખ યાદ રાખો", withBlessings: "આશીર્વાદ", presenceBlessing: "આપની હાજરી એ જ અમારા આશીર્વાદ",
      rsvp: "સંપર્ક", onwards: "થી", dressCode: "ડ્રેસ કોડ", invocation: "॥ શ્રી ગણેશાય નમઃ ॥",
      joinUs: "આ ઉત્સવમાં અમારી સાથે જોડાઓ", lookForward: "આપના આગમનની રાહ જોઈશું",
    },
    events: { haldi: "પીઠી", mehendi: "મહેંદી", sangeet: "સંગીત સંધ્યા", wedding: "લગ્ન", reception: "રિસેપ્શન", baraat: "જાન", cocktail: "કોકટેલ પાર્ટી", engagement: "સગાઈ", roka: "રોકા", tilak: "તિલક", birthday: "જન્મદિવસ", firstBirthday: "પ્રથમ જન્મદિવસ", babyShower: "સીમંત", namingCeremony: "નામકરણ", annaprashan: "અન્નપ્રાશન", mundan: "મુંડન", housewarming: "ગૃહપ્રવેશ", inauguration: "ઉદ્ઘાટન સમારોહ", shopOpening: "દુકાનનું ઉદ્ઘાટન", puja: "પૂજા", kirtan: "કીર્તન", satyanarayan: "સત્યનારાયણ કથા", threadCeremony: "જનોઈ", anniversary: "લગ્નતિથિ", retirement: "નિવૃત્તિ સમારોહ", farewell: "વિદાય સમારોહ", diwali: "દિવાળી મિલન", holi: "હોળી ઉત્સવ", navratri: "ગરબા રાત", eid: "ઈદ મિલન", christmas: "ક્રિસમસ પાર્ટી", newYear: "નવા વર્ષની પાર્ટી", getTogether: "સ્નેહમિલન", custom: "પ્રસંગ" },
    samples: { bride: "અનન્યા", groom: "અર્જુન", families: "શ્રીમતી અને શ્રી શર્મા\nશ્રીમતી અને શ્રી મહેતા", venue: "લેક પેલેસ ગાર્ડન્સ", address: "લેક રોડ, ઉદયપુર, રાજસ્થાન" },
  },
  bn: {
    code: "bn", name: "Bengali", nativeName: "বাংলা", locale: "bn-IN", speech: "bn-IN", dir: "ltr",
    phrases: {
      weddingOf: "শুভ বিবাহ", together: "পরিবারের সকলের সাথে", requestPleasure: "আপনার উপস্থিতি প্রার্থনীয়",
      saveTheDate: "তারিখটি মনে রাখুন", withBlessings: "আশীর্বাদ", presenceBlessing: "আপনার উপস্থিতিই আমাদের আশীর্বাদ",
      rsvp: "যোগাযোগ", onwards: "থেকে", dressCode: "পোশাক", invocation: "॥ শ্রী শ্রী প্রজাপতয়ে নমঃ ॥", invocationGeneral: "॥ শ্রী শ্রী গণেশায় নমঃ ॥",
      joinUs: "এই উৎসবে আমাদের সাথে যোগ দিন", lookForward: "আপনার আগমনের অপেক্ষায়",
    },
    events: { haldi: "গায়ে হলুদ", mehendi: "মেহেন্দি", sangeet: "সঙ্গীত", wedding: "বিবাহ", reception: "বৌভাত", baraat: "বরযাত্রী", cocktail: "ককটেল পার্টি", engagement: "বাগদান", roka: "পাকা দেখা", tilak: "আশীর্বাদ", birthday: "জন্মদিন", firstBirthday: "প্রথম জন্মদিন", babyShower: "সাধ", namingCeremony: "নামকরণ", annaprashan: "অন্নপ্রাশন", mundan: "মুণ্ডন", housewarming: "গৃহপ্রবেশ", inauguration: "উদ্বোধন", shopOpening: "দোকানের উদ্বোধন", puja: "পূজা", kirtan: "কীর্তন", satyanarayan: "সত্যনারায়ণ পূজা", threadCeremony: "উপনয়ন", anniversary: "বিবাহবার্ষিকী", retirement: "অবসর গ্রহণ অনুষ্ঠান", farewell: "বিদায় সংবর্ধনা", diwali: "দীপাবলি উৎসব", holi: "দোল উৎসব", navratri: "গরবা রাত", eid: "ঈদ মিলন", christmas: "বড়দিনের পার্টি", newYear: "নববর্ষের পার্টি", getTogether: "মিলনমেলা", custom: "অনুষ্ঠান" },
    samples: { bride: "অনন্যা", groom: "অর্জুন", families: "শ্রীমতী ও শ্রী শর্মা\nশ্রীমতী ও শ্রী মেহতা", venue: "লেক প্যালেস গার্ডেনস", address: "লেক রোড, উদয়পুর, রাজস্থান" },
  },
  ta: {
    code: "ta", name: "Tamil", nativeName: "தமிழ்", locale: "ta-IN", speech: "ta-IN", dir: "ltr",
    phrases: {
      weddingOf: "திருமண விழா", together: "குடும்பத்தினருடன்", requestPleasure: "தங்கள் வருகையை அன்புடன் வேண்டுகிறோம்",
      saveTheDate: "தேதியை நினைவில் கொள்ளுங்கள்", withBlessings: "ஆசிகளுடன்", presenceBlessing: "தங்கள் வருகையே எங்கள் ஆசீர்வாதம்",
      rsvp: "தொடர்புக்கு", onwards: "முதல்", dressCode: "உடை", invocation: "ஸ்ரீ கணேசாய நம:",
      joinUs: "இந்த விழாவில் எங்களுடன் கலந்துகொள்ளுங்கள்", lookForward: "தங்கள் வருகையை எதிர்நோக்குகிறோம்",
    },
    events: { haldi: "மஞ்சள் நீராட்டு", mehendi: "மெஹந்தி", sangeet: "சங்கீத்", wedding: "திருமணம்", reception: "வரவேற்பு", baraat: "மாப்பிள்ளை அழைப்பு", cocktail: "காக்டெயில் பார்ட்டி", engagement: "நிச்சயதார்த்தம்", roka: "பரிசம்", tilak: "திலகம்", birthday: "பிறந்தநாள்", firstBirthday: "முதல் பிறந்தநாள்", babyShower: "வளைகாப்பு", namingCeremony: "பெயர் சூட்டு விழா", annaprashan: "அன்னப்பிராசனம்", mundan: "முடி இறக்குதல்", housewarming: "புதுமனை புகுவிழா", inauguration: "திறப்பு விழா", shopOpening: "கடை திறப்பு விழா", puja: "பூஜை", kirtan: "பஜனை", satyanarayan: "சத்யநாராயண பூஜை", threadCeremony: "உபநயனம்", anniversary: "திருமண நாள்", retirement: "பணி நிறைவு விழா", farewell: "பிரியாவிடை", diwali: "தீபாவளி கொண்டாட்டம்", holi: "ஹோலி கொண்டாட்டம்", navratri: "கர்பா இரவு", eid: "ஈத் மிலன்", christmas: "கிறிஸ்துமஸ் விருந்து", newYear: "புத்தாண்டு விருந்து", getTogether: "ஒன்றுகூடல்", custom: "விழா" },
    samples: { bride: "அனன்யா", groom: "அர்ஜுன்", families: "திருமதி & திரு சர்மா\nதிருமதி & திரு மேத்தா", venue: "லேக் பேலஸ் கார்டன்ஸ்", address: "லேக் ரோடு, உதய்பூர், ராஜஸ்தான்" },
  },
  te: {
    code: "te", name: "Telugu", nativeName: "తెలుగు", locale: "te-IN", speech: "te-IN", dir: "ltr",
    phrases: {
      weddingOf: "శుభ వివాహం", together: "కుటుంబ సభ్యులతో కలిసి", requestPleasure: "మీ రాకను సాదరంగా ఆహ్వానిస్తున్నాము",
      saveTheDate: "తేదీని గుర్తుంచుకోండి", withBlessings: "ఆశీస్సులతో", presenceBlessing: "మీ రాకే మాకు ఆశీర్వాదం",
      rsvp: "సంప్రదించండి", onwards: "నుండి", dressCode: "దుస్తులు", invocation: "శ్రీ గణేశాయ నమః",
      joinUs: "ఈ వేడుకలో మాతో పాలుపంచుకోండి", lookForward: "మీ రాక కోసం ఎదురుచూస్తున్నాము",
    },
    events: { haldi: "పసుపు వేడుక", mehendi: "మెహందీ", sangeet: "సంగీత్", wedding: "వివాహం", reception: "రిసెప్షన్", baraat: "బారాత్", cocktail: "కాక్‌టెయిల్ పార్టీ", engagement: "నిశ్చితార్థం", roka: "రోకా", tilak: "తిలకం", birthday: "పుట్టినరోజు", firstBirthday: "మొదటి పుట్టినరోజు", babyShower: "సీమంతం", namingCeremony: "నామకరణం", annaprashan: "అన్నప్రాశన", mundan: "పుట్టు వెంట్రుకలు", housewarming: "గృహప్రవేశం", inauguration: "ప్రారంభోత్సవం", shopOpening: "దుకాణ ప్రారంభోత్సవం", puja: "పూజ", kirtan: "భజన", satyanarayan: "సత్యనారాయణ వ్రతం", threadCeremony: "ఉపనయనం", anniversary: "వివాహ వార్షికోత్సవం", retirement: "పదవీ విరమణ వేడుక", farewell: "వీడ్కోలు", diwali: "దీపావళి వేడుక", holi: "హోలీ వేడుక", navratri: "గర్బా రాత్రి", eid: "ఈద్ మిలన్", christmas: "క్రిస్మస్ పార్టీ", newYear: "నూతన సంవత్సర పార్టీ", getTogether: "ఆత్మీయ సమావేశం", custom: "వేడుక" },
    samples: { bride: "అనన్య", groom: "అర్జున్", families: "శ్రీమతి & శ్రీ శర్మ\nశ్రీమతి & శ్రీ మెహతా", venue: "లేక్ ప్యాలెస్ గార్డెన్స్", address: "లేక్ రోడ్, ఉదయ్‌పూర్, రాజస్థాన్" },
  },
  kn: {
    code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ", locale: "kn-IN", speech: "kn-IN", dir: "ltr",
    phrases: {
      weddingOf: "ಶುಭ ವಿವಾಹ", together: "ಕುಟುಂಬದವರೊಂದಿಗೆ", requestPleasure: "ತಮ್ಮ ಆಗಮನವನ್ನು ಆದರದಿಂದ ಬಯಸುತ್ತೇವೆ",
      saveTheDate: "ದಿನಾಂಕವನ್ನು ನೆನಪಿಡಿ", withBlessings: "ಆಶೀರ್ವಾದದೊಂದಿಗೆ", presenceBlessing: "ನಿಮ್ಮ ಆಗಮನವೇ ನಮಗೆ ಆಶೀರ್ವಾದ",
      rsvp: "ಸಂಪರ್ಕಿಸಿ", onwards: "ರಿಂದ", dressCode: "ಉಡುಪು", invocation: "ಶ್ರೀ ಗಣೇಶಾಯ ನಮಃ",
      joinUs: "ಈ ಸಂಭ್ರಮದಲ್ಲಿ ನಮ್ಮೊಂದಿಗೆ ಭಾಗವಹಿಸಿ", lookForward: "ನಿಮ್ಮ ಆಗಮನಕ್ಕಾಗಿ ಕಾಯುತ್ತಿದ್ದೇವೆ",
    },
    events: { haldi: "ಅರಿಶಿನ ಶಾಸ್ತ್ರ", mehendi: "ಮೆಹಂದಿ", sangeet: "ಸಂಗೀತ", wedding: "ವಿವಾಹ", reception: "ಆರತಕ್ಷತೆ", baraat: "ಬಾರಾತ್", cocktail: "ಕಾಕ್‌ಟೇಲ್ ಪಾರ್ಟಿ", engagement: "ನಿಶ್ಚಿತಾರ್ಥ", roka: "ರೋಕಾ", tilak: "ತಿಲಕ", birthday: "ಹುಟ್ಟುಹಬ್ಬ", firstBirthday: "ಮೊದಲ ಹುಟ್ಟುಹಬ್ಬ", babyShower: "ಸೀಮಂತ", namingCeremony: "ನಾಮಕರಣ", annaprashan: "ಅನ್ನಪ್ರಾಶನ", mundan: "ಚೌಲ", housewarming: "ಗೃಹಪ್ರವೇಶ", inauguration: "ಉದ್ಘಾಟನಾ ಸಮಾರಂಭ", shopOpening: "ಅಂಗಡಿ ಉದ್ಘಾಟನೆ", puja: "ಪೂಜೆ", kirtan: "ಭಜನೆ", satyanarayan: "ಸತ್ಯನಾರಾಯಣ ಪೂಜೆ", threadCeremony: "ಉಪನಯನ", anniversary: "ವಿವಾಹ ವಾರ್ಷಿಕೋತ್ಸವ", retirement: "ನಿವೃತ್ತಿ ಸಮಾರಂಭ", farewell: "ಬೀಳ್ಕೊಡುಗೆ", diwali: "ದೀಪಾವಳಿ ಆಚರಣೆ", holi: "ಹೋಳಿ ಆಚರಣೆ", navratri: "ಗರ್ಬಾ ರಾತ್ರಿ", eid: "ಈದ್ ಮಿಲನ್", christmas: "ಕ್ರಿಸ್ಮಸ್ ಪಾರ್ಟಿ", newYear: "ಹೊಸ ವರ್ಷದ ಪಾರ್ಟಿ", getTogether: "ಸ್ನೇಹಮಿಲನ", custom: "ಸಮಾರಂಭ" },
    samples: { bride: "ಅನನ್ಯಾ", groom: "ಅರ್ಜುನ್", families: "ಶ್ರೀಮತಿ ಮತ್ತು ಶ್ರೀ ಶರ್ಮಾ\nಶ್ರೀಮತಿ ಮತ್ತು ಶ್ರೀ ಮೆಹ್ತಾ", venue: "ಲೇಕ್ ಪ್ಯಾಲೇಸ್ ಗಾರ್ಡನ್ಸ್", address: "ಲೇಕ್ ರೋಡ್, ಉದಯಪುರ, ರಾಜಸ್ಥಾನ" },
  },
  ml: {
    code: "ml", name: "Malayalam", nativeName: "മലയാളം", locale: "ml-IN", speech: "ml-IN", dir: "ltr",
    phrases: {
      weddingOf: "ശുഭ വിവാഹം", together: "കുടുംബാംഗങ്ങളോടൊപ്പം", requestPleasure: "താങ്കളുടെ സാന്നിധ്യം സ്നേഹപൂർവ്വം ക്ഷണിക്കുന്നു",
      saveTheDate: "തീയതി ഓർത്തുവയ്ക്കുക", withBlessings: "അനുഗ്രഹത്തോടെ", presenceBlessing: "നിങ്ങളുടെ സാന്നിധ്യമാണ് ഞങ്ങളുടെ അനുഗ്രഹം",
      rsvp: "ബന്ധപ്പെടുക", onwards: "മുതൽ", dressCode: "വസ്ത്രധാരണം", invocation: "ശ്രീ ഗണേശായ നമഃ",
      joinUs: "ഈ ആഘോഷത്തിൽ ഞങ്ങളോടൊപ്പം ചേരൂ", lookForward: "നിങ്ങളുടെ വരവിനായി കാത്തിരിക്കുന്നു",
    },
    events: { haldi: "ഹൽദി", mehendi: "മെഹന്ദി", sangeet: "സംഗീത്", wedding: "വിവാഹം", reception: "സ്വീകരണം", baraat: "ബാരാത്ത്", cocktail: "കോക്ടെയിൽ പാർട്ടി", engagement: "വിവാഹനിശ്ചയം", roka: "റോക്ക", tilak: "തിലകം", birthday: "ജന്മദിനം", firstBirthday: "ഒന്നാം പിറന്നാൾ", babyShower: "സീമന്തം", namingCeremony: "നൂലുകെട്ട്", annaprashan: "ചോറൂണ്", mundan: "മുടിയെടുക്കൽ", housewarming: "ഗൃഹപ്രവേശം", inauguration: "ഉദ്ഘാടനം", shopOpening: "കട ഉദ്ഘാടനം", puja: "പൂജ", kirtan: "ഭജന", satyanarayan: "സത്യനാരായണ പൂജ", threadCeremony: "ഉപനയനം", anniversary: "വിവാഹ വാർഷികം", retirement: "വിരമിക്കൽ ചടങ്ങ്", farewell: "യാത്രയയപ്പ്", diwali: "ദീപാവലി ആഘോഷം", holi: "ഹോളി ആഘോഷം", navratri: "ഗർബ രാത്രി", eid: "ഈദ് മിലൻ", christmas: "ക്രിസ്മസ് പാർട്ടി", newYear: "പുതുവത്സര പാർട്ടി", getTogether: "സംഗമം", custom: "ചടങ്ങ്" },
    samples: { bride: "അനന്യ", groom: "അർജുൻ", families: "ശ്രീമതി & ശ്രീ ശർമ്മ\nശ്രീമതി & ശ്രീ മേത്ത", venue: "ലേക്ക് പാലസ് ഗാർഡൻസ്", address: "ലേക്ക് റോഡ്, ഉദയ്പൂർ, രാജസ്ഥാൻ" },
  },
  pa: {
    code: "pa", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ", locale: "pa-IN", speech: "pa-IN", dir: "ltr",
    phrases: {
      weddingOf: "ਸ਼ੁਭ ਵਿਆਹ", together: "ਪਰਿਵਾਰਾਂ ਸਮੇਤ", requestPleasure: "ਆਪ ਜੀ ਦੀ ਹਾਜ਼ਰੀ ਦੀ ਬੇਨਤੀ ਕਰਦੇ ਹਾਂ",
      saveTheDate: "ਤਾਰੀਖ਼ ਯਾਦ ਰੱਖੋ", withBlessings: "ਅਸ਼ੀਰਵਾਦ ਸਹਿਤ", presenceBlessing: "ਆਪ ਜੀ ਦੀ ਹਾਜ਼ਰੀ ਹੀ ਸਾਡਾ ਅਸ਼ੀਰਵਾਦ ਹੈ",
      rsvp: "ਸੰਪਰਕ", onwards: "ਤੋਂ", dressCode: "ਪਹਿਰਾਵਾ", invocation: "॥ ਸ਼ੁਭ ਵਿਆਹ ॥", invocationGeneral: "ੴ ਸਤਿਗੁਰ ਪ੍ਰਸਾਦਿ",
      joinUs: "ਇਸ ਖ਼ੁਸ਼ੀ ਦੇ ਮੌਕੇ ਸਾਡੇ ਨਾਲ ਸ਼ਾਮਲ ਹੋਵੋ", lookForward: "ਆਪ ਜੀ ਦੀ ਉਡੀਕ ਰਹੇਗੀ",
    },
    events: { haldi: "ਵਟਣਾ", mehendi: "ਮਹਿੰਦੀ", sangeet: "ਸੰਗੀਤ", wedding: "ਵਿਆਹ", reception: "ਰਿਸੈਪਸ਼ਨ", baraat: "ਬਰਾਤ", cocktail: "ਕਾਕਟੇਲ ਪਾਰਟੀ", engagement: "ਮੰਗਣੀ", roka: "ਰੋਕਾ", tilak: "ਸ਼ਗਨ", birthday: "ਜਨਮਦਿਨ", firstBirthday: "ਪਹਿਲਾ ਜਨਮਦਿਨ", babyShower: "ਗੋਦ ਭਰਾਈ", namingCeremony: "ਨਾਮਕਰਨ", annaprashan: "ਅੰਨਪ੍ਰਾਸ਼ਨ", mundan: "ਮੁੰਡਨ", housewarming: "ਗ੍ਰਹਿ ਪ੍ਰਵੇਸ਼", inauguration: "ਉਦਘਾਟਨ ਸਮਾਰੋਹ", shopOpening: "ਦੁਕਾਨ ਦਾ ਉਦਘਾਟਨ", puja: "ਪੂਜਾ", kirtan: "ਕੀਰਤਨ", satyanarayan: "ਸਤਿਆਨਾਰਾਇਣ ਕਥਾ", threadCeremony: "ਜਨੇਊ ਸੰਸਕਾਰ", anniversary: "ਵਿਆਹ ਦੀ ਵਰ੍ਹੇਗੰਢ", retirement: "ਸੇਵਾਮੁਕਤੀ ਸਮਾਰੋਹ", farewell: "ਵਿਦਾਇਗੀ ਸਮਾਰੋਹ", diwali: "ਦੀਵਾਲੀ ਮਿਲਣੀ", holi: "ਹੋਲੀ ਮਿਲਣੀ", navratri: "ਗਰਬਾ ਰਾਤ", eid: "ਈਦ ਮਿਲਣੀ", christmas: "ਕ੍ਰਿਸਮਸ ਪਾਰਟੀ", newYear: "ਨਵੇਂ ਸਾਲ ਦੀ ਪਾਰਟੀ", getTogether: "ਮਿਲਣੀ", custom: "ਸਮਾਗਮ" },
    samples: { bride: "ਅਨੰਨਿਆ", groom: "ਅਰਜੁਨ", families: "ਸ਼੍ਰੀਮਤੀ ਅਤੇ ਸ਼੍ਰੀ ਸ਼ਰਮਾ\nਸ਼੍ਰੀਮਤੀ ਅਤੇ ਸ਼੍ਰੀ ਮਹਿਤਾ", venue: "ਲੇਕ ਪੈਲੇਸ ਗਾਰਡਨਜ਼", address: "ਲੇਕ ਰੋਡ, ਉਦੈਪੁਰ, ਰਾਜਸਥਾਨ" },
  },
  or: {
    code: "or", name: "Odia", nativeName: "ଓଡ଼ିଆ", locale: "or-IN", speech: "or-IN", dir: "ltr",
    phrases: {
      weddingOf: "ଶୁଭ ବିବାହ", together: "ପରିବାର ସହିତ", requestPleasure: "ଆପଣଙ୍କ ଉପସ୍ଥିତି କାମନା କରୁଛୁ",
      saveTheDate: "ତାରିଖ ମନେ ରଖନ୍ତୁ", withBlessings: "ଆଶୀର୍ବାଦରେ", presenceBlessing: "ଆପଣଙ୍କ ଉପସ୍ଥିତି ହିଁ ଆମର ଆଶୀର୍ବାଦ",
      rsvp: "ଯୋଗାଯୋଗ", onwards: "ଠାରୁ", dressCode: "ପୋଷାକ", invocation: "ଶ୍ରୀ ଗଣେଶାୟ ନମଃ",
      joinUs: "ଏହି ଉତ୍ସବରେ ଆମ ସହ ଯୋଗ ଦିଅନ୍ତୁ", lookForward: "ଆପଣଙ୍କ ଆଗମନକୁ ଅପେକ୍ଷା",
    },
    events: { haldi: "ହଳଦୀ", mehendi: "ମେହେନ୍ଦି", sangeet: "ସଙ୍ଗୀତ", wedding: "ବିବାହ", reception: "ରିସେପସନ୍", baraat: "ବରଯାତ୍ରୀ", cocktail: "କକଟେଲ ପାର୍ଟି", engagement: "ନିର୍ବନ୍ଧ", roka: "ରୋକା", tilak: "ତିଳକ", birthday: "ଜନ୍ମଦିନ", firstBirthday: "ପ୍ରଥମ ଜନ୍ମଦିନ", babyShower: "ସାଧଭକ୍ଷଣ", namingCeremony: "ନାମକରଣ", annaprashan: "ଅନ୍ନପ୍ରାଶନ", mundan: "ମୁଣ୍ଡନ", housewarming: "ଗୃହପ୍ରବେଶ", inauguration: "ଉଦଘାଟନୀ ଉତ୍ସବ", shopOpening: "ଦୋକାନ ଉଦଘାଟନ", puja: "ପୂଜା", kirtan: "କୀର୍ତ୍ତନ", satyanarayan: "ସତ୍ୟନାରାୟଣ ପୂଜା", threadCeremony: "ବ୍ରତଘର", anniversary: "ବିବାହ ବାର୍ଷିକୀ", retirement: "ଅବସର ଉତ୍ସବ", farewell: "ବିଦାୟ ସମାରୋହ", diwali: "ଦୀପାବଳି ଉତ୍ସବ", holi: "ହୋଲି ଉତ୍ସବ", navratri: "ଗରବା ରାତି", eid: "ଇଦ୍ ମିଲନ", christmas: "ଖ୍ରୀଷ୍ଟମାସ ପାର୍ଟି", newYear: "ନୂଆବର୍ଷ ପାର୍ଟି", getTogether: "ମିଳନ ଉତ୍ସବ", custom: "ଉତ୍ସବ" },
    samples: { bride: "ଅନନ୍ୟା", groom: "ଅର୍ଜୁନ", families: "ଶ୍ରୀମତୀ ଓ ଶ୍ରୀ ଶର୍ମା\nଶ୍ରୀମତୀ ଓ ଶ୍ରୀ ମେହେଟା", venue: "ଲେକ୍ ପ୍ୟାଲେସ୍ ଗାର୍ଡେନ୍ସ", address: "ଲେକ୍ ରୋଡ୍, ଉଦୟପୁର, ରାଜସ୍ଥାନ" },
  },
  ur: {
    code: "ur", name: "Urdu", nativeName: "اردو", locale: "ur-IN", speech: "ur-IN", dir: "rtl",
    phrases: {
      weddingOf: "تقریبِ شادی", together: "اپنے اہلِ خانہ کے ساتھ", requestPleasure: "آپ کی شرکت کے متمنی ہیں",
      saveTheDate: "تاریخ یاد رکھیں", withBlessings: "دعاؤں کے ساتھ", presenceBlessing: "آپ کی آمد ہمارے لیے باعثِ مسرت ہے",
      rsvp: "رابطہ", onwards: "سے", dressCode: "لباس", invocation: "بسم اللہ الرحمٰن الرحیم",
      joinUs: "اس خوشی کے موقع پر ہمارے ساتھ شامل ہوں", lookForward: "آپ کی آمد کے منتظر",
    },
    events: { haldi: "مایوں", mehendi: "مہندی", sangeet: "سنگیت", wedding: "نکاح", reception: "ولیمہ", baraat: "بارات", cocktail: "عشائیہ", engagement: "منگنی", roka: "روکا", tilak: "رسم", birthday: "سالگرہ", firstBirthday: "پہلی سالگرہ", babyShower: "گود بھرائی", namingCeremony: "عقیقہ", annaprashan: "پہلا نوالہ", mundan: "منڈن", housewarming: "نئے گھر کی تقریب", inauguration: "افتتاحی تقریب", shopOpening: "دکان کا افتتاح", puja: "پوجا", kirtan: "کیرتن", satyanarayan: "ستیہ نارائن کتھا", threadCeremony: "جنیو", anniversary: "شادی کی سالگرہ", retirement: "ریٹائرمنٹ تقریب", farewell: "الوداعی تقریب", diwali: "دیوالی ملن", holi: "ہولی ملن", navratri: "گربا نائٹ", eid: "عید ملن", christmas: "کرسمس پارٹی", newYear: "نئے سال کی پارٹی", getTogether: "دعوت", custom: "تقریب" },
    samples: { bride: "زینب", groom: "عمران", families: "مسز اور مسٹر خان\nمسز اور مسٹر صدیقی", venue: "لیک پیلس گارڈنز", address: "لیک روڈ، ادے پور، راجستھان" },
  },
};

export const EVENT_LABELS_EN = LANGUAGES.en.events;
