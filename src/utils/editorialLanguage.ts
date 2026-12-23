// Familiar media and interface terms shared by the UI and editorial translator.
// This glossary applies only to UI terms, never indiscriminate text replacement
// in reporting (e.g. share capital and emergency warnings have other meanings).
export const familiarMediaTerms = {
  "breaking news": { en: "Breaking news", ml: "ബ്രേക്കിംഗ് ന്യൂസ്", ta: "பிரேக்கிங் நியூஸ்" },
  "share": { en: "Share", ml: "ഷെയർ", ta: "ஷேர்" },
  "share card": { en: "Share card", ml: "ഷെയർ കാർഡ്", ta: "ஷேர் கார்டு" },
  "share news card": { en: "Share news card", ml: "ന്യൂസ് കാർഡ് ഷെയർ ചെയ്യുക", ta: "நியூஸ் கார்டை ஷேர் செய்" },
  "download": { en: "Download", ml: "ഡൗൺലോഡ്", ta: "டவுன்லோட்" },
  "copy link": { en: "Copy link", ml: "ലിങ്ക് കോപ്പി ചെയ്യുക", ta: "லிங்கை காப்பி செய்" },
  "views": { en: "Views", ml: "വ്യൂസ്", ta: "வியூஸ்" },
  "bookmark": { en: "Bookmark", ml: "ബുക്ക്‌മാർക്ക്", ta: "புக்மார்க்" },
  "update": { en: "Update", ml: "അപ്ഡേറ്റ്", ta: "அப்டேட்" },
  "online": { en: "Online", ml: "ഓൺലൈൻ", ta: "ஆன்லைன்" },
  "offline": { en: "Offline", ml: "ഓഫ്‌ലൈൻ", ta: "ஆஃப்லைன்" }
} as const;

export type EditorialLanguage = "en" | "ml" | "ta";

export function exactMediaTerm(text: string, lang: EditorialLanguage): string | undefined {
  const key = text.trim().toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(familiarMediaTerms, key)) return undefined;
  return familiarMediaTerms[key as keyof typeof familiarMediaTerms][lang];
}

export const editorialLanguageGuidance =
  "For Malayalam and Tamil use simple, natural wording familiar to local readers. " +
  "Keep familiar English media, interface and technical terms in English or readable local-script transliteration when a literal translation sounds uncommon. " +
  Object.entries(familiarMediaTerms).map(([key, labels]) => `${key}: Malayalam ${labels.ml}; Tamil ${labels.ta}`).join("; ") +
  ". Apply these examples only in the intended media/interface context. Preserve natural local words and exact factual, medical, legal and other meanings; do not replace ordinary uses like a financial share or a genuine emergency warning.";
