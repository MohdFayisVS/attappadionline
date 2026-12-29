import { useEffect, useMemo, useState } from "react";
import { adminFetch } from "../services/adminAuth";
import { Download, Share2, ImagePlus, RotateCcw } from "lucide-react";
import { CARD_BRAND, loadCardMark } from "../utils/portraitCardBrand";
import { CARD_FORMATS, CARD_THEMES, cardSourceText, searchCardSources, fitStudioText, type CardLanguage, type CardSource } from "../utils/adminCardStudio";
import type { NewsPost, OpinionItem, EventItem, PhotoItem, NoticeItem, LpgDelivery, BusRouteItem } from "../types";
import { articleCategoryBadge } from "../utils/articleTopics";

type Props={newsList:NewsPost[];opinionsList:OpinionItem[];eventsList:EventItem[];photosList:PhotoItem[];noticesList:NoticeItem[];lpgList:LpgDelivery[];busRoutesList:BusRouteItem[];initialSource?:string};
type Palette={bg:string;bg2:string;text:string;secondary:string;accent:string};
type Design={format:string;layout:"split"|"overlay"|"side"|"text";texture:"solid"|"gradient"|"dots"|"lines"|"contour";palette:Palette;font:string;weight:number;titleSize:number;bodySize:number;align:"left"|"center";spacing:number;photo:boolean;photoPosition:number;scrim:number;summary:boolean;date:boolean;badge:boolean};
const defaults:Design={format:"portrait",layout:"split",texture:"solid",palette:{...CARD_THEMES[0]},font:"auto",weight:700,titleSize:68,bodySize:38,align:"left",spacing:1.24,photo:true,photoPosition:50,scrim:72,summary:true,date:true,badge:true};
const TANHA_FAMILY="AO Tanha";
let tanhaLoading:Promise<FontFace>|undefined;
function ensureTanha(){
  if(!tanhaLoading){
    const face=new FontFace(TANHA_FAMILY,'url("/fonts/card-studio/tanha.ttf") format("truetype")');
    tanhaLoading=face.load().then(loaded=>{document.fonts.add(loaded);return loaded}).catch(error=>{tanhaLoading=undefined;throw error});
  }
  return tanhaLoading;
}
type PrivateFont={id:string;name:string;bytes:number;mime:string};
const PRIVATE_PREFIX="AO Private ";
const privateLoads=new Map<string,Promise<FontFace>>();
const fontWeight=(name:string)=>/FKL-Tharam-VariableFont/i.test(name)?"100 800":/FKL-Dhikk-VariableFont/i.test(name)?"300 950":"normal";
async function ensurePrivateFont(family:string){
  const id=family.slice(PRIVATE_PREFIX.length);
  if(!/^[a-f0-9]{64}$/.test(id))throw new Error("Invalid saved font");
  let pending=privateLoads.get(id);
  if(!pending){
    pending=(async()=>{
      const response=await adminFetch("/api/admin/card-fonts/"+id);
      if(!response.ok)throw new Error("Saved font unavailable. Please sign in again.");
      const fileName=response.headers.get("X-Card-Font-Name")||"";
      const face=new FontFace(family,await response.arrayBuffer(),{weight:fontWeight(fileName)});
      await face.load();document.fonts.add(face);return face;
    })().catch(error=>{privateLoads.delete(id);throw error});
    privateLoads.set(id,pending);
  }
  return pending;
}
const toBase64=(file:File)=>new Promise<string>((resolve,reject)=>{
  const reader=new FileReader();reader.onerror=()=>reject(new Error("Unable to read font"));reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.readAsDataURL(file);
});
const anek:Record<CardLanguage,string>={ml:"Anek Malayalam",en:"Anek Latin",ta:"Anek Tamil"};
const currentDate=()=>new Date().toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Kolkata"});
const displayDate=(value?:string)=>{if(!value)return "";const d=new Date(value);return Number.isNaN(d.getTime())?value:d.toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Kolkata"})};
const localized=(en:string,ml?:string,ta?:string):Record<CardLanguage,string>=>({en:en||"",ml:ml||en||"",ta:ta||en||""});
const cleanBody=(value:string)=>cardSourceText((value||"").replace(/^\s*(?:Image: Illustration|ചിത്രം:\s*പ്രതീകാത്മകം|படம்:\s*விளக்கப்படம்)\s*$/gim,""));
const textFields=(v:{titleEn:string;titleMl:string;titleTa?:string;contentEn:string;contentMl:string;contentTa?:string})=>({title:localized(v.titleEn,v.titleMl,v.titleTa),body:localized(cleanBody(v.contentEn),cleanBody(v.contentMl),v.contentTa?cleanBody(v.contentTa):undefined)});
function makeSources(p:Props):CardSource[]{
  return [
    ...p.newsList.map(n=>({id:"news-"+n.id,kind:"News",badge:articleCategoryBadge(n,true)?.label||"NEWS",...textFields(n),image:n.image,date:displayDate(n.publishedAt)})),
    ...p.noticesList.map(n=>({id:"notice-"+n.id,kind:"Notice",badge:n.type==="caution"?"CAUTION":"NOTICE",...textFields(n),image:n.image,date:displayDate(n.date)})),
    ...p.eventsList.map(n=>({id:"event-"+n.id,kind:"Event",badge:"EVENT",title:localized(n.titleEn,n.titleMl,n.titleTa),body:localized([n.time,n.locationEn,cleanBody(n.descriptionEn)].filter(Boolean).join("\n"),[n.time,n.locationMl,cleanBody(n.descriptionMl)].filter(Boolean).join("\n"),[n.time,n.locationTa||n.locationEn,cleanBody(n.descriptionTa||n.descriptionEn)].filter(Boolean).join("\n")),date:displayDate(n.date)})),
    ...p.opinionsList.filter(n=>n.approved).map(n=>({id:"opinion-"+n.id,kind:"Column",badge:n.section==="editorial"?"COLUMN":"READERS’ COLUMN",...textFields(n),date:displayDate(n.createdAt)})),
    ...p.lpgList.map(n=>({id:"lpg-"+n.id,kind:"LPG",badge:"LPG DELIVERY",title:localized(n.areasEn,n.areasMl,n.areasTa),body:localized([n.agencyNameEn,n.statusEn,n.contact].filter(Boolean).join("\n"),[n.agencyNameMl,n.statusMl,n.contact].filter(Boolean).join("\n"),[n.agencyNameTa||n.agencyNameEn,n.statusTa||n.statusEn,n.contact].filter(Boolean).join("\n")),date:displayDate(n.date)})),
    ...p.busRoutesList.map(n=>({id:"bus-"+n.id,kind:"Bus",badge:"BUS TIMINGS",title:localized(n.routeEn,n.routeMl,n.routeTa),body:localized([n.privateBusName||n.type,n.busTypeEn,(n.list||[]).map(s=>s.typeEn+"  "+s.time).join("\n")||n.timingsEn,n.serviceStatus==="temporarily-stopped"?"Temporarily stopped":""].filter(Boolean).join("\n"),[n.privateBusName||n.type,n.busTypeMl,(n.list||[]).map(s=>s.typeMl+"  "+s.time).join("\n")||n.timingsMl,n.serviceStatus==="temporarily-stopped"?"താൽക്കാലികമായി നിർത്തിവെച്ചു":""].filter(Boolean).join("\n"),[n.privateBusName||n.type,n.busTypeTa||n.busTypeEn,(n.list||[]).map(s=>(s.typeTa||s.typeEn)+"  "+s.time).join("\n")||n.timingsTa||n.timingsEn,n.serviceStatus==="temporarily-stopped"?"தற்காலிகமாக நிறுத்தப்பட்டது":""].filter(Boolean).join("\n"))})),
    ...p.photosList.map(n=>({id:"photo-"+n.id,kind:"Gallery",badge:"PHOTO STORY",title:localized(n.titleEn,n.titleMl,n.titleTa),body:localized(cleanBody(n.descEn),cleanBody(n.descMl),n.descTa?cleanBody(n.descTa):undefined),image:n.url}))
  ];
}
function loadImage(url:string):Promise<HTMLImageElement>{
  return new Promise((resolve,reject)=>{
    const img=new Image(); const timeout=setTimeout(()=>reject(new Error("Photo could not load. Replace it or turn off the photo.")),8000);
    img.crossOrigin="anonymous";img.onload=()=>{clearTimeout(timeout);resolve(img)};img.onerror=()=>{clearTimeout(timeout);reject(new Error("Photo unavailable for image export. Upload a local photo or turn off Include photo."))};img.src=url;
  });
}
function cover(ctx:CanvasRenderingContext2D,img:HTMLImageElement,x:number,y:number,w:number,h:number,position:number){
  const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight),sw=w/scale,sh=h/scale;
  ctx.drawImage(img,(img.naturalWidth-sw)*position/100,(img.naturalHeight-sh)*position/100,sw,sh,x,y,w,h);
}
function paintTexture(ctx:CanvasRenderingContext2D,d:Design,w:number,h:number){
  const p=d.palette;
  const fill=d.texture==="solid"?p.bg:ctx.createLinearGradient(0,0,w,h);
  if(typeof fill!=="string"){fill.addColorStop(0,p.bg);fill.addColorStop(1,p.bg2)}
  ctx.fillStyle=fill;ctx.fillRect(0,0,w,h);
  ctx.save();ctx.globalAlpha=.16;ctx.strokeStyle=p.accent;ctx.fillStyle=p.accent;ctx.lineWidth=2;
  if(d.texture==="dots")for(let x=18;x<w;x+=38)for(let y=18;y<h;y+=38){ctx.beginPath();ctx.arc(x,y,2.4,0,Math.PI*2);ctx.fill()}
  if(d.texture==="lines")for(let x=-h;x<w;x+=44){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+h,h);ctx.stroke()}
  if(d.texture==="contour")for(let i=0;i<10;i++){ctx.beginPath();ctx.ellipse(w*.88,h*.14,75+i*46,38+i*29,-.36,0,Math.PI*2);ctx.stroke()}
  ctx.restore();
}
async function renderCard(d:Design,lang:CardLanguage,title:string,body:string,badge:string,date:string,image:string,mark:HTMLImageElement|null,photo:HTMLImageElement|null){
  const f=CARD_FORMATS.find(x=>x.id===d.format)||CARD_FORMATS[0],w=f.width,h=f.height;
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const ctx=c.getContext("2d");if(!ctx)throw new Error("Canvas is unavailable.");
  const family=d.font==="auto"?anek[lang]:d.font;
  if(family===TANHA_FAMILY)await ensureTanha();
  if(family.startsWith(PRIVATE_PREFIX))await ensurePrivateFont(family);
  const font=(size:number,weight:number)=>weight+" "+size+'px "'+family+'", "'+anek[lang]+'", sans-serif';
  await Promise.all([document.fonts.load(font(d.titleSize,d.weight),title||"News"),document.fonts.load(font(d.bodySize,500),body||"News"),document.fonts.load('italic 800 44px "Playfair Display"')]);
  paintTexture(ctx,d,w,h);const p=d.palette, pad=Math.round(Math.min(w,h)*.054), headerH=Math.round(Math.min(w,h)*.092), footerH=Math.round(Math.min(w,h)*.057);
  const headerY=pad, contentTop=headerY+headerH+pad*.44, bottom=h-pad-footerH;
  const usePhoto=d.photo&&!!image&&!!photo&&d.layout!=="text";
  const short=w>h;let tx=pad,ty=contentTop,tw=w-pad*2,th=bottom-contentTop;
  if(usePhoto&&photo){
    if(d.layout==="overlay"){
      cover(ctx,photo,0,0,w,h,d.photoPosition);
      const grad=ctx.createLinearGradient(0,h*.13,0,h);
      grad.addColorStop(0,p.bg+"00");grad.addColorStop(.48,p.bg+Math.round(d.scrim*2.55).toString(16).padStart(2,"0"));grad.addColorStop(1,p.bg);
      ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
      ctx.fillStyle=p.bg+Math.round(d.scrim*2.55).toString(16).padStart(2,"0");ctx.fillRect(0,contentTop,w,bottom-contentTop);
      ty=contentTop+th*.25;th=bottom-ty;
    }else if(d.layout==="side"||short){
      const pw=Math.round((w-pad*2)*.42);cover(ctx,photo,pad,contentTop,pw,bottom-contentTop,d.photoPosition);
      tx=pad+pw+pad*.55;tw=w-pad-tx;
    }else{
      const ph=Math.round(th*.46);cover(ctx,photo,pad,contentTop,tw,ph,d.photoPosition);ty=contentTop+ph+pad*.62;th=bottom-ty;
      ctx.fillStyle=p.accent;ctx.fillRect(pad,contentTop+ph,tw,7);
    }
  }
  // The official mark stays in a legible, opaque masthead.
  ctx.fillStyle=p.bg;ctx.fillRect(0,0,w,contentTop-pad*.22);
  ctx.fillStyle=p.accent;ctx.fillRect(0,0,w,10);
  const markSize=Math.round(headerH*.78), markY=headerY+(headerH-markSize)/2;
  if(mark)ctx.drawImage(mark,pad,markY,markSize,markSize);
  ctx.fillStyle=p.text;ctx.textBaseline="middle";ctx.textAlign="left";
  ctx.font='italic 800 '+Math.round(markSize*.62)+'px "Playfair Display", Georgia, serif';
  const brandX=pad+(mark?markSize+14:0);ctx.fillText(CARD_BRAND.name,brandX,headerY+headerH*.48,w-pad*2-(brandX-pad));
  if(d.date&&date){ctx.font='600 '+Math.round(headerH*.25)+'px "Anek Latin", sans-serif';ctx.textAlign="right";ctx.fillStyle=p.secondary;ctx.fillText(date,w-pad,headerY+headerH*.88)}
  if(d.badge&&badge.trim()){
    const labelSize=Math.round(Math.min(w,h)*.031), badgeH=labelSize*1.48;
    ctx.font='700 '+labelSize+'px "Anek Latin",sans-serif';ctx.textAlign="left";ctx.fillStyle=p.accent;ctx.fillRect(tx,ty,Math.min(tw,ctx.measureText(badge.toUpperCase()).width+28),badgeH);
    ctx.textBaseline="middle";ctx.fillStyle=p.accent==="#ffe500"||p.accent==="#90c54c"?"#202020":p.bg;ctx.fillText(badge.toUpperCase(),tx+14,ty+badgeH/2,tw-28);ty+=badgeH+pad*.46;th=bottom-ty;
  }
  const hasBody=d.summary&&body.trim().length>0, titleBudget=hasBody?th*.45:th;
  const fit=(value:string,max:number,preferred:number,min:number,weight:number)=>fitStudioText(value,tw,Math.max(0,max),preferred,min,d.spacing,(line,size)=>{ctx.font=font(size,weight);return ctx.measureText(line)});
  let titleFit=fit(title,titleBudget,d.titleSize,22,d.weight);
  let bodyFit=hasBody?fit(body,th-titleFit.height-pad*.48,d.bodySize,16,500):null;
  if(bodyFit&&!bodyFit.fits){titleFit=fit(title,th*.36,d.titleSize,22,d.weight);bodyFit=fit(body,th-titleFit.height-pad*.48,d.bodySize,16,500)}
  if(!titleFit.fits||(bodyFit&&!bodyFit.fits))throw new Error("Text is too long for this layout. Shorten it, reduce the font size, hide the summary, or choose a taller format.");
  const total=titleFit.height+(bodyFit?pad*.48+bodyFit.height:0);
  let y=ty+Math.max(0,(th-total)*.23);
  ctx.textBaseline="alphabetic";ctx.textAlign=d.align;
  const x=d.align==="center"?tx+tw/2:tx;
  ctx.font=font(titleFit.size,d.weight);ctx.fillStyle=p.text;
  titleFit.lines.forEach((line,i)=>ctx.fillText(line,x,y+titleFit.ascent+i*titleFit.step));
  if(bodyFit){y+=titleFit.height+pad*.48;ctx.font=font(bodyFit.size,500);ctx.fillStyle=p.secondary;bodyFit.lines.forEach((line,i)=>ctx.fillText(line,x,y+bodyFit.ascent+i*bodyFit.step))}
  ctx.fillStyle=p.bg;ctx.fillRect(0,bottom+pad*.16,w,h-bottom);
  ctx.fillStyle=p.accent;ctx.fillRect(pad,bottom+pad*.21,w-pad*2,3);
  ctx.textAlign="left";ctx.textBaseline="middle";ctx.fillStyle=p.text;ctx.font='600 '+Math.round(footerH*.53)+'px "Anek Latin", sans-serif';ctx.fillText("attappadionline.in",pad,h-pad*.7);
  const blob=await new Promise<Blob>((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error("Could not encode image.")),"image/png"));
  return {blob,width:w,height:h,adjusted:titleFit.size<d.titleSize||!!(bodyFit&&bodyFit.size<d.bodySize)};
}

export default function AdminCardStudio(props:Props){
  const sources=useMemo(()=>makeSources(props),[props.newsList,props.opinionsList,props.eventsList,props.photosList,props.noticesList,props.lpgList,props.busRoutesList]);
  const [query,setQuery]=useState("");const [kind,setKind]=useState("All");const [source,setSource]=useState<CardSource|null>(null);
  const [lang,setLang]=useState<CardLanguage>("ml");const [title,setTitle]=useState("");const [body,setBody]=useState("");const [badge,setBadge]=useState("NEWS");const [date,setDate]=useState(currentDate);const [image,setImage]=useState("");
  const [d,setD]=useState<Design>(defaults);const [fontStatus,setFontStatus]=useState("");const [privateFonts,setPrivateFonts]=useState<PrivateFont[]>([]);const [savingFonts,setSavingFonts]=useState(false);
  useEffect(()=>{let active=true;adminFetch("/api/admin/card-fonts").then(async r=>{if(r.ok&&active)setPrivateFonts(await r.json())}).catch(()=>{});return()=>{active=false}},[]);
  const [asset,setAsset]=useState<{url:string;photo:HTMLImageElement|null;error:string}|null>(null);
  const [mark,setMark]=useState<HTMLImageElement|null>(null);const [markReady,setMarkReady]=useState(false);
  const [rendered,setOutput]=useState<{blob:Blob;url:string;width:number;height:number;adjusted:boolean;design:Design;lang:CardLanguage;title:string;body:string;badge:string;date:string;image:string}|null>(null);
  const output=rendered&&rendered.design===d&&rendered.lang===lang&&rendered.title===title&&rendered.body===body&&rendered.badge===badge&&rendered.date===date&&rendered.image===image?rendered:null;
  const [status,setStatus]=useState("");const [exportMessage,setExportMessage]=useState("");
  const [initialLoaded,setInitialLoaded]=useState(false);
  const change=(patch:Partial<Design>)=>setD(old=>({...old,...patch}));
  const select=(s:CardSource)=>{setSource(s);setTitle(s.title[lang]);setBody(s.body[lang]);setBadge(s.badge);setDate(s.date||currentDate());setImage(s.image&&s.image!==CARD_BRAND.mark?s.image:"");setD(old=>({...old,photo:Boolean(s.image&&s.image!==CARD_BRAND.mark),layout:s.image?"split":"text",palette:s.badge.toLowerCase().includes("breaking")?{...CARD_THEMES[2]}:{...CARD_THEMES[0]}}));setExportMessage("")};
  useEffect(()=>{if(initialLoaded||!props.initialSource)return;const item=sources.find(s=>s.id===props.initialSource);if(item){select(item);setInitialLoaded(true)}},[props.initialSource,sources,initialLoaded]);
  useEffect(()=>{let active=true;loadCardMark().then(m=>{if(active){setMark(m);setMarkReady(true)}});return()=>{active=false}},[]);
  useEffect(()=>{let active=true;if(!image||!d.photo||d.layout==="text"){setAsset(null);return}loadImage(image).then(p=>{if(active)setAsset({url:image,photo:p,error:""})}).catch(e=>{if(active)setAsset({url:image,photo:null,error:e.message})});return()=>{active=false}},[image,d.photo,d.layout]);
  useEffect(()=>{
    let active=true;let url="";setOutput(null);setExportMessage("");
    const required=d.photo&&image&&d.layout!=="text";
    if(!markReady||(required&&asset?.url!==image)){setStatus("Loading card assets…");return}
    if(!mark){setStatus("Brand mark could not load. Reload the studio.");return}
    if(required&&asset?.error){setStatus(asset.error);return}
    if(!title.trim()){setStatus("Select an item or enter your headline to begin.");return}
    setStatus("Rendering preview…");
    const timer=setTimeout(()=>{renderCard(d,lang,title,body,badge,date,image,mark,required?asset?.photo||null:null).then(result=>{
      if(!active)return;url=URL.createObjectURL(result.blob);setOutput({...result,url,design:d,lang,title,body,badge,date,image});setStatus(result.adjusted?"Text automatically fitted to the selected layout.":"")
    }).catch(e=>{if(active)setStatus(e.message||"Unable to render the card.")})},120);
    return()=>{active=false;clearTimeout(timer);if(url)URL.revokeObjectURL(url)};
  },[d,lang,title,body,badge,date,image,asset,mark,markReady]);
  const changeLang=(next:CardLanguage)=>{setLang(next);if(source){setTitle(source.title[next]);setBody(source.body[next])}};
  const reset=()=>{setD({...defaults,palette:{...CARD_THEMES[0]}});setExportMessage("")};
  const blank=()=>{setSource(null);setTitle("");setBody("");setImage("");setBadge("NEWS");setDate(currentDate());reset()};
  const uploadPhoto=(file?:File)=>{if(!file)return;if(!file.type.startsWith("image/")||file.size>15*1024*1024){setExportMessage("Choose an image under 15 MB.");return}const reader=new FileReader();reader.onload=()=>{setImage(String(reader.result));change({photo:true,layout:d.layout==="text"?"split":d.layout})};reader.readAsDataURL(file)};
  const uploadFonts=async(files:File[])=>{
    if(!files.length)return;
    setSavingFonts(true);setFontStatus("Checking and saving fonts…");
    let saved=0;const errors:string[]=[];
    for(const file of files){
      try{
        if(!/\.(ttf|otf|woff2?)$/i.test(file.name)||file.size>3*1024*1024)throw new Error("Choose TTF, OTF, WOFF or WOFF2 under 3 MB.");
        const probe=new FontFace("AO Validate "+crypto.randomUUID(),await file.arrayBuffer(),{weight:fontWeight(file.name)});
        await probe.load();
        const response=await adminFetch("/api/admin/card-fonts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:file.name,data:await toBase64(file)})});
        if(!response.ok){const err=await response.json().catch(()=>({}));throw new Error(err.error||"Could not save font")}
        const entry:PrivateFont=await response.json();
        setPrivateFonts(old=>[...old.filter(f=>f.id!==entry.id),entry]);change({font:PRIVATE_PREFIX+entry.id});saved++;
      }catch(e){errors.push(file.name+": "+(e instanceof Error?e.message:"Unable to save"))}
    }
    setSavingFonts(false);setFontStatus([saved?String(saved)+" font(s) saved for admins.":"",...errors].filter(Boolean).join(" "));
  };
  const removePrivateFont=async()=>{
    const id=d.font.slice(PRIVATE_PREFIX.length);
    if(!window.confirm("Remove this saved font from Card Studio for all admins?"))return;
    try{
      const r=await adminFetch("/api/admin/card-fonts/"+id,{method:"DELETE"});
      if(!r.ok)throw new Error("Unable to remove font");
      const face=privateLoads.get(id);if(face)void face.then(f=>document.fonts.delete(f)).catch(()=>{});
      privateLoads.delete(id);setPrivateFonts(old=>old.filter(f=>f.id!==id));change({font:"auto"});setFontStatus("Font removed.");
    }catch(e){setFontStatus(e instanceof Error?e.message:"Unable to remove font")}
  };
  const share=async()=>{if(!output)return;const file=new File([output.blob],"attappadi-online-card.png",{type:"image/png"});try{
    if(navigator.share&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:title||"Attappadi Online"});setExportMessage("Card shared.");}
    else{setExportMessage("Image sharing is not supported by this browser. Download the PNG and share it from your device.");}
  }catch(e){if(!(e instanceof DOMException&&e.name==="AbortError"))setExportMessage("Share unavailable. Download the PNG and share it manually.")}};
  const filtered=searchCardSources(sources,query,kind);
  const control="block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#202020]";
  const panel="space-y-3 rounded-xl border border-slate-200 bg-white p-3 sm:p-4";
  const label="block space-y-1 text-xs font-semibold text-[#202020]";
  const check=(key:"photo"|"summary"|"badge"|"date",caption:string)=><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={d[key]} onChange={e=>change({[key]:e.target.checked})}/>{caption}</label>;
  return <section className="min-w-0 space-y-4" aria-label="Admin Card Studio">
    <header className="rounded-xl bg-[#202020] p-4 text-white"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold tracking-widest text-[#90c54c]">ATTAPPADI ONLINE · ADMIN ONLY</p><h2 className="text-2xl font-bold">Card Studio</h2><p className="mt-1 text-sm text-slate-200">Design social cards without changing articles or public share cards.</p></div><button type="button" className="rounded-lg bg-[#ffe500] px-4 py-2 text-sm font-bold text-[#202020]" onClick={blank}>New blank card</button></div></header>
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] items-start">
      <div className="min-w-0 space-y-3">
        <div className={panel}><h3 className="font-bold">01 · Select content</h3><div className="grid grid-cols-2 gap-2"><label className={label}>Content type<select className={control} value={kind} onChange={e=>setKind(e.target.value)}>{["All","News","Notice","Event","Column","LPG","Bus","Gallery"].map(v=><option key={v}>{v}</option>)}</select></label><label className={label}>Language<select className={control} value={lang} onChange={e=>changeLang(e.target.value as CardLanguage)}><option value="ml">മലയാളം</option><option value="en">English</option><option value="ta">தமிழ்</option></select></label></div>
          <label className={label}>Search existing content<input className={control} type="search" value={query} placeholder="Search headlines, routes or notices…" onChange={e=>setQuery(e.target.value)}/></label>
          <label className={label}>Published item<select className={control} value={source?.id||""} onChange={e=>{const item=sources.find(s=>s.id===e.target.value);if(item)select(item);else blank()}}><option value="">Start from scratch</option>{filtered.map(s=><option key={s.id} value={s.id}>{s.kind} · {s.title[lang]}{s.date?" · "+s.date:""}</option>)}{source&&!filtered.some(s=>s.id===source.id)&&<option value={source.id}>{source.title[lang]}</option>}</select></label><p className="text-xs text-slate-500">{filtered.length} items · Edits only affect this card.</p>
          <label className={label}>Headline<textarea className={control} value={title} rows={3} onChange={e=>setTitle(e.target.value)}/></label><label className={label}>Summary / details<textarea className={control} value={body} rows={4} onChange={e=>setBody(e.target.value)}/></label>
          <div className="grid grid-cols-2 gap-2"><label className={label}>Category label<input className={control} value={badge} onChange={e=>setBadge(e.target.value)}/></label><label className={label}>Date<input className={control} value={date} onChange={e=>setDate(e.target.value)}/></label></div><div className="flex flex-wrap gap-3">{check("summary","Include summary")}{check("badge","Show category")}{check("date","Show date")}</div>
        </div>
        <div className={panel}><div className="flex items-center justify-between"><h3 className="font-bold">02 · Format & photo</h3><button type="button" onClick={reset} className="flex items-center gap-1 text-xs font-semibold text-[#315d37]"><RotateCcw size={14}/> Reset design</button></div><div className="grid grid-cols-2 gap-2"><label className={label}>Format<select className={control} value={d.format} onChange={e=>change({format:e.target.value})}>{CARD_FORMATS.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label><label className={label}>Layout<select className={control} value={d.layout} onChange={e=>change({layout:e.target.value as Design["layout"]})}><option value="split">Photo + headline</option><option value="overlay">Full photo overlay</option><option value="side">Side-by-side photo</option><option value="text">Text only</option></select></label></div>{check("photo","Include photo")}
          <label className={label}><span className="flex items-center gap-1"><ImagePlus size={15}/> Replace / upload photo</span><input type="file" accept="image/*" onChange={e=>{uploadPhoto(e.target.files?.[0]);e.target.value=""}} className={control}/></label>
          {image&&<div className="flex items-center gap-2"><img src={image} alt="Selected photo" className="h-14 w-20 rounded object-cover"/><button type="button" className="text-xs font-semibold underline" onClick={()=>{setImage("");change({photo:false})}}>Remove photo</button></div>}
          <label className={label}>Photo focal position ({d.photoPosition}%)<input className="w-full" type="range" min="0" max="100" value={d.photoPosition} onChange={e=>change({photoPosition:+e.target.value})}/></label>
          {d.layout==="overlay"&&<label className={label}>Text overlay opacity ({d.scrim}%)<input className="w-full" type="range" min="38" max="100" value={d.scrim} onChange={e=>change({scrim:+e.target.value})}/></label>}
        </div>
        <div className={panel}><h3 className="font-bold">03 · Typography</h3><label className={label}>Font family<select className={control} value={d.font} onChange={e=>change({font:e.target.value})}><option value="auto">Anek · auto by language</option><option value={TANHA_FAMILY}>Tanha (Baloo Chettan 2)</option>{["Anek Malayalam","Anek Latin","Anek Tamil","Arial","Georgia","Playfair Display"].map(f=><option key={f}>{f}</option>)}{privateFonts.map(f=><option key={f.id} value={PRIVATE_PREFIX+f.id}>{f.name.replace(/\.[^.]+$/,"")}</option>)}</select></label><label className={label}>Save purchased fonts (.TTF, .OTF, .WOFF)<input multiple disabled={savingFonts} type="file" accept=".ttf,.otf,.woff,.woff2" className={control} onChange={e=>{void uploadFonts(Array.from(e.target.files||[]));e.target.value=""}}/></label><p className="text-xs text-slate-500">Saved fonts are private to signed-in admins and available on other devices. Upload only fonts you have permission to use.</p>{d.font.startsWith(PRIVATE_PREFIX)&&<button type="button" className="text-xs font-semibold text-red-700 underline" onClick={()=>void removePrivateFont()}>Remove selected saved font</button>}{fontStatus&&<p role="status" className="text-xs text-[#315d37]">{fontStatus}</p>}
          <div className="grid grid-cols-2 gap-2"><label className={label}>Headline weight<select className={control} value={d.weight} onChange={e=>change({weight:+e.target.value})}>{[[100,"Thin"],[200,"Extra light"],[300,"Light"],[400,"Regular"],[500,"Medium"],[600,"Semibold"],[700,"Bold"],[800,"Extra bold"],[900,"Black"]].map(([v,k])=><option key={v} value={v}>{k}</option>)}</select></label><label className={label}>Alignment<select className={control} value={d.align} onChange={e=>change({align:e.target.value as Design["align"]})}><option value="left">Left</option><option value="center">Center</option></select></label></div>
          {([["titleSize","Headline size",26,120,1],["bodySize","Summary size",18,70,1],["spacing","Line spacing",1,1.75,.05]] as const).map(([key,caption,min,max,step])=><label className={label} key={key}>{caption} · {d[key]}<input className="w-full" type="range" min={min} max={max} step={step} value={d[key]} onChange={e=>change({[key]:+e.target.value})}/></label>)}
        </div>
        <div className={panel}><h3 className="font-bold">04 · Colour & texture</h3><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{CARD_THEMES.map(t=><button type="button" key={t.name} onClick={()=>change({palette:{...t}})} className="rounded-lg border border-slate-300 p-2 text-xs font-bold text-left" style={{backgroundColor:t.bg,color:t.text}}><span className="mr-2 inline-block h-3 w-3 rounded-full" style={{background:t.accent}}/>{t.name}</button>)}</div><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{([["bg","Background"],["bg2","Second colour"],["text","Headline"],["secondary","Summary"],["accent","Accent"]] as const).map(([key,caption])=><label className={label} key={key}>{caption}<input className="h-10 w-full rounded border border-slate-300" type="color" value={d.palette[key]} onChange={e=>change({palette:{...d.palette,[key]:e.target.value}})}/></label>)}</div>
          <label className={label}>Background texture<select className={control} value={d.texture} onChange={e=>change({texture:e.target.value as Design["texture"]})}><option value="solid">Solid colour</option><option value="gradient">Gradient</option><option value="dots">Subtle dots</option><option value="lines">Diagonal lines</option><option value="contour">Contour curves</option></select></label>
        </div>
      </div>
      <aside className="min-w-0 space-y-3 xl:sticky xl:top-4"><div className="rounded-xl bg-[#202020] p-3 sm:p-5 text-white space-y-3"><div className="flex flex-wrap justify-between gap-2"><h3 className="font-bold">Live card preview</h3><span className="text-xs text-slate-300">{output?output.width+" × "+output.height+" px":CARD_FORMATS.find(f=>f.id===d.format)?.label}</span></div>
        <div className="min-h-52 rounded-lg bg-[#353535] p-2 grid place-items-center">{output?<img src={output.url} alt="Current downloadable card preview" className="mx-auto max-h-[70dvh] max-w-full object-contain"/>:<p className="text-center text-sm text-white/75 p-6">{status||"Preparing card…"}</p>}</div>
        {output&&status&&<p role="status" className="text-xs text-[#d5edb0]">{status}</p>}
        <div className="grid grid-cols-2 gap-2">{output?<a className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#ffe500] p-2 text-sm font-bold text-[#202020]" href={output.url} download="attappadi-online-card.png"><Download size={17}/> Download PNG</a>:<button disabled className="rounded-lg bg-slate-600 p-2 text-sm">Download PNG</button>}<button type="button" disabled={!output} onClick={()=>void share()} className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-white p-2 text-sm font-bold text-[#202020] disabled:opacity-40"><Share2 size={17}/> Share image</button></div>
        {exportMessage&&<p role="status" className="text-xs text-white">{exportMessage}</p>}<p className="text-xs text-slate-300">Preview is the same full-resolution PNG you download. Nothing is posted automatically.</p>
      </div></aside>
    </div>
  </section>
}
