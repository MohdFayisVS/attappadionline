import {useEffect,useRef,useState} from "react";
import {ArrowUpRight,MessageCircle,RefreshCw,Trash2} from "lucide-react";
import type {NewsPost} from "../types";
import {adminFetch} from "../services/adminAuth";
import {commentDate,type AdminNewsComment,type CommentPage} from "../utils/newsComments";

export default function AdminNewsComments({newsList,refreshKey=0}:{newsList:NewsPost[];refreshKey?:number}) {
  const [articleId,setArticleId]=useState("");
  const [comments,setComments]=useState<AdminNewsComment[]>([]);
  const [cursor,setCursor]=useState<string|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const [deleting,setDeleting]=useState<string|null>(null);
  const request=useRef<AbortController|null>(null);

  async function load(more=false){
    request.current?.abort();
    const controller=new AbortController();request.current=controller;
    setLoading(true);setError("");
    const params=new URLSearchParams();
    if(articleId)params.set("articleId",articleId);
    if(more&&cursor)params.set("cursor",cursor);
    try{
      const response=await adminFetch("/api/admin/news-comments?"+params,{signal:controller.signal,cache:"no-store"});
      if(!response.ok)throw new Error(response.status===401?"Your admin session has expired. Sign in again.":"Unable to load comments.");
      const data:CommentPage<AdminNewsComment>=await response.json();
      if(controller.signal.aborted)return;
      setComments(prev=>more?[...new Map([...prev,...data.comments].map(c=>[c.id,c])).values()]:data.comments);
      setCursor(data.nextCursor);
    }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:"Unable to load comments.")}
    finally{if(!controller.signal.aborted)setLoading(false)}
  }
  useEffect(()=>{
    setComments([]);setCursor(null);setMessage("");
    void load();
    return ()=>request.current?.abort();
  },[articleId,refreshKey]);

  async function remove(comment:AdminNewsComment){
    if(deleting||!window.confirm("Delete this comment permanently?"))return;
    setDeleting(comment.id);setError("");setMessage("");
    try{
      const response=await adminFetch("/api/admin/news-comments/"+encodeURIComponent(comment.id),{method:"DELETE"});
      if(!response.ok&&response.status!==404)throw new Error("Unable to delete comment.");
      setComments(prev=>prev.filter(c=>c.id!==comment.id));
      setMessage("Comment removed from the public article.");
    }catch(e){setError(e instanceof Error?e.message:"Unable to delete comment.")}
    finally{setDeleting(null)}
  }

  return <section className="min-w-0 space-y-4">
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3"><div className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#202020] text-[#b4ed23]"><MessageCircle size={23}/></div><div><h3 className="text-xl font-extrabold text-[#202020]">Reader comments</h3><p className="text-sm text-slate-600">Comments publish immediately. Delete spam or inappropriate comments here.</p></div></div>
        <button onClick={()=>void load()} disabled={loading||!!deleting} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-bold disabled:opacity-50"><RefreshCw size={16}/>Refresh</button>
      </div>
      <label className="mt-5 block text-sm font-bold text-[#202020]">Filter by article
        <select className="mt-1.5 block min-h-11 w-full min-w-0 max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal" value={articleId} onChange={e=>setArticleId(e.target.value)} disabled={!!deleting}>
          <option value="">All articles</option>
          {[...newsList].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).map(news=><option key={news.id} value={news.id}>{news.titleEn||news.titleMl}</option>)}
        </select>
      </label>
      <p className="mt-2 text-xs text-slate-500">Showing the newest comments first, across Malayalam, English and Tamil.</p>
    </div>
    {error&&<p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p>}
    {message&&<p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm font-semibold text-green-800">{message}</p>}
    {loading&&comments.length===0?<p role="status" className="rounded-xl bg-white p-5 text-sm text-slate-500">Loading comments…</p>:!error&&comments.length===0?<p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">No reader comments yet.</p>:null}
    {comments.map(comment=><article key={comment.id} className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2">
        <div className="min-w-0 flex-1 break-words">
          {comment.articleExists?<a href={"/news/en/"+encodeURIComponent(comment.articleId)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-bold text-[#202020] hover:underline">{comment.articleTitleEn||comment.articleTitleMl||comment.articleId}<ArrowUpRight className="shrink-0" size={15}/></a>:<span className="text-sm text-slate-500">Removed article ({comment.articleId})</span>}
          <p className="mt-1 text-xs text-slate-500">{commentDate(comment.publishedAt,"en")}</p>
        </div>
        <button onClick={()=>void remove(comment)} disabled={!!deleting||loading} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50" aria-label={"Delete comment by "+comment.authorName}><Trash2 size={15}/>{deleting===comment.id?"Deleting…":"Delete"}</button>
      </div>
      <p dir="auto" className="mt-3 break-words text-sm font-bold text-[#202020]">{comment.authorName}</p>
      <p dir="auto" className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#202020]">{comment.text}</p>
    </article>)}
    {cursor&&<button type="button" onClick={()=>void load(true)} disabled={loading||!!deleting} className="min-h-11 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm font-bold disabled:opacity-50">{loading?"Loading…":"Load more comments"}</button>}
  </section>;
}
