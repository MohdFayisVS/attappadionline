import { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Share2, X } from "lucide-react";
import { busCardFilename, renderBusShareCards, type BusCardData } from "../utils/busShareCard";

type ExportPage = { blob: Blob; url: string; filename: string };
// PNG files are already compressed: use a standard stored ZIP for a single
// download even when a full schedule needs multiple image pages.
async function zipCards(pages: ExportPage[]): Promise<Blob> {
  const encoder=new TextEncoder(),chunks:BlobPart[]=[],directory:BlobPart[]=[];
  let offset=0,directoryBytes=0;
  const crc32=(bytes:Uint8Array)=>{let crc=0xffffffff;for(const byte of bytes){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;};
  for(const p of pages){
    const name=encoder.encode(p.filename),data=await p.blob.arrayBuffer(),crc=crc32(new Uint8Array(data)),size=data.byteLength;
    const local=new ArrayBuffer(30),l=new DataView(local);
    l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);l.setUint32(14,crc,true);l.setUint32(18,size,true);l.setUint32(22,size,true);l.setUint16(26,name.length,true);
    chunks.push(local,name,data);
    const central=new ArrayBuffer(46),c=new DataView(central);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint32(16,crc,true);c.setUint32(20,size,true);c.setUint32(24,size,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true);
    directory.push(central,name);directoryBytes+=46+name.length;offset+=30+name.length+size;
  }
  const end=new ArrayBuffer(22),e=new DataView(end);e.setUint32(0,0x06054b50,true);e.setUint16(8,pages.length,true);e.setUint16(10,pages.length,true);e.setUint32(12,directoryBytes,true);e.setUint32(16,offset,true);
  return new Blob([...chunks,...directory,end],{type:"application/zip"});
}
export default function BusTimetableCardModal({ data, close }: { data: BusCardData; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [pages,setPages] = useState<ExportPage[]>([]);
  const [page,setPage] = useState(0);
  const [error,setError] = useState("");
  useEffect(()=>{dialog.current?.showModal();},[]);
  useEffect(()=>{
    let cancelled=false;
    let urls:string[]=[];
    renderBusShareCards(data).then(blobs=>{
      if(cancelled)return;
      const output=blobs.map((blob,i)=>({blob,url:URL.createObjectURL(blob),filename:busCardFilename(data,i,blobs.length)}));
      urls=output.map(item=>item.url);setPages(output);setPage(0);
    }).catch(err=>{if(!cancelled)setError(err instanceof Error?err.message:"Unable to create bus card.");});
    return ()=>{cancelled=true;urls.forEach(url=>URL.revokeObjectURL(url));};
  },[data]);
  const current=pages[page];
  const save=(item:ExportPage)=>{
    const link=document.createElement("a");link.href=item.url;link.download=item.filename;link.click();
  };
  const downloadAll=async()=>{
    try{
      const blob=await zipCards(pages),url=URL.createObjectURL(blob);
      const link=document.createElement("a");link.href=url;link.download=`${data.filename}.zip`;link.click();
      window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch(err){setError("Unable to create the archive. Download the image pages individually.");}
  };
  const share=async()=>{
    if(!current)return;
    const file=new File([current.blob], current.filename,{type:"image/png"});
    try {
      if(navigator.share && navigator.canShare?.({files:[file]})) await navigator.share({files:[file],title:data.title});
      else save(current);
    }catch(err){if((err as Error).name!=="AbortError")setError("Unable to share directly. Use Download card to save the image.");}
  };
  return <dialog ref={dialog} aria-labelledby={titleId} onCancel={event=>{event.preventDefault();close();}}
    className="m-auto max-h-[92dvh] w-[min(94vw,42rem)] overflow-y-auto rounded-2xl border border-[#303030]/15 bg-white p-4 text-[#303030] shadow-2xl backdrop:bg-[#202020]/75 sm:p-5">
    <div className="flex items-center justify-between gap-3">
      <h3 id={titleId} lang="en" className="font-anek-english text-lg font-black">{data.kind==="bus"?"ALL TRIPS · CARD PREVIEW":"BUS CARD PREVIEW"}</h3>
      <button autoFocus type="button" aria-label="Close bus card preview" onClick={close} className="grid size-10 place-items-center rounded-lg bg-slate-100 hover:bg-slate-200"><X className="size-5"/></button>
    </div>
    {error && <p role="alert" className="mt-3 rounded-lg bg-amber-50 p-3 text-sm">{error}</p>}
    {!current && !error && <p role="status" className="py-12 text-center">Preparing bus timetable card…</p>}
    {current && <>
      <p className="mt-2 text-xs text-slate-600" lang="en">The downloaded image is exactly the card shown below. All times are in IST.</p>
      <div className={data.kind==="bus"?"mt-3 max-h-[60dvh] overflow-y-auto rounded-md border border-slate-200":"mt-3"}>
        <img className={data.kind==="bus"?"block h-auto w-full":"mx-auto block h-auto max-h-[62dvh] w-auto max-w-full rounded-md border border-slate-200 object-contain"} src={current.url} alt={`${data.title}, timetable card ${page+1} of ${pages.length}`} width={1080}/>
      </div>
      {pages.length>1 && <div className="mt-3 flex items-center justify-center gap-3" lang="en">
        <button type="button" disabled={page===0} aria-label="Previous timetable card" className="grid size-10 place-items-center rounded-lg border disabled:opacity-40" onClick={()=>setPage(p=>p-1)}><ChevronLeft/></button>
        <span className="font-bold">Card {page+1} of {pages.length}</span>
        <button type="button" disabled={page===pages.length-1} aria-label="Next timetable card" className="grid size-10 place-items-center rounded-lg border disabled:opacity-40" onClick={()=>setPage(p=>p+1)}><ChevronRight/></button>
      </div>}
      <div className="mt-4 grid grid-cols-2 gap-2" lang="en">
        <button type="button" onClick={()=>void share()} className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#303030] px-3 py-2 font-bold text-white"><Share2 className="size-4"/> Share card</button>
        <a href={current.url} download={current.filename} className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#ffe500] px-3 py-2 font-bold text-[#202020]"><Download className="size-4"/> {data.kind==="bus"&&pages.length===1?"Download all trips":"Download card"}</a>
      </div>
      {pages.length>1 && <button type="button" onClick={()=>void downloadAll()} className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#303030]/20 bg-[#e4efce] px-3 py-2 font-bold text-[#303030]"><Download className="size-4"/> Download all cards (ZIP)</button>}
    </>}
  </dialog>;
}
