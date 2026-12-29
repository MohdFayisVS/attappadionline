import { wrapCardText } from "./cardText";
export type CardLanguage = "ml" | "en" | "ta";
export type CardSource = {id:string; kind:string; badge:string; title:Record<CardLanguage,string>; body:Record<CardLanguage,string>; image?:string; date?:string};
export const CARD_FORMATS = [{id:"portrait",label:"Portrait · 4:5",width:1080,height:1350},{id:"square",label:"Square · 1:1",width:1080,height:1080},{id:"story",label:"Story / Status · 9:16",width:1080,height:1920},{id:"landscape",label:"Landscape · 16:9",width:1200,height:675}] as const;
export const CARD_THEMES = [
  {name:"Brand Light",bg:"#ffffff",bg2:"#f4f8ef",text:"#202020",secondary:"#315d37",accent:"#90c54c"},
  {name:"Charcoal",bg:"#202020",bg2:"#353535",text:"#ffffff",secondary:"#e0e7d5",accent:"#ffe500"},
  {name:"Breaking",bg:"#991b1b",bg2:"#650e13",text:"#ffffff",secondary:"#fee2e2",accent:"#ffe500"},
  {name:"Light Green",bg:"#e8f3dc",bg2:"#c5e2a0",text:"#202020",secondary:"#24482b",accent:"#315d37"},
  {name:"Yellow",bg:"#ffe500",bg2:"#fff4a1",text:"#202020",secondary:"#303030",accent:"#315d37"},
  {name:"Editorial Paper",bg:"#faf6eb",bg2:"#eee5d4",text:"#202020",secondary:"#56493b",accent:"#315d37"}
] as const;
export function cardSourceText(value:string,limit=230):string {
  const clean=value.replace(/<\/?[^>]+>/g," ").replace(/&nbsp;/gi," ").replace(/&amp;/gi,"&").replace(/[ \t]+/g," ").trim();
  if(clean.length<=limit)return clean;
  const end=clean.lastIndexOf(" ",limit);
  // Avoid cutting a Malayalam or Tamil grapheme. One exceptionally long word is retained.
  return end>0?clean.slice(0,end)+"…":clean;
}
export function searchCardSources(sources:CardSource[],query:string,kind:string){
  const normalize=(s:string)=>s.normalize("NFKC").toLocaleLowerCase().trim();
  const q=normalize(query);
  return sources.filter(s=>(kind==="All"||s.kind===kind)&&(!q||normalize([s.kind,s.badge,s.date,...Object.values(s.title)].join(" ")).includes(q)));
}
type Metrics={width:number;actualBoundingBoxAscent?:number;actualBoundingBoxDescent?:number};
export function fitStudioText(value:string,width:number,height:number,preferred:number,min:number,spacing:number,measure:(line:string,size:number)=>Metrics){
  if(!value.trim())return {lines:[] as string[],size:preferred,step:0,ascent:0,height:0,fits:true};
  let last={lines:[] as string[],size:min,step:0,ascent:0,height:0,fits:false};
  for(let size=Math.max(min,Math.round(preferred));size>=min;size--){
    const lines=wrapCardText(value,width,line=>measure(line,size).width);
    const metrics=lines.map(line=>measure(line,size));
    const ascent=Math.max(size*.84,...metrics.map(m=>m.actualBoundingBoxAscent||0));
    const descent=Math.max(size*.22,...metrics.map(m=>m.actualBoundingBoxDescent||0));
    const step=Math.max(size*spacing,ascent+descent+size*.06);
    const used=ascent+descent+Math.max(0,lines.length-1)*step;
    last={lines,size,step,ascent,height:used,fits:used<=height&&metrics.every(m=>m.width<=width)};
    if(last.fits)return last;
  }
  return last;
}
