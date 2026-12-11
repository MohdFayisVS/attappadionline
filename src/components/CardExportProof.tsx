import { useEffect, useId, useRef } from "react";

export interface CardProof {
  url: string;
  filename: string;
  alt: string;
  shareImage?: () => void;
  useImage?: () => void;
}

/** The actual encoded image is both the proof and the downloadable file. */
export default function CardExportProof({ proof, close }: { proof: CardProof; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} aria-labelledby={heading} onCancel={e => { e.preventDefault(); close(); }}
    className="m-auto max-h-[92dvh] w-[min(94vw,44rem)] overflow-y-auto rounded-xl bg-slate-950 p-4 text-white backdrop:bg-slate-950/80">
    <div className="mb-3 flex items-center justify-between gap-3">
      <h3 id={heading} className="font-bold">Card output preview</h3>
      <button autoFocus type="button" onClick={close} aria-label="Close card output preview" className="rounded bg-slate-800 px-3 py-2">Close</button>
    </div>
    <img src={proof.url} alt={proof.alt} className="mx-auto h-auto max-h-[68dvh] w-auto max-w-full object-contain" />
    <div className="mt-4 flex flex-wrap justify-end gap-2">
      {proof.shareImage && <button type="button" onClick={proof.shareImage} className="rounded bg-sky-700 px-4 py-2 font-bold">Share card</button>}
      {proof.useImage && <button type="button" onClick={proof.useImage} className="rounded bg-sky-700 px-4 py-2 font-bold">Add to carousel</button>}
      <a href={proof.url} download={proof.filename} className="rounded bg-[#ffe500] px-4 py-2 font-bold text-slate-950">Save image</a>
    </div>
  </dialog>;
}
