import { NEWS_SHARE_WIDTH, NEWS_SHARE_HEIGHT, fitNewsShareHeadline } from "./newsShareLayout";
import { wrapCardText } from "./cardText";
import { CARD_BRAND, loadCardMark, paintCardBrand } from "./portraitCardBrand";

export type BusCardLanguage = "en" | "ml" | "ta";
export type BusCardRow = { time: string; label: string; detail?: string; highlight?: boolean };
export type BusCardData = {
  kind: "station" | "trip";
  lang: BusCardLanguage;
  title: string;
  subtitle: string;
  rows: BusCardRow[];
  date: string;
  filename: string;
};

export const BUS_CARD_ROWS_PER_PAGE = 8;

// Balance the final page instead of leaving an isolated item; never omit a stop/trip.
export function paginateBusCardRows<T>(rows: readonly T[], maxRows = BUS_CARD_ROWS_PER_PAGE): T[][] {
  if (!rows.length) return [];
  if (!Number.isInteger(maxRows) || maxRows < 1) throw new Error("Invalid timetable page size");
  const pageCount = Math.ceil(rows.length / maxRows);
  const size = Math.ceil(rows.length / pageCount);
  return Array.from({ length: pageCount }, (_, i) =>
    rows.slice(i * size, Math.min((i + 1) * size, rows.length))).filter(page => page.length > 0);
}

const vocabulary = {
  en: {
    station: "STATION TIMETABLE", trip: "BUS TRIP TIMETABLE",
    route: "BUS / ROUTE", stop: "STOP", time: "TIME (IST)",
    notice: "≈ Estimated passing time. These are scheduled times, not live tracking. Confirm stops and timings before travel.",
  },
  ml: {
    station: "STATION TIMETABLE", trip: "BUS TRIP TIMETABLE",
    route: "ബസ് / റൂട്ട്", stop: "സ്റ്റോപ്പ്", time: "സമയം (IST)",
    notice: "≈ ഏകദേശ സമയമാണ്. ഇത് ലൈവ് ട്രാക്കിങ് അല്ല. യാത്രയ്ക്കുമുമ്പ് സ്റ്റോപ്പും സമയവും ഉറപ്പാക്കുക.",
  },
  ta: {
    station: "STATION TIMETABLE", trip: "BUS TRIP TIMETABLE",
    route: "பஸ் / ரூட்", stop: "நிறுத்தம்", time: "நேரம் (IST)",
    notice: "≈ தோராயமான நேரம். இது நேரடி கண்காணிப்பு அல்ல. பயணத்திற்கு முன் நிறுத்தத்தையும் நேரத்தையும் உறுதி செய்யுங்கள்.",
  }
} as const;

const familyByLang = {
  en: '"Anek Latin", sans-serif',
  ml: '"Anek Malayalam", "Anek Latin", sans-serif',
  ta: '"Anek Tamil", "Anek Latin", sans-serif',
};

export function busCardFilename(data: BusCardData, page: number, pageCount: number) {
  return `${data.filename}${pageCount > 1 ? `-${page + 1}-of-${pageCount}` : ""}.png`;
}

export async function renderBusShareCards(data: BusCardData): Promise<Blob[]> {
  const pages = paginateBusCardRows(data.rows);
  if (!pages.length) throw new Error("No bus timings to share.");
  const family = familyByLang[data.lang], labels = vocabulary[data.lang];
  const textSample = [data.title, data.subtitle, labels.notice, ...data.rows.flatMap(r => [r.label, r.detail || "", r.time])].join(" ");
  const [mark] = await Promise.all([
    loadCardMark(),
    Promise.allSettled([
      document.fonts.load(`800 60px ${family}`, textSample),
      document.fonts.load(`600 32px ${family}`, textSample),
      document.fonts.load(`500 25px ${family}`, textSample),
      document.fonts.load('800 38px "Anek Latin"', "00:00 ≈"),
      document.fonts.load('italic 800 42px "Playfair Display"', CARD_BRAND.name),
    ]),
  ]);
  return Promise.all(pages.map(async (rows, pageIndex) => {
    const canvas = document.createElement("canvas");
    canvas.width = NEWS_SHARE_WIDTH;
    canvas.height = NEWS_SHARE_HEIGHT;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Image rendering is unavailable.");
    const W = canvas.width, H = canvas.height, pad = 54, contentW = W - 2 * pad;
    const ink = CARD_BRAND.ink, accent = "#8dc63f", yellow = "#ffe500";
    const box = (x: number, y: number, w: number, h: number, radius: number, color: string) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x,y,w,h,radius); ctx.fill();
    };
    const font = (weight: number, size: number, latin = false) => `${weight} ${size}px ${latin ? '"Anek Latin", sans-serif' : family}`;
    const drawLine = (value: string, x: number, y: number, width: number, weight: number, preferredSize: number, color: string, latin = false) => {
      let size = preferredSize; ctx.font = font(weight, size, latin);
      while (ctx.measureText(value).width > width && size > 8) ctx.font = font(weight, --size, latin);
      ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = color; ctx.fillText(value,x,y,width);
    };
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0,0,W,H);
    ctx.fillStyle = accent; ctx.fillRect(0,0,W,12);
    paintCardBrand(ctx,mark,pad,62,56);
    ctx.textAlign = "right"; ctx.font = font(650,25,true); ctx.fillStyle = ink; ctx.fillText(data.date,W-pad,62);
    box(pad,108,contentW,42,9,ink);
    drawLine(labels[data.kind],pad+17,129,contentW-35,800,29,yellow,true);

    const titleFit = fitNewsShareHeadline(data.title,contentW,130,(line,size)=>{
      ctx.font=font(800,Math.min(size,64)); return ctx.measureText(line);
    });
    ctx.textBaseline = "alphabetic"; ctx.textAlign="left"; ctx.font=font(800, Math.min(titleFit.size,64)); ctx.fillStyle=ink;
    titleFit.lines.forEach((line,i)=>ctx.fillText(line,pad,171+titleFit.ascent+i*titleFit.step));
    const subtitleY = Math.max(254, 171+titleFit.height+29);
    drawLine(data.subtitle,pad,subtitleY,contentW,600,30,"#405040");

    const tableTop = Math.max(328, subtitleY + 29), tableBottom=1160;
    const rowHeight = (tableBottom-tableTop-50)/rows.length;
    box(pad,tableTop,contentW,44,8,ink);
    drawLine(labels.time,pad+16,tableTop+22,172,800,25,"#ffffff");
    drawLine(data.kind==="station"?labels.route:labels.stop,pad+205,tableTop+22,contentW-225,800,25,"#ffffff");
    rows.forEach((row,i)=>{
      const y=tableTop+50+i*rowHeight;
      box(pad,y,contentW,rowHeight-6,10,row.highlight?"#e6f4d2":i%2===0?"#f4f8ef":"#f7f7f7");
      if(row.highlight) {ctx.fillStyle=accent;ctx.fillRect(pad,y+7,6,rowHeight-20);}
      drawLine(row.time,pad+18,y+(rowHeight-6)/2,172,800,Math.min(46,rowHeight*.55),ink,true);
      const labelWidth=contentW-225, labelX=pad+205;
      let size=Math.min(40,Math.floor(rowHeight*.45));
      let lines:string[]=[];
      const maxLabelHeight=rowHeight-(row.detail?39:18);
      while(size>8) {
        ctx.font=font(800,size);
        lines=wrapCardText(row.label,labelWidth,t=>ctx.measureText(t).width);
        if(lines.length*size*1.22<=maxLabelHeight)break;
        size--;
      }
      const lineStep=size*1.22, detailSize=row.detail?Math.min(25,Math.floor(rowHeight*.28)):0;
      const textHeight=lines.length*lineStep+(row.detail?detailSize+5:0);
      let centerY=y+(rowHeight-6-textHeight)/2+lineStep/2;
      ctx.font=font(800,size);ctx.textAlign="left";ctx.textBaseline="middle";ctx.fillStyle=ink;
      lines.forEach(line=>{ctx.fillText(line,labelX,centerY,labelWidth);centerY+=lineStep;});
      if(row.detail)drawLine(row.detail,labelX,centerY-lineStep/2+detailSize/2+4,labelWidth,500,detailSize,"#405040");
    });
    // Page number and disclaimer are repeated on every exported card.
    ctx.fillStyle=accent;ctx.fillRect(pad,1182,contentW,3);
    ctx.font=font(600,25);ctx.fillStyle="#405040";ctx.textAlign="left";ctx.textBaseline="middle";
    const noticeLines=wrapCardText(labels.notice,contentW,t=>ctx.measureText(t).width);
    noticeLines.forEach((line,i)=>ctx.fillText(line,pad,1207+i*31));
    ctx.fillStyle=ink;ctx.fillRect(0,1300,W,50);
    drawLine("www.attappadionline.in",pad,1325,contentW-180,650,29,"#ffffff",true);
    ctx.font=font(700,25,true);ctx.textAlign="right";ctx.fillStyle=yellow;ctx.fillText(`${pageIndex+1} / ${pages.length}`,W-pad,1325);
    return new Promise<Blob>((resolve,reject)=>{
      canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not generate timetable card.")),"image/png");
    });
  }));
}
