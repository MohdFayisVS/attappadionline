import { NEWS_SHARE_WIDTH, NEWS_SHARE_HEIGHT } from "../utils/newsShareLayout";
import { CARD_BRAND } from "../utils/portraitCardBrand";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import CardExportProof, { type CardProof } from "./CardExportProof";
import { fitCardContents } from "../utils/fitCardContents";
import html2canvas from "html2canvas";

type Layer = { id: number; kind: "text" | "icon" | "image"; value: string; x: number; y: number; size: number; color: string; font: string; lineHeight: number; rotate: number; opacity: number; width: number };
const icons = ["📰","📢","⚡","🚨","🌧️","🌿","🏥","🚑","🚒","🚓","🚌","🚗","🏫","🎓","🏆","⚽","📅","📍","📞","💧","🌾","🐘","🏞️","🛣️"];
const fonts = ["Anek Malayalam","Anek Latin","Anek Tamil","Arial","Georgia"];
const presets = [{name:"Breaking News",bg:"#a00917",accent:"#ffe500"},{name:"Daily Bulletin",bg:"#052962",accent:"#ffe500"},{name:"Nature",bg:"#075f46",accent:"#bbf7d0"},{name:"Minimal",bg:"#f8fafc",accent:"#052962"},{name:"Festival",bg:"#7c2d12",accent:"#fde68a"}];
export default function AdvancedNewsDesignStudio({images=[]}:{images?:string[]}) {
 const [layers,setLayers]=useState<Layer[]>([{id:1,kind:"text",value:"NEWS HEADLINE",x:7,y:43,size:72,color:CARD_BRAND.ink,font:"Anek Latin",lineHeight:1.18,rotate:0,opacity:1,width:86}]);
 const [selected,setSelected]=useState(1); const [bg,setBg]=useState("#ffffff"); const [accent,setAccent]=useState<string>(CARD_BRAND.accent);
 const [photo,setPhoto]=useState("");const [customFonts,setCustomFonts]=useState<string[]>([]);const [busy,setBusy]=useState(false);const preview=useRef<HTMLDivElement>(null);const drag=useRef<{id:number;startX:number;startY:number;x:number;y:number}|null>(null);
 const [proof,setProof]=useState<CardProof|null>(null);
 const stage=useRef<HTMLDivElement>(null);
 const [stageWidth,setStageWidth]=useState(320);
 const cardWidth=NEWS_SHARE_WIDTH;
 const cardHeight=NEWS_SHARE_HEIGHT;
 const scale=Math.min(stageWidth/cardWidth,1);
 useEffect(()=>{
   if(!stage.current)return;
   const observer=new ResizeObserver(([entry])=>setStageWidth(Math.max(1,entry.contentRect.width)));
   observer.observe(stage.current);
   return ()=>observer.disconnect();
 },[]);
 const fitLayers=(root=preview.current)=>{
   for (const frame of root?.querySelectorAll<HTMLElement>("[data-layer-fit]") ?? []) {
     const content=frame.firstElementChild;
     if(content instanceof HTMLElement)fitCardContents(frame,content,"top left");
   }
 };
 useLayoutEffect(()=>{fitLayers();});
 useEffect(()=>{void document.fonts.ready.then(()=>fitLayers());},[layers]);
 const active=layers.find(l=>l.id===selected);
 const patch=(updates:Partial<Layer>)=>setLayers(ls=>ls.map(l=>l.id===selected?{...l,...updates}:l));
 const add=(kind:Layer["kind"],value:string)=>{const id=Date.now();setLayers(ls=>[...ls,{id,kind,value,x:18,y:25,size:kind==="icon"?72:kind==="text"?42:100,color:layers.find(l=>l.kind==="text")?.color || CARD_BRAND.ink,font:"Anek Latin",lineHeight:1.2,rotate:0,opacity:1,width:kind==="image"?40:65}]);setSelected(id)};
 const loadImage=(file?:File,asLayer=false)=>{if(!file)return;if(!file.type.startsWith("image/"))return alert("Select an image file");const reader=new FileReader();reader.onload=()=>{const url=String(reader.result);asLayer?add("image",url):setPhoto(url)};reader.readAsDataURL(file)};
 const uploadFont=async(file?:File)=>{if(!file)return;if(!/\.(ttf|otf|woff2?)$/i.test(file.name))return alert("Use TTF, OTF, WOFF or WOFF2");const family="Custom "+file.name.replace(/\.[^.]+$/,"").replace(/[^\w -]/g,"");const url=URL.createObjectURL(file);try{const f=new FontFace(family,`url("${url}")`);await f.load();document.fonts.add(f);setCustomFonts(x=>[...x,family]);if(active)patch({font:family})}catch{alert("Unable to load this font file")}finally{URL.revokeObjectURL(url)}};
 const exportPng=async()=>{
   if(!preview.current)return;setBusy(true);
   try{
     await document.fonts.ready;
     fitLayers();
     const canvas=await html2canvas(preview.current,{scale:1,width:cardWidth,height:cardHeight,useCORS:true,backgroundColor:bg,logging:false,
       onclone:(_doc,node)=>{
         node.style.transform="none";node.style.position="relative";node.style.inset="auto";
         node.querySelectorAll<HTMLElement>("[data-editor-layer]").forEach(layer=>{layer.style.outline="none";});
         fitLayers(node as HTMLDivElement);
       }});
     setProof({url:canvas.toDataURL("image/png"),filename:"attappadi-news-design.png",alt:layers.find(l=>l.kind==="text")?.value || "Attappadi Online design"});
   }catch(e){console.error(e);alert("Export failed. External photos may block canvas export; try an uploaded image.");}
   finally{setBusy(false);}
 };
 const control="w-full rounded border border-slate-300 bg-white px-2 py-2 text-sm text-slate-900";
 return <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
 {proof && <CardExportProof proof={proof} close={()=>setProof(null)} />}
 <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-black text-[#052962]">Advanced News Design Studio</h2><p className="text-xs text-slate-500">Create layered news graphics. Drag elements in the canvas, edit typography and export PNG.</p></div><button type="button" onClick={exportPng} disabled={busy} className="rounded-lg bg-[#052962] px-5 py-3 text-white font-bold">{busy?"Rendering…":"Preview & save PNG"}</button></div>
 <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_310px] gap-4">
 <div className="space-y-3 min-w-0"><div className="flex flex-wrap gap-2">
 {presets.map(p=><button key={p.name} type="button" onClick={()=>{setBg(p.bg);setAccent(p.accent);setLayers(prev=>prev.map(l=>l.kind==="text"?{...l,color:p.name==="Minimal"?CARD_BRAND.ink:"#ffffff"}:l))}} className="rounded border px-3 py-2 text-xs font-bold" style={{background:p.bg,color:p.accent}}>{p.name}</button>)}
 </div>
 <div ref={stage} className="relative w-full overflow-hidden" style={{height:cardHeight*scale}}><div ref={preview} className="absolute left-0 top-0 overflow-hidden select-none touch-none" style={{width:cardWidth,height:cardHeight,transform:`scale(${scale})`,transformOrigin:"top left",backgroundColor:bg,backgroundImage:photo?`linear-gradient(#0005,#0007),url("${photo}")`:`radial-gradient(circle at 88% 12%, ${accent}35, transparent 40%)`,backgroundSize:"cover",backgroundPosition:"center"}}>
 <div className="absolute left-[5%] top-[5%] font-black text-[30px] tracking-widest pointer-events-none" style={{color:CARD_BRAND.ink,background:"#fff",padding:"10px 18px",borderRadius:10,display:"flex",alignItems:"center",gap:12,fontFamily:CARD_BRAND.font,fontStyle:"italic",letterSpacing:0}}><img src={CARD_BRAND.mark} alt="" width={46} height={46} draggable={false} />{CARD_BRAND.name}</div>
 {layers.map(l=><div key={l.id} data-editor-layer onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);setSelected(l.id);drag.current={id:l.id,startX:e.clientX,startY:e.clientY,x:l.x,y:l.y}}} onPointerMove={e=>{const d=drag.current;if(!d||d.id!==l.id||!preview.current)return;const rect=preview.current.getBoundingClientRect();const x=Math.max(0,Math.min(95,d.x+(e.clientX-d.startX)/rect.width*100));const y=Math.max(0,Math.min(95,d.y+(e.clientY-d.startY)/rect.height*100));setLayers(ls=>ls.map(v=>v.id===l.id?{...v,x,y}:v))}} onPointerUp={()=>{drag.current=null}} className="absolute cursor-move whitespace-pre-wrap break-words" style={{left:l.x+"%",top:l.y+"%",width:Math.min(l.width,98-l.x)+"%",fontFamily:l.font,fontSize:l.size,lineHeight:l.lineHeight,color:l.color,transform:l.kind==="image"?`rotate(${l.rotate}deg)`:undefined,opacity:l.opacity,touchAction:"none",overflowWrap:"anywhere"}}>
 {l.kind==="image"?<img src={l.value} alt="Graphic layer" className="w-full h-auto object-contain" draggable={false}/>:<div data-layer-fit style={{height:Math.max(1,cardHeight*(92-l.y)/100),pointerEvents:"none"}}><div style={{pointerEvents:"auto"}}><div style={{transform:`rotate(${l.rotate}deg)`,transformOrigin:"top left",outline:l.id===selected?"1px dashed #ffe500":"none"}} data-editor-layer>{l.value}</div></div></div>}</div>)}
 <div className="absolute bottom-[4%] right-[5%] text-[24px] font-bold pointer-events-none" style={{color:accent}}>attappadionline.in</div>
 </div></div><p className="text-xs text-slate-500">Drag layers to reposition. Preview and PNG use 1080 × 1350 px (4:5).</p>
 <div className="flex flex-wrap gap-2"><button type="button" onClick={()=>add("text","Your headline")} className="rounded bg-slate-100 px-3 py-2 text-xs font-bold">+ Text</button><label className="cursor-pointer rounded bg-slate-100 px-3 py-2 text-xs font-bold">+ Photo layer<input type="file" accept="image/*" className="hidden" onChange={e=>loadImage(e.target.files?.[0],true)}/></label><label className="cursor-pointer rounded bg-slate-100 px-3 py-2 text-xs font-bold">Background photo<input type="file" accept="image/*" className="hidden" onChange={e=>loadImage(e.target.files?.[0])}/></label><label className="cursor-pointer rounded bg-slate-100 px-3 py-2 text-xs font-bold">Upload font (.TTF/.OTF)<input type="file" accept=".ttf,.otf,.woff,.woff2" className="hidden" onChange={e=>uploadFont(e.target.files?.[0])}/></label></div>
 <div className="flex flex-wrap gap-1">{icons.map(icon=><button type="button" key={icon} onClick={()=>add("icon",icon)} className="rounded border border-slate-200 p-2 text-xl" title="Add icon">{icon}</button>)}</div>
 {images.length>0&&<div><h3 className="text-sm font-bold mb-2">Photos from published news</h3><div className="flex gap-2 overflow-x-auto">{images.filter(Boolean).slice(0,12).map((url,i)=><button type="button" key={i} onClick={()=>setPhoto(url)} title="Use news photo"><img src={url} alt="Published news" className="w-20 h-16 object-cover rounded" /></button>)}</div></div>}
 </div>
 <div className="space-y-3 rounded-lg bg-slate-50 p-3"><h3 className="font-bold text-[#052962]">Canvas & Layers</h3><p className="text-xs text-slate-600">Portrait card · 1080 × 1350 px</p><div className="grid grid-cols-2 gap-2"><label className="text-xs">Background<input type="color" value={bg} onChange={e=>setBg(e.target.value)} className="block w-full h-9"/></label><label className="text-xs">Accent<input type="color" value={accent} onChange={e=>setAccent(e.target.value)} className="block w-full h-9"/></label></div><button type="button" onClick={()=>setPhoto("")} className="text-xs underline">Clear background photo</button>
 <div className="space-y-1">{layers.map(l=><button type="button" key={l.id} onClick={()=>setSelected(l.id)} className={`block w-full truncate rounded border px-2 py-2 text-left text-xs ${selected===l.id?"bg-blue-100 border-blue-400":"bg-white"}`}>{l.kind.toUpperCase()} · {l.kind==="image"?"Uploaded image":l.value.slice(0,36)}</button>)}</div>
 {active&&<div className="space-y-3 border-t pt-3"><div className="flex justify-between"><strong className="text-sm">Selected layer</strong><button type="button" onClick={()=>{setLayers(ls=>ls.filter(l=>l.id!==selected));setSelected(-1)}} className="text-xs text-red-600">Delete</button></div>
 {active.kind==="text"&&<label className="block text-xs">Text<textarea value={active.value} onChange={e=>patch({value:e.target.value})} rows={3} className={control}/></label>}
 {active.kind!=="image"&&<><label className="block text-xs">Font<select value={active.font} onChange={e=>patch({font:e.target.value})} className={control}>{[...fonts,...customFonts].map(f=><option key={f}>{f}</option>)}</select></label><label className="block text-xs">Text color<input type="color" value={active.color} onChange={e=>patch({color:e.target.value})} className="block w-full h-8"/></label></>}
 {([["size","Size",12,180,1],["width","Width %",10,100,1],["lineHeight","Line spacing",0.8,2.5,0.05],["rotate","Rotation",-180,180,1],["opacity","Opacity",0.1,1,0.05]] as const).filter(([key])=>active.kind!=="image"||key!=="lineHeight").map(([key,label,min,max,step])=><label key={key} className="block text-xs">{label}: {active[key]}<input type="range" min={min} max={max} step={step} value={active[key]} onChange={e=>patch({[key]:Number(e.target.value)})} className="block w-full"/></label>)}
 <div className="flex gap-2"><button type="button" onClick={()=>setLayers(ls=>{const idx=ls.findIndex(l=>l.id===selected);if(idx<0||idx===ls.length-1)return ls;const a=[...ls];[a[idx],a[idx+1]]=[a[idx+1],a[idx]];return a})} className="rounded border px-2 py-1 text-xs">Bring forward</button><button type="button" onClick={()=>setLayers(ls=>{const idx=ls.findIndex(l=>l.id===selected);if(idx<=0)return ls;const a=[...ls];[a[idx],a[idx-1]]=[a[idx-1],a[idx]];return a})} className="rounded border px-2 py-1 text-xs">Send back</button></div>
 </div>}
 </div></div></div>;
}
