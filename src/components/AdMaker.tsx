import { NEWS_SHARE_WIDTH, NEWS_SHARE_HEIGHT } from "../utils/newsShareLayout";
import { CARD_BRAND } from "../utils/portraitCardBrand";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import CardExportProof, { type CardProof } from "./CardExportProof";
import { fitCardContents } from "../utils/fitCardContents";
import html2canvas from "html2canvas";
import { Download, Image as ImageIcon, WandSparkles } from "lucide-react";

type Props = { onUse: (image: string, title: string) => void; notify: (message: string) => void };
const themes = [
  { name: "Attappadi Editorial", a: "#ffffff", b: CARD_BRAND.paper, accent: CARD_BRAND.accent, ink: CARD_BRAND.ink },
  { name: "Midnight Blue", a: "#202020", b: "#3a3a3a", accent: "#ffe500", ink: "#ffffff" },
  { name: "Emerald", a: "#063b34", b: "#13866b", accent: "#fef08a", ink: "#ffffff" },
  { name: "Sunset", a: "#7f1d1d", b: "#ed8936", accent: "#fff2a8", ink: "#ffffff" },
  { name: "Clean Light", a: "#f8fafc", b: "#dbeafe", accent: "#1d4ed8", ink: "#202020" }
];
export default function AdMaker({ onUse, notify }: Props) {
  const [title, setTitle] = useState("Your business deserves to be seen");
  const [subtitle, setSubtitle] = useState("Advertise with Attappadi Online");
  const [eyebrow, setEyebrow] = useState("LOCAL BUSINESS • LOCAL REACH");
  const [cta, setCta] = useState("CONTACT US TODAY");
  const [theme, setTheme] = useState(0);
  const [format, setFormat] = useState<"card" | "banner">("card");
  const isBanner = format === "banner";
  const width = isBanner ? 1200 : NEWS_SHARE_WIDTH;
  const height = isBanner ? 400 : NEWS_SHARE_HEIGHT;
  const [image, setImage] = useState("");
  const [showBrand, setShowBrand] = useState(true);
  const [fontSize, setFontSize] = useState(62);
  const [imageOpacity, setImageOpacity] = useState(40);
  const [working, setWorking] = useState(false);
  const [proof, setProof] = useState<CardProof | null>(null);
  const [language, setLanguage] = useState<"en"|"ml"|"ta">("en");
  const ref = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const [previewWidth, setPreviewWidth] = useState(600);
  useEffect(() => {
    if (!previewRef.current) return;
    const observer = new ResizeObserver(entries => setPreviewWidth(Math.min(width, Math.max(1, entries[0].contentRect.width))));
    observer.observe(previewRef.current);
    return () => observer.disconnect();
  }, [width]);
  const current = themes[theme];
  const readImage = (file: File) => {
    if (!file.type.startsWith("image/") || file.size > 3 * 1024 * 1024) { notify("Choose an image smaller than 3 MB."); return; }
    const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === "string") setImage(reader.result); }; reader.readAsDataURL(file);
  };
  const fitAdvertisement = () => {
    const frame = ref.current?.querySelector<HTMLElement>("[data-ad-fit]");
    const content = frame?.firstElementChild;
    if (frame && content instanceof HTMLElement) fitCardContents(frame, content);
  };
  useLayoutEffect(() => { fitAdvertisement(); });
  useEffect(() => { void document.fonts.ready.then(fitAdvertisement); }, [language, title, subtitle, cta, eyebrow]);
  const exportImage = async (attach: boolean) => {
    if (!ref.current || (attach && !isBanner)) return;
    setWorking(true);
    try {
      await document.fonts.ready;
      fitAdvertisement();
      const canvas = await html2canvas(ref.current, {
        scale: 1, width, height, useCORS: true, backgroundColor: current.a, logging: false,
        onclone: (_doc, element) => {
          element.style.transform = "none";
          element.style.position = "relative";
          element.style.inset = "auto";
        }
      });
      const data = canvas.toDataURL("image/jpeg", 0.86);
      setProof({ url: data, alt: title, filename: `attappadi-ad-${width}x${height}.jpg`, useImage: attach ? () => {
        onUse(data, title);
        setProof(null);
        notify("Ad design added as an image slide. Save Ad Configurations Live to publish.");
      } : undefined });
    } catch (error) { console.error(error); notify("Unable to export this design. Try a locally uploaded background image."); }
    finally { setWorking(false); }
  };
  return <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-5">
    {proof && <CardExportProof proof={proof} close={() => setProof(null)} />}
    <div className="space-y-4 rounded-xl border bg-white p-4">
      <div className="flex items-center gap-2 text-[#282828] font-bold"><WandSparkles className="w-5 h-5" /> Ad Maker · {width} × {height}</div>
      <p className="text-xs text-slate-500">Download a branded portrait ad or switch to a wide banner for the homepage carousel.</p>
      <label className="block text-xs font-semibold">Format<select className="mt-1 block w-full rounded border p-2" value={format} onChange={e=>setFormat(e.target.value === "banner" ? "banner" : "card")}><option value="card">Portrait ad card · 1080 × 1350</option><option value="banner">Homepage carousel banner · 1200 × 400</option></select></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs font-semibold">Theme<select className="mt-1 w-full rounded border p-2" value={theme} onChange={e=>setTheme(Number(e.target.value))}>{themes.map((item,i)=><option key={item.name} value={i}>{item.name}</option>)}</select></label>
        <label className="text-xs font-semibold">Content language<select className="mt-1 w-full rounded border p-2" value={language} onChange={e=>setLanguage(e.target.value as any)}><option value="en">English</option><option value="ml">Malayalam</option><option value="ta">Tamil</option></select></label>
      </div>
      {([["Eyebrow / Label",eyebrow,setEyebrow],["Headline",title,setTitle],["Supporting text",subtitle,setSubtitle],["Call to action",cta,setCta]] as const).map(([label,value,setter])=><label key={label} className="block text-xs font-semibold">{label}<input lang={language} value={value} onChange={e=>setter(e.target.value)} className="mt-1 block w-full rounded border p-2" /></label>)}
      <label className="block text-xs font-semibold">Optional background photo<input type="file" accept="image/*" className="mt-1 block w-full text-xs" onChange={e=>e.target.files?.[0] && readImage(e.target.files[0])}/></label>
      {image && <button type="button" className="text-xs text-red-700 underline" onClick={()=>setImage("")}>Remove background image</button>}
      <label className="block text-xs font-semibold">Headline size: {fontSize}px<input type="range" min="34" max="88" value={fontSize} onChange={e=>setFontSize(Number(e.target.value))} className="block w-full" /></label>
      {image && <label className="block text-xs font-semibold">Background photo opacity: {imageOpacity}%<input type="range" min="10" max="85" value={imageOpacity} onChange={e=>setImageOpacity(Number(e.target.value))} className="block w-full" /></label>}
      <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={showBrand} onChange={e=>setShowBrand(e.target.checked)} /> Show Attappadi Online branding</label>
      <div className="grid grid-cols-2 gap-2"><button type="button" disabled={working} onClick={()=>exportImage(false)} className="flex items-center justify-center gap-2 rounded bg-slate-800 p-2.5 text-sm font-bold text-white disabled:opacity-50"><Download className="w-4 h-4"/> Preview &amp; save JPG</button>{isBanner && <button type="button" disabled={working} onClick={()=>exportImage(true)} className="flex items-center justify-center gap-2 rounded bg-blue-700 p-2.5 text-sm font-bold text-white disabled:opacity-50"><ImageIcon className="w-4 h-4"/> Preview for carousel</button>}</div>
    </div>
    <div className="min-w-0 space-y-2"><h4 className="font-bold text-[#282828]">Live advertisement preview</h4><div ref={previewRef} className="w-full overflow-hidden rounded-xl border bg-slate-100 p-2">
      <div style={{width:previewWidth,aspectRatio:`${width} / ${height}`,position:"relative"}}>
        <div ref={ref} lang={language} style={{width,height,position:"absolute",left:0,top:0,transform:`scale(${previewWidth / width})`,transformOrigin:"top left",background:`linear-gradient(115deg, ${current.a}, ${current.b})`,color:current.ink,overflow:"hidden",fontFamily:language==="ml" ? '"Anek Malayalam", sans-serif' : language==="ta" ? '"Anek Tamil", sans-serif' : '"Anek Latin", sans-serif'}} className="ad-maker-canvas">
          <div style={{position:"absolute",top:0,left:0,right:0,height:8,background:CARD_BRAND.accent,zIndex:2}} />
          {image && <img src={image} alt="" style={{position:"absolute",inset:0,width:"100%",objectFit:"cover",opacity:imageOpacity/100,height:isBanner?"100%":"52%"}} />}
          <div style={{position:"absolute",inset:0,background:isBanner && image ? "linear-gradient(90deg, rgba(0,0,0,.25), transparent 85%)" : "none"}}/>
          <div data-ad-fit style={{position:"absolute",inset:isBanner?"34px 55px":image?"54% 65px 128px":"15% 65px 128px",display:"flex",alignItems:"center"}}><div style={{width:"100%",flexShrink:0,display:"flex",flexDirection:"column",gap:10,overflowWrap:"anywhere"}}>
            <div style={{fontSize:20,fontWeight:800,letterSpacing:3,color:current.accent}}>{eyebrow}</div>
            <div style={{fontSize,fontWeight:900,lineHeight:1.1,maxWidth:1070,overflowWrap:"anywhere"}}>{title}</div>
            <div style={{fontSize:29,fontWeight:600,maxWidth:1030}}>{subtitle}</div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:12}}><span style={{background:current.accent,color:CARD_BRAND.ink,padding:"9px 18px",fontSize:20,fontWeight:900,borderRadius:7}}>{cta}</span>{showBrand && isBanner && <span style={{fontSize:22,fontWeight:800,fontStyle:"italic",fontFamily:CARD_BRAND.font,display:"flex",alignItems:"center",gap:8}}><img src={CARD_BRAND.mark} width={30} height={30} alt="" />{CARD_BRAND.name}</span>}</div>
          </div></div>
          {showBrand && !isBanner && <div style={{position:"absolute",left:65,right:65,bottom:48,paddingTop:20,borderTop:`2px solid ${CARD_BRAND.rule}`,display:"flex",alignItems:"center",gap:12,fontSize:36,fontWeight:800,fontStyle:"italic",fontFamily:CARD_BRAND.font}}><img src={CARD_BRAND.mark} width={48} height={48} alt="" />{CARD_BRAND.name}</div>}
        </div>
      </div>
    </div><p className="text-xs text-slate-500">Export size: {width} × {height} pixels. The final proof is the image you save.</p></div>
  </div>;
}
