import { useEffect, useRef, useState, type FormEvent } from "react";
import { MessageCircle, RefreshCw, Send, UserRound } from "lucide-react";
import type { ArticleLanguage } from "../utils/articleLinks";
import { COMMENT_NAME_MAX, COMMENT_TEXT_MAX, commentDate, type CommentPage, type NewsComment } from "../utils/newsComments";

const labels = {
  en: {
    title:"Comments", subtitle:"Join the conversation", name:"Display name", namePlaceholder:"Your name",
    comment:"Your comment", placeholder:"Share your thoughts…", post:"Post comment", posting:"Posting…",
    publicNote:"Your name and comment will be public. Be respectful and avoid spam or personal information.",
    loading:"Loading comments…", empty:"No comments yet. Be the first to comment.", refresh:"Refresh",
    older:"Load more comments", loadFailed:"Couldn't load comments. Try again.",
    posted:"Your comment is published.", invalid:"Please enter a name and comment.",
    failed:"Couldn't post your comment. Please try again.", limited:"Too many comments. Please try again later.",
  },
  ml: {
    title:"കമന്റുകൾ", subtitle:"നിങ്ങളുടെ അഭിപ്രായം പങ്കുവയ്ക്കാം", name:"പേര്", namePlaceholder:"നിങ്ങളുടെ പേര്",
    comment:"കമന്റ്", placeholder:"നിങ്ങളുടെ അഭിപ്രായം എഴുതൂ…", post:"കമന്റ് പോസ്റ്റ് ചെയ്യുക", posting:"പോസ്റ്റ് ചെയ്യുന്നു…",
    publicNote:"പേരും കമന്റും എല്ലാവർക്കും കാണാം. മാന്യമായ ഭാഷ ഉപയോഗിക്കുക. സ്പാം, സ്വകാര്യ വിവരങ്ങൾ എന്നിവ ഒഴിവാക്കുക.",
    loading:"കമന്റുകൾ ലോഡ് ചെയ്യുന്നു…", empty:"ഇതുവരെ കമന്റുകളില്ല. ആദ്യത്തെ കമന്റ് നിങ്ങളുടേതാകട്ടെ.", refresh:"റിഫ്രഷ്",
    older:"കൂടുതൽ കമന്റുകൾ", loadFailed:"കമന്റുകൾ ലോഡ് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കുക.",
    posted:"നിങ്ങളുടെ കമന്റ് പ്രസിദ്ധീകരിച്ചു.", invalid:"പേരും കമന്റും നൽകുക.",
    failed:"കമന്റ് പോസ്റ്റ് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കുക.", limited:"കൂടുതൽ കമന്റുകൾ നൽകി. കുറച്ചു കഴിഞ്ഞ് ശ്രമിക്കുക.",
  },
  ta: {
    title:"கருத்துகள்", subtitle:"உங்கள் கருத்தைப் பகிருங்கள்", name:"பெயர்", namePlaceholder:"உங்கள் பெயர்",
    comment:"உங்கள் கருத்து", placeholder:"உங்கள் கருத்தை எழுதுங்கள்…", post:"கருத்தைப் பதிவிடுங்கள்", posting:"பதிவிடப்படுகிறது…",
    publicNote:"பெயரும் கருத்தும் அனைவருக்கும் தெரியும். மரியாதையுடன் எழுதுங்கள். ஸ்பேம் மற்றும் தனிப்பட்ட தகவல்களைத் தவிர்க்கவும்.",
    loading:"கருத்துகள் ஏற்றப்படுகின்றன…", empty:"இதுவரை கருத்துகள் இல்லை. முதல் கருத்தை நீங்கள் பதிவிடுங்கள்.", refresh:"Refresh",
    older:"மேலும் கருத்துகள்", loadFailed:"கருத்துகளை ஏற்ற முடியவில்லை. மீண்டும் முயலுங்கள்.",
    posted:"உங்கள் கருத்து பதிவிடப்பட்டது.", invalid:"பெயரையும் கருத்தையும் உள்ளிடுங்கள்.",
    failed:"கருத்தைப் பதிவிட முடியவில்லை. மீண்டும் முயலுங்கள்.", limited:"அதிக கருத்துகளைப் பதிவிட்டுள்ளீர்கள். சிறிது நேரம் கழித்து முயலுங்கள்.",
  },
} as const;
type Status = "posted" | "invalid" | "failed" | "limited" | null;

function originalFont(text: string) {
  return /[\u0d00-\u0d7f]/.test(text) ? "font-anek-malayalam" :
    /[\u0b80-\u0bff]/.test(text) ? "font-anek-tamil" : "font-anek-english";
}
function mergeComments(previous: NewsComment[], next: NewsComment[]) {
  return [...new Map([...previous,...next].map(comment => [comment.id,comment])).values()];
}

export default function ArticleComments({ articleId,lang }: {articleId:string;lang:ArticleLanguage}) {
  const t=labels[lang];
  const [comments,setComments]=useState<NewsComment[]>([]);
  const [cursor,setCursor]=useState<string|null>(null);
  const [loading,setLoading]=useState(true);
  const [loadError,setLoadError]=useState(false);
  const [name,setName]=useState("");
  const [text,setText]=useState("");
  const [website,setWebsite]=useState("");
  const [sending,setSending]=useState(false);
  const [status,setStatus]=useState<Status>(null);
  const pending=useRef<AbortController|null>(null);
  const submission=useRef<AbortController|null>(null);
  const endpoint="/api/news/"+encodeURIComponent(articleId)+"/comments";

  async function load(more=false) {
    pending.current?.abort();
    const controller=new AbortController();
    pending.current=controller;
    setLoading(true);setLoadError(false);
    try {
      const response=await fetch(endpoint+(more&&cursor?"?cursor="+encodeURIComponent(cursor):""),{signal:controller.signal,cache:"no-store"});
      if(!response.ok)throw new Error("Comments unavailable");
      const data:CommentPage=await response.json();
      if(controller.signal.aborted)return;
      setComments(prev=>more?mergeComments(prev,data.comments):data.comments);
      setCursor(data.nextCursor);
    }catch{
      if(!controller.signal.aborted)setLoadError(true);
    }finally{
      if(!controller.signal.aborted)setLoading(false);
    }
  }
  useEffect(()=>{
    void load();
    return ()=>{pending.current?.abort();submission.current?.abort()};
  },[articleId]);

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(sending || loading)return;
    if(!name.trim()||!text.trim()||name.trim().length>COMMENT_NAME_MAX||text.trim().length>COMMENT_TEXT_MAX){setStatus("invalid");return;}
    setSending(true);setStatus(null);
    const controller=new AbortController();
    submission.current=controller;
    try {
      const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({authorName:name,text,website}),signal:controller.signal});
      if(!response.ok){setStatus(response.status===429?"limited":response.status===400?"invalid":"failed");return;}
      const comment:NewsComment=await response.json();
      if(controller.signal.aborted)return;
      setComments(prev=>mergeComments([comment],prev));
      setText("");setWebsite("");setStatus("posted");
    }catch{
      if(!controller.signal.aborted)setStatus("failed");
    }finally{
      if(!controller.signal.aborted)setSending(false);
    }
  }

  return <section id="comments" aria-labelledby="comments-heading" className="mt-9 border-t-4 border-[#9bd349] pt-5">
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#202020] text-[#b4ed23]"><MessageCircle aria-hidden="true" size={23}/></div>
        <div><h2 id="comments-heading" className="text-2xl font-extrabold leading-tight text-[#202020]">{t.title}</h2><p className="text-sm text-slate-600">{t.subtitle}</p></div>
      </div>
      <button type="button" onClick={()=>void load()} disabled={loading||sending} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold hover:bg-slate-50 disabled:opacity-50" aria-label={t.refresh}><RefreshCw size={15} aria-hidden="true"/>{t.refresh}</button>
    </div>
    <form onSubmit={submit} className="relative mb-5 space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <label className="block text-sm font-bold text-[#202020]">{t.name}
        <input name="authorName" value={name} onChange={e=>setName(e.target.value)} required maxLength={COMMENT_NAME_MAX} autoComplete="nickname" placeholder={t.namePlaceholder} className="mt-1.5 block min-h-11 w-full rounded-lg border border-slate-300 bg-[#fcfcfb] px-3 text-base font-normal focus:outline-2 focus:outline-[#7cad39]" />
      </label>
      <label className="block text-sm font-bold text-[#202020]">{t.comment}
        <textarea name="comment" value={text} onChange={e=>setText(e.target.value)} required rows={4} maxLength={COMMENT_TEXT_MAX} placeholder={t.placeholder} className="mt-1.5 block w-full resize-y rounded-lg border border-slate-300 bg-[#fcfcfb] p-3 text-base font-normal leading-relaxed focus:outline-2 focus:outline-[#7cad39]"/>
      </label>
      <div aria-hidden="true" className="absolute left-[-9999px] top-0 h-px w-px overflow-hidden"><label>Website<input name="website" value={website} onChange={e=>setWebsite(e.target.value)} autoComplete="off" tabIndex={-1}/></label></div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 text-xs leading-relaxed text-slate-600">{t.publicNote} <span className="block tabular-nums">{text.length}/{COMMENT_TEXT_MAX}</span></div>
        <button type="submit" disabled={sending||loading||!name.trim()||!text.trim()} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#ffe500] px-5 py-2.5 font-bold text-[#202020] hover:bg-[#f4d900] disabled:opacity-50"><Send size={17} aria-hidden="true"/>{sending?t.posting:t.post}</button>
      </div>
      {status && <p role={status==="posted"?"status":"alert"} className={status==="posted"?"text-sm font-semibold text-green-800":"text-sm font-semibold text-red-700"}>{t[status]}</p>}
    </form>
    {loading&&comments.length===0?<p role="status" className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">{t.loading}</p>:
      loadError&&comments.length===0?<p role="alert" className="rounded-lg border border-red-200 bg-white p-4 text-sm text-red-700">{t.loadFailed}</p>:
      comments.length===0?<p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">{t.empty}</p>:null}
    {comments.length>0&&<ul className="space-y-3" aria-label={t.title}>
      {comments.map(comment=><li key={comment.id} className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex min-w-0 items-start gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e7f2d4] text-[#202020]"><UserRound size={18} aria-hidden="true"/></div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1"><p className={"break-words font-bold text-[#202020] "+originalFont(comment.authorName)} dir="auto">{comment.authorName}</p><time className="text-xs text-slate-500" dateTime={comment.publishedAt}>{commentDate(comment.publishedAt,lang)}</time></div>
            <p dir="auto" className={"mt-1.5 whitespace-pre-wrap break-words text-base leading-relaxed text-[#202020] "+originalFont(comment.text)}>{comment.text}</p>
          </div>
        </div>
      </li>)}
    </ul>}
    {loadError&&comments.length>0&&<p role="alert" className="mt-2 text-sm text-red-700">{t.loadFailed}</p>}
    {cursor&&<button type="button" disabled={loading||sending} onClick={()=>void load(true)} className="mt-3 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold hover:bg-slate-50 disabled:opacity-50">{loading?t.loading:t.older}</button>}
  </section>;
}
