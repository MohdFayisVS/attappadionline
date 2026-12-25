import { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Share2, X } from "lucide-react";
import { busCardFilename, renderBusShareCards, type BusCardData } from "../utils/busShareCard";

type ExportPage = { blob: Blob; url: string; filename: string };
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
      <h3 id={titleId} lang="en" className="font-anek-english text-lg font-black">BUS CARD PREVIEW</h3>
      <button autoFocus type="button" aria-label="Close bus card preview" onClick={close} className="grid size-10 place-items-center rounded-lg bg-slate-100 hover:bg-slate-200"><X className="size-5"/></button>
    </div>
    {error && <p role="alert" className="mt-3 rounded-lg bg-amber-50 p-3 text-sm">{error}</p>}
    {!current && !error && <p role="status" className="py-12 text-center">Preparing bus timetable card…</p>}
    {current && <>
      <p className="mt-2 text-xs text-slate-600" lang="en">The downloaded image is exactly the card shown below. All times are in IST.</p>
      <img className="mx-auto mt-3 block h-auto max-h-[62dvh] w-auto max-w-full rounded-md border border-slate-200 object-contain" src={current.url} alt={`${data.title}, timetable card ${page+1} of ${pages.length}`} width={1080} height={1350}/>
      {pages.length>1 && <div className="mt-3 flex items-center justify-center gap-3" lang="en">
        <button type="button" disabled={page===0} aria-label="Previous timetable card" className="grid size-10 place-items-center rounded-lg border disabled:opacity-40" onClick={()=>setPage(p=>p-1)}><ChevronLeft/></button>
        <span className="font-bold">Card {page+1} of {pages.length}</span>
        <button type="button" disabled={page===pages.length-1} aria-label="Next timetable card" className="grid size-10 place-items-center rounded-lg border disabled:opacity-40" onClick={()=>setPage(p=>p+1)}><ChevronRight/></button>
      </div>}
      <div className="mt-4 grid grid-cols-2 gap-2" lang="en">
        <button type="button" onClick={()=>void share()} className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#303030] px-3 py-2 font-bold text-white"><Share2 className="size-4"/> Share card</button>
        <a href={current.url} download={current.filename} className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#ffe500] px-3 py-2 font-bold text-[#202020]"><Download className="size-4"/> Download card</a>
      </div>
    </>}
  </dialog>;
}
