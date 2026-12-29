export type StopChoice = { id: string; en: string; ml: string; ta?: string };
export type StopLanguage = "en" | "ml" | "ta";

export function stopLabel(stop: StopChoice, lang: StopLanguage): string {
  return (lang === "ml" ? stop.ml : lang === "ta" ? stop.ta : stop.en)?.trim() || stop.en || stop.id;
}

// Malayalam legacy chillu spellings and invisible joining characters are also accepted.
export function normalizeStopSearch(value: string): string {
  return value.normalize("NFKC").toLocaleLowerCase()
    .replace(/ണ്‍/g, "ൺ").replace(/ന്‍/g, "ൻ").replace(/ര്‍/g, "ർ")
    .replace(/ല്‍/g, "ൽ").replace(/ള്‍/g, "ൾ").replace(/ക്‍/g, "ൿ")
    .replace(/[^\p{L}\p{M}\p{N}]/gu, "");
}

const aliases: Record<string, string[]> = {
  ANAIKKATTY: ["Anaikkatti", "Anaikatti", "Anakatti", "Anakkatty", "Anakkatti", "Anaikkaty", "ആനക്കട്ടി", "ആനക്കാട്ടി", "ஆனைகட்டி", "ஆனைக்கட்டி"],
  ANAIKKATTI_TN: ["Anaikatty TN", "Anaikatti Tamil Nadu", "Anakatti TN", "Anakkatti TN", "Anaikkatty TN", "ആനക്കട്ടി തമിഴ്നാട്", "ആനക്കാട്ടി TN", "ஆனைக்கட்டி தமிழ்நாடு", "ஆனைகட்டி TN", "ஆனைகட்டி தமிழ்நாடு"],
  MANNARKKAD: ["Mannarkad", "Mannarghat"],
  COIMBATORE: ["Kovai", "കോവൈ", "கோவை"],
  KOZHIKODE: ["Calicut"],
  THRISSUR: ["Trichur"],
  PUDUR: ["Puthur"],
  SHOLAYUR: ["Sholayoor"],
  THAVALAM: ["Tavalam"],
  GOOLIKKADAVU: ["Goolikadavu", "Gulikkadavu"],
};

export function filterStopChoices(stops: StopChoice[], query: string): StopChoice[] {
  const key = normalizeStopSearch(query);
  if (!key) return stops;
  const ranked = stops.flatMap((stop, index) => {
    const names = [stop.en, stop.ml, stop.ta, stop.id, ...(aliases[stop.id] || [])]
      .filter((s): s is string => Boolean(s)).map(normalizeStopSearch);
    const rank = names.some(name => name === key) ? 0 :
      names.some(name => name.startsWith(key)) ? 1 :
      names.some(name => name.includes(key)) ? 2 : -1;
    return rank < 0 ? [] : [{ stop, index, rank }];
  });
  return ranked.sort((a, b) => a.rank - b.rank || a.index - b.index).map(item => item.stop);
}
