import { NEWS_SHARE_WIDTH, NEWS_SHARE_HEIGHT } from "./newsShareLayout";
import { wrapCardText } from "./cardText";
import { CARD_BRAND, loadCardMark, paintCardBrand } from "./portraitCardBrand";

export type BusCardLanguage = "en" | "ml" | "ta";
export type BusCardRow = { time: string; label: string; detail?: string; highlight?: boolean };
export type BusCardTrip = {
  title: string; via?: string; identity: string; serviceLine: string; registration?: string;
  status?: string; fromName: string; fromTime: string; toName: string; toTime: string;
  rows: BusCardRow[];
};
export type BusCardData = {
  kind: "station" | "trip" | "bus"; lang: BusCardLanguage; title: string;
  subtitle: string; rows: BusCardRow[]; date: string; filename: string;
  trip?: BusCardTrip; trips?: BusCardTrip[]; registration?: string;
};
export const BUS_CARD_ROWS_PER_PAGE = 8;
export function paginateBusCardRows<T>(rows: readonly T[], maxRows = BUS_CARD_ROWS_PER_PAGE): T[][] {
  if (!rows.length) return [];
  if (!Number.isInteger(maxRows) || maxRows < 1) throw new Error("Invalid timetable page size");
  const pageCount = Math.ceil(rows.length / maxRows);
  const size = Math.ceil(rows.length / pageCount);
  return Array.from({length: pageCount}, (_, i) => rows.slice(i * size, Math.min((i + 1) * size, rows.length))).filter(page => page.length > 0);
}
const vocabulary = {
  en: { station:"STATION TIMETABLE", trip:"BUS TRIP TIMETABLE", bus:"ALL TRIPS · BUS TIMETABLE", route:"BUS / ROUTE", stop:"ROUTE STOPS", time:"TIME (IST)", from:"TIME AT STATION · IST", to:"DESTINATION · IST", notice:"≈ Estimated passing time. Scheduled times, not live tracking. Confirm stops and timings before travel." },
  ml: { station:"STATION TIMETABLE", trip:"BUS TRIP TIMETABLE", bus:"ALL TRIPS · BUS TIMETABLE", route:"ബസ് / റൂട്ട്", stop:"ROUTE STOPS", time:"TIME (IST)", from:"TIME AT STATION · IST", to:"DESTINATION · IST", notice:"≈ ഏകദേശ സമയമാണ്. ഇത് ലൈവ് ട്രാക്കിങ് അല്ല. യാത്രയ്ക്കുമുമ്പ് സ്റ്റോപ്പും സമയവും ഉറപ്പാക്കുക." },
  ta: { station:"STATION TIMETABLE", trip:"BUS TRIP TIMETABLE", bus:"ALL TRIPS · BUS TIMETABLE", route:"பஸ் / ரூட்", stop:"ROUTE STOPS", time:"TIME (IST)", from:"TIME AT STATION · IST", to:"DESTINATION · IST", notice:"≈ தோராயமான நேரம். இது நேரடி கண்காணிப்பு அல்ல. பயணத்திற்கு முன் நிறுத்தத்தையும் நேரத்தையும் உறுதி செய்யுங்கள்." }
} as const;
const familyByLang = {en:'"Anek Latin", sans-serif',ml:'"Anek Malayalam", "Anek Latin", sans-serif',ta:'"Anek Tamil", "Anek Latin", sans-serif'};
export function busCardFilename(data: BusCardData, page: number, pageCount: number) {
  return `${data.filename}${pageCount > 1 ? `-${page + 1}-of-${pageCount}` : ""}.png`;
}
const tripBlockHeight=(trip:BusCardTrip)=>140+Math.ceil(trip.rows.length/3)*98+18;
// Export all trips on one long card for typical local schedules, splitting only
// at a trip boundary when a very large card would exceed the mobile canvas limit.
export function paginateSpecificBusTrips(trips: readonly BusCardTrip[], maxBodyHeight=5600):BusCardTrip[][] {
  const pages:BusCardTrip[][]=[];let current:BusCardTrip[]=[],height=0;
  for(const trip of trips){const h=tripBlockHeight(trip);if(current.length&&height+h>maxBodyHeight){pages.push(current);current=[];height=0;}current.push(trip);height+=h;}
  if(current.length)pages.push(current);return pages;
}
export async function renderBusShareCards(data:BusCardData):Promise<Blob[]> {
  const family=familyByLang[data.lang],labels=vocabulary[data.lang];
  const trips=data.kind==="bus"?data.trips||[]:[];
  const pages=data.kind==="bus"?paginateSpecificBusTrips(trips).map(items=>({rows:[] as BusCardRow[],trips:items})):paginateBusCardRows(data.rows).map(rows=>({rows,trips:[] as BusCardTrip[]}));
  if(!pages.length)throw new Error("No bus timings to share.");
  const allTrips=[...trips,...(data.trip?[data.trip]:[])];
  const textSample=[data.title,data.subtitle,labels.notice,...data.rows.flatMap(r=>[r.label,r.detail||"",r.time]),...allTrips.flatMap(t=>[t.title,t.via||"",t.fromName,t.toName,t.identity,t.serviceLine,...t.rows.flatMap(r=>[r.label,r.time])])].join(" ");
  const [mark]=await Promise.all([loadCardMark(),Promise.allSettled([
    document.fonts.load(`800 60px ${family}`,textSample),document.fonts.load(`600 32px ${family}`,textSample),document.fonts.load(`500 25px ${family}`,textSample),
    document.fonts.load('800 38px "Anek Latin"',"00:00 ≈"),document.fonts.load('italic 800 42px "Playfair Display"',CARD_BRAND.name)
  ])]);
  return Promise.all(pages.map(async(page,pageIndex)=>{
    const canvas=document.createElement("canvas");canvas.width=NEWS_SHARE_WIDTH;
    canvas.height=data.kind==="bus"?Math.max(NEWS_SHARE_HEIGHT,295+page.trips.reduce((sum,t)=>sum+tripBlockHeight(t),0)+168):NEWS_SHARE_HEIGHT;
    const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Image rendering is unavailable.");
    const W=canvas.width,H=canvas.height,pad=48,cw=W-pad*2,ink="#303030",yellow="#ffe500",accent="#8dc63f",pale="#e4efce",paper="#f5f7f2",muted="#60665d";
    const box=(x:number,y:number,w:number,h:number,r:number,color:string)=>{ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();};
    const font=(weight:number,size:number,latin=false)=>`${weight} ${size}px ${latin?'"Anek Latin", sans-serif':family}`;
    const line=(value:string,x:number,y:number,width:number,weight:number,preferred:number,color:string,latin=false,align:"left"|"right"="left")=>{
      let size=preferred;ctx.font=font(weight,size,latin);while(ctx.measureText(value).width>width&&size>10)ctx.font=font(weight,--size,latin);
      ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillStyle=color;ctx.fillText(value,x,y,width);
    };
    const titleHeader=(title:string,via:string|undefined,y:number,h=98)=>{
      box(pad,y,cw,h,14,ink);line(title,pad+22,y+(via?32:h/2),cw-44,800,51,yellow);
      if(via)line(via,pad+22,y+69,cw-44,500,29,"#fff4a0");
    };
    const tripIdentity=(trip:BusCardTrip,y:number)=>{
      line(trip.identity,pad+10,y+30,cw*.55,800,53,ink,true);line(trip.serviceLine,pad+10,y+65,cw*.55,700,27,muted,true);
      if(trip.registration)line(trip.registration,pad+cw-10,y+25,cw*.39,700,27,ink,true,"right");
      if(trip.status){const sw=350;box(pad+cw-sw,y+48,sw,35,7,trip.status.includes("STOPPED")?"#b91c1c":yellow);line(trip.status,pad+cw-11,y+65,sw-22,800,22,trip.status.includes("STOPPED")?"#ffffff":ink,true,"right");}
    };
    const timesPanel=(trip:BusCardTrip,y:number,h=104)=>{
      box(pad,y,cw,h,12,paper);ctx.fillStyle="#d5dacf";ctx.fillRect(pad+cw*.41,y+10,2,h-20);
      const left=pad+16,right=pad+cw-16;
      line(labels.from,left,y+20,cw*.39,800,22,muted,true);line(trip.fromName,left,y+43,cw*.39,700,30,ink);
      box(left,y+58,Math.min(cw*.36,226),h-63,6,pale);line(trip.fromTime,left+10,y+58+(h-63)/2,cw*.35,800,38,ink,true);
      line(labels.to,right,y+20,cw*.54,800,22,muted,true,"right");line(trip.toName,right,y+44,cw*.54,800,34,ink,false,"right");line(trip.toTime,right,y+78,cw*.54,700,37,ink,true,"right");
    };
    ctx.fillStyle="#ffffff";ctx.fillRect(0,0,W,H);ctx.fillStyle=accent;ctx.fillRect(0,0,W,12);
    paintCardBrand(ctx,mark,pad,62,56);line(data.date,W-pad,62,260,650,25,ink,true,"right");
    box(pad,108,cw,39,8,yellow);line(labels[data.kind],pad+15,128,cw-30,800,25,ink,true);
    let tableTop=0;
    if(data.kind==="trip"&&data.trip){const t=data.trip;titleHeader(t.title,t.via,158);tripIdentity(t,265);timesPanel(t,355,104);tableTop=474;}
    else if(data.kind==="station"||data.kind==="trip"){titleHeader(data.title,data.subtitle,158,104);tableTop=278;}
    else {
      titleHeader(data.title,data.subtitle,158,104);if(data.registration)line(data.registration,pad+12,279,cw-24,700,25,muted,true);
      let y=295;
      page.trips.forEach(t=>{
        const top=y;box(pad,top,cw,73,10,ink);line(t.title,pad+14,top+22,cw-28,800,38,yellow);
        if(t.via)line(t.via,pad+14,top+52,cw-28,500,25,"#fff4a0");
        const detail=[t.serviceLine,t.registration&&t.registration!==data.registration?t.registration:"",t.status].filter(Boolean).join(" · ");
        line(detail,pad+12,top+91,cw-24,700,23,t.status?.includes("STOPPED")?"#b91c1c":muted,true);
        const gap=9,cellW=(cw-gap*2)/3;
        t.rows.forEach((row,i)=>{const x=pad+(i%3)*(cellW+gap),dy=top+112+Math.floor(i/3)*98;
          box(x,dy,cellW,90,10,row.highlight?"#d6edb7":paper);line(row.time,x+12,dy+25,cellW-24,800,35,ink,true);line(row.label,x+12,dy+62,cellW-24,700,30,ink);
        });y+=tripBlockHeight(t);
      });
    }
    if(data.kind!=="bus"){
      const tableBottom=1160;
      box(pad,tableTop,cw,40,8,ink);line(labels.time,pad+14,tableTop+20,195,800,24,yellow,true);
      line(data.kind==="station"?labels.route:labels.stop,pad+238,tableTop+20,cw-255,800,24,yellow);
      const rh=(tableBottom-tableTop-47)/page.rows.length;
      page.rows.forEach((row,i)=>{
        const y=tableTop+47+i*rh,hh=rh-6;box(pad,y,cw,hh,10,row.highlight?"#d9edbf":i%2===0?paper:"#f9faf8");
        box(pad+12,y+8,205,Math.max(20,hh-16),7,row.highlight?accent:pale);line(row.time,pad+22,y+hh/2,185,800,Math.min(44,rh*.55),ink,true);
        const labelX=pad+238,labelW=cw-255;let size=Math.min(40,Math.floor(rh*.39)),wrapped:string[]=[];
        const maxLabelHeight=hh-(row.detail?32:9);while(size>10){ctx.font=font(800,size);wrapped=wrapCardText(row.label,labelW,t=>ctx.measureText(t).width);if(wrapped.length*size*1.16<=maxLabelHeight)break;size--;}
        const step=size*1.16,detailSize=row.detail?Math.min(25,Math.floor(rh*.27)):0,textHeight=wrapped.length*step+(row.detail?detailSize+4:0);
        let yy=y+(hh-textHeight)/2+step/2;wrapped.forEach(value=>{line(value,labelX,yy,labelW,800,size,ink);yy+=step;});
        if(row.detail)line(row.detail,labelX,yy-step/2+detailSize/2+4,labelW,600,detailSize,muted);
      });
    }
    const footerY=H-166;ctx.fillStyle=accent;ctx.fillRect(pad,footerY,cw,3);
    ctx.font=font(600,25);ctx.fillStyle=muted;ctx.textAlign="left";ctx.textBaseline="middle";
    const noticeLines=wrapCardText(labels.notice,cw,t=>ctx.measureText(t).width);noticeLines.forEach((value,i)=>ctx.fillText(value,pad,footerY+25+i*31));
    ctx.fillStyle=ink;ctx.fillRect(0,H-50,W,50);line("www.attappadionline.in",pad,H-25,cw-180,650,29,"#ffffff",true);line(`${pageIndex+1} / ${pages.length}`,W-pad,H-25,160,700,25,yellow,true,"right");
    return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not generate timetable card.")),"image/png"));
  }));
}
