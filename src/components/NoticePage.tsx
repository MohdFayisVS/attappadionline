import { useEffect, useState } from "react";
import { ArrowLeft, Share2 } from "lucide-react";
import type { NoticeItem } from "../types";
import type { ArticleLanguage } from "../utils/articleLinks";
import { noticePath } from "../utils/noticeLinks";
import ShareCardModal from "./ShareCardModal";

const copy = {
  ml: { back: "അറിയിപ്പുകളിലേക്ക്", notice: "അറിയിപ്പ്", caution: "ജാഗ്രത", attention: "ശ്രദ്ധിക്കുക", loading: "അറിയിപ്പ് തുറക്കുന്നു…", missing: "ഈ അറിയിപ്പ് ഇപ്പോൾ ലഭ്യമല്ല.", error: "അറിയിപ്പ് ലോഡ് ചെയ്യാനായില്ല.", share: "ഷെയർ കാർഡ്", attachment: "അറിയിപ്പിനൊപ്പമുള്ള ചിത്രം" },
  en: { back: "Back to Notices", notice: "Notice", caution: "Caution", attention: "Attention", loading: "Loading notice…", missing: "This notice is no longer available.", error: "Couldn’t load this notice.", share: "Share Card", attachment: "Notice attachment" },
  ta: { back: "அறிவிப்புகளுக்குத் திரும்புக", notice: "அறிவிப்பு", caution: "எச்சரிக்கை", attention: "கவனம்", loading: "அறிவிப்பு லோட் ஆகிறது…", missing: "இந்த அறிவிப்பு இப்போது கிடைக்கவில்லை.", error: "அறிவிப்பை லோட் செய்ய முடியவில்லை.", share: "ஷேர் கார்டு", attachment: "அறிவிப்புடன் இணைக்கப்பட்ட படம்" },
};
const labels = { ml: "മലയാളം", en: "English", ta: "தமிழ்" };
const languages = ["ml", "en", "ta"] as const;
type State = { kind: "loading" | "missing" | "error" } | { kind: "ready"; notice: NoticeItem };

export default function NoticePage({ id, language }: { id: string; language: ArticleLanguage }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [showCard, setShowCard] = useState(false);
  const t = copy[language];
  const n = state.kind === "ready" ? state.notice : null;
  const title = n ? (language === "ml" ? n.titleMl : language === "ta" ? n.titleTa : n.titleEn) || n.titleEn || n.titleMl || n.titleTa || "" : "";
  const content = n ? (language === "ml" ? n.contentMl : language === "ta" ? n.contentTa : n.contentEn) || n.contentEn || n.contentMl || n.contentTa || "" : "";

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/notices", { signal: ctrl.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Notice request failed");
        const items: NoticeItem[] = await response.json();
        if (!Array.isArray(items)) throw new Error("Invalid notice response");
        const notice = items.find(item => item && item.id === id && item.active !== false);
        if (!ctrl.signal.aborted) setState(notice ? { kind: "ready", notice } : { kind: "missing" });
      })
      .catch(() => { if (!ctrl.signal.aborted) setState({ kind: "error" }); });
    return () => ctrl.abort();
  }, [id]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = title ? `${title} | Attappadi Online` : `${t.notice} | Attappadi Online`;
  }, [language, title, t.notice]);

  const date = n?.date ? new Date(n.date) : null;
  const formattedDate = date && Number.isFinite(date.getTime())
    ? date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })
    : "";
  const badge = n?.type === "attention" ? t.attention : n?.type === "caution" ? t.caution : t.notice;

  return (
    <div className="min-h-screen bg-[#f4f6f2] text-[#202020]">
      <header className="border-t-4 border-[#90c54c] border-b border-[#dce7d8] bg-white">
        <div className="mx-auto max-w-4xl px-5 py-4 sm:px-8 flex flex-wrap items-center justify-between gap-4">
          <a href="/" lang="en" aria-label="Attappadi Online home" className="inline-flex items-center gap-2.5">
            <img src="/attappadi-mark.svg" alt="" className="h-9 w-9" />
            <span className="ao-brand-wordmark text-2xl font-extrabold">attappadi <span className="text-[#315d37]">online</span></span>
          </a>
          <nav aria-label="Content language" className="flex flex-wrap gap-1.5">
            {languages.map(l => <a key={l} href={noticePath(id, l)} lang={l} aria-current={l === language ? "page" : undefined}
              className={`rounded-md px-2.5 py-1 text-sm font-semibold ${l === language ? "bg-[#dce7d8] text-[#27512b]" : "text-[#404940] hover:bg-[#eef3ed]"}`}>{labels[l]}</a>)}
          </nav>
        </div>
      </header>
      <main id="main-content" lang={language} className="ao-localized-content mx-auto max-w-4xl px-5 py-7 sm:px-8 sm:py-10">
        <a href={`/notices/${language}`} className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-[#315d37] hover:underline"><ArrowLeft aria-hidden="true" className="h-4 w-4" />{t.back}</a>
        {n ? (
          <article className="min-w-0 rounded-2xl border border-[#dce7d8] bg-white p-5 sm:p-9">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <span className={`font-extrabold ${n.severity === "high" ? "text-rose-800" : "text-[#315d37]"}`}>{badge}</span>
              {formattedDate && <time dateTime={n.date} className="font-anek-english text-[#565e56]">{formattedDate}</time>}
            </div>
            <h1 className="mt-3 break-words text-3xl leading-tight font-extrabold sm:text-5xl">{title}</h1>
            <p className="mt-6 whitespace-pre-wrap break-words text-lg leading-relaxed text-[#303830] sm:text-xl">{content}</p>
            {n.image && <img className="mt-6 mx-auto max-h-[72vh] max-w-full rounded-xl object-contain" src={n.image} alt={`${t.attachment}: ${title}`} referrerPolicy="no-referrer" />}
            <div className="mt-8 border-t border-[#dce7d8] pt-5">
              <button type="button" className="inline-flex items-center gap-2 rounded-lg bg-[#dce7d8] px-4 py-2 font-bold text-[#27512b] hover:bg-[#c9ddb9]" onClick={() => setShowCard(true)}><Share2 aria-hidden="true" className="h-4 w-4" />{t.share}</button>
            </div>
          </article>
        ) : <p role="status" className="rounded-xl bg-white p-5 text-lg">{state.kind === "loading" ? t.loading : state.kind === "missing" ? t.missing : t.error}</p>}
      </main>
      {n && <ShareCardModal data={n} isOpen={showCard} lang={language} onClose={() => setShowCard(false)} />}
    </div>
  );
}
