import type { LpgDelivery } from "../types";
import { wrapCardText } from "./cardText";
import { NEWS_SHARE_HEIGHT, NEWS_SHARE_WIDTH } from "./newsShareLayout";
import { CARD_BRAND, loadCardMark, paintCardBrand } from "./portraitCardBrand";

type Lang = "en" | "ml" | "ta";
const labels = {
  en: { title: "LPG DELIVERY", places: "DELIVERY STOPS", agency: "AGENCY", phone: "PHONE", empty: "No stops listed" },
  ml: { title: "എൽപിജി വിതരണം", places: "വിതരണ സ്ഥലങ്ങൾ", agency: "ഏജൻസി", phone: "ഫോൺ", empty: "സ്ഥലങ്ങൾ നൽകിയിട്ടില്ല" },
  ta: { title: "எரிவாயு விநியோகம்", places: "விநியோகப் பகுதிகள்", agency: "முகமை", phone: "தொலைபேசி", empty: "பகுதிகள் குறிப்பிடப்படவில்லை" },
};
const families: Record<Lang, string> = { en: "Anek Latin", ml: "Anek Malayalam", ta: "Anek Tamil" };

export function lpgRouteCardContent(data: LpgDelivery, lang: Lang) {
  const areas = lang === "ta" ? data.areasTa || data.areasEn : lang === "ml" ? data.areasMl || data.areasEn : data.areasEn;
  const seen = new Set<string>();
  const stops = (areas || "").split(/[,;\n]+/u).map(place => place.trim().replace(/^[•●▪]\s*/u, "")).filter(place => {
    const key = place.normalize("NFC").replace(/\s+/gu, " ").toLocaleLowerCase(lang);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return {
    stops,
    agency: lang === "ta" ? data.agencyNameTa || data.agencyNameEn : lang === "ml" ? data.agencyNameMl || data.agencyNameEn : data.agencyNameEn,
    status: lang === "ta" ? data.statusTa || data.statusEn : lang === "ml" ? data.statusMl || data.statusEn : data.statusEn,
    notes: (lang === "ta" ? data.notesTa || data.notesEn : lang === "ml" ? data.notesMl : data.notesEn)?.trim(),
    phone: data.contact?.trim() || "",
    date: data.date,
  };
}

export function fitLpgStops(stops: string[], width: number, height: number, measure: (line: string, size: number) => number) {
  const cols = stops.length > 7 ? 2 : 1;
  const gap = 18;
  const rowCount = Math.max(1, Math.ceil(stops.length / cols));
  const colWidth = (width - (cols - 1) * gap) / cols;
  const rowHeight = Math.min(144, (height - (rowCount - 1) * gap) / rowCount);
  const wraps = (size: number) => stops.map(stop => wrapCardText(stop, colWidth - 98, line => measure(line, size)));
  // One font size for the whole list. A longer place name wraps within its row.
  let size = cols === 1 ? 72 : 50;
  let lines = wraps(size);
  while (size > 4 && lines.some(parts => parts.length * size * 1.19 > rowHeight - 18)) {
    size = Math.max(4, size - 2);
    lines = wraps(size);
  }
  return { cols, rowCount, colWidth, rowHeight, gap, size, lines };
}

export async function renderLpgRouteCard(data: LpgDelivery, lang: Lang): Promise<Blob | null> {
  const route = lpgRouteCardContent(data, lang);
  const text = labels[lang];
  const canvas = document.createElement("canvas");
  canvas.width = NEWS_SHARE_WIDTH;
  canvas.height = NEWS_SHARE_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const bodyFont = (size: number, weight = 800) => `${weight} ${size}px "${families[lang]}", sans-serif`;
  const sample = [text.title, text.places, route.agency, ...route.stops, route.status, route.notes].filter(Boolean).join(" ");
  const markTask = loadCardMark();
  await Promise.allSettled([
    document.fonts.load(bodyFont(72), sample),
    document.fonts.load(bodyFont(32, 600), sample),
    document.fonts.load('700 30px "Anek Latin"', route.phone + " " + route.date),
    document.fonts.load(`italic 800 38px ${CARD_BRAND.font}`, CARD_BRAND.name),
  ]);
  const mark = await markTask;

  const w = canvas.width, h = canvas.height, left = 64, right = w - left, inner = right - left;
  const round = (x: number, y: number, width: number, height: number, radius: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fill();
  };
  const label = (value: string, x: number, y: number, font: string, fill: string, maxWidth?: number) => {
    if (!value) return;
    ctx.font = font;
    ctx.fillStyle = fill;
    if (maxWidth) ctx.fillText(value, x, y, maxWidth);
    else ctx.fillText(value, x, y);
  };
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = CARD_BRAND.accent;
  ctx.fillRect(0, 0, w, 9);
  // A compact cylinder marker identifies the service without competing with the places.
  round(left, 58, 86, 86, 22, CARD_BRAND.paper);
  ctx.strokeStyle = CARD_BRAND.green;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(left + 34, 72, 18, 15, 4); ctx.stroke();
  round(left + 24, 82, 38, 45, 11, CARD_BRAND.accent);
  ctx.beginPath(); ctx.roundRect(left + 24, 82, 38, 45, 11); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(left + 25, 108); ctx.lineTo(left + 61, 108); ctx.stroke();
  label(text.title, left + 110, 102, bodyFont(40), CARD_BRAND.ink, 540);
  ctx.textAlign = "right";
  label(route.date, right, 163, '700 29px "Anek Latin", sans-serif', "#4d574d", inner * 0.51);
  ctx.textAlign = "left";
  label(route.status, left, 163, bodyFont(29, 600), CARD_BRAND.green, inner * 0.44);
  ctx.fillStyle = CARD_BRAND.rule;
  ctx.fillRect(left, 199, inner, 2);
  label(text.places, left, 244, bodyFont(32), CARD_BRAND.green);

  const listTop = 283;
  const listBottom = route.notes ? 972 : 1030;
  const stopList = route.stops.length ? route.stops : [text.empty];
  const grid = fitLpgStops(stopList, inner, listBottom - listTop, (value, size) => {
    ctx.font = bodyFont(size);
    return ctx.measureText(value).width;
  });
  grid.lines.forEach((lines, index) => {
    const x = left + (index % grid.cols) * (grid.colWidth + grid.gap);
    const y = listTop + Math.floor(index / grid.cols) * (grid.rowHeight + grid.gap);
    round(x, y, grid.colWidth, grid.rowHeight, 18, CARD_BRAND.paper);
    ctx.fillStyle = CARD_BRAND.green;
    ctx.beginPath(); ctx.arc(x + 34, y + grid.rowHeight / 2, 7, 0, Math.PI * 2); ctx.fill();
    const step = grid.size * 1.19;
    const first = y + grid.rowHeight / 2 - (lines.length - 1) * step / 2;
    lines.forEach((line, i) => label(line, x + 63, first + i * step, bodyFont(grid.size), CARD_BRAND.ink, grid.colWidth - 98));
  });

  if (route.notes) {
    ctx.font = bodyFont(25, 600);
    const measure = (value: string) => ctx.measureText(value).width;
    const note = wrapCardText(route.notes, inner - measure("…"), measure);
    note.slice(0, 2).forEach((line, i) => label(line + (i === 1 && note.length > 2 ? "…" : ""), left, 997 + 32 * i, bodyFont(25, 600), "#4d574d"));
  }

  const infoY = 1063;
  round(left, infoY, inner, 151, 19, "#f4f5f2");
  const infoX = left + 28;
  label(text.agency, infoX, infoY + 39, bodyFont(25), CARD_BRAND.green);
  label(route.agency, infoX, infoY + 94, bodyFont(37), CARD_BRAND.ink, route.phone ? inner * 0.53 : inner - 56);
  if (route.phone) {
    const contactX = left + inner * 0.65;
    ctx.fillStyle = CARD_BRAND.rule;
    ctx.fillRect(contactX - 19, infoY + 25, 2, 101);
    label(text.phone, contactX, infoY + 39, bodyFont(25), CARD_BRAND.green);
    label(route.phone, contactX, infoY + 94, '800 35px "Anek Latin", sans-serif', CARD_BRAND.ink, right - contactX - 24);
  }
  ctx.fillStyle = CARD_BRAND.rule;
  ctx.fillRect(left, 1241, inner, 2);
  paintCardBrand(ctx, mark, left, 1293, 48);
  return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
}
