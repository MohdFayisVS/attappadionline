import { AlertTriangle, ArrowRight, Bell, IdCard, Megaphone, RefreshCw } from "lucide-react";
import type { NoticeItem } from "../types";
import { noticePath } from "../utils/noticeLinks";

const copy = {
  en: { refresh: "Refresh notices", share: "Share card", empty: "No active notices or alerts.", loading: "Loading notices…", error: "Couldn’t refresh notices. Try again.", read: "Read notice", caution: "Caution", attention: "Attention", notice: "Notice" },
  ml: { refresh: "അറിയിപ്പുകൾ പുതുക്കുക", share: "ഷെയർ കാർഡ്", empty: "നിലവിൽ അറിയിപ്പുകളോ മുന്നറിയിപ്പുകളോ ഇല്ല.", loading: "അറിയിപ്പുകൾ ലഭ്യമാക്കുന്നു…", error: "അറിയിപ്പുകൾ പുതുക്കാനായില്ല. വീണ്ടും ശ്രമിക്കുക.", read: "അറിയിപ്പ് വായിക്കുക", caution: "ജാഗ്രത", attention: "ശ്രദ്ധിക്കുക", notice: "അറിയിപ്പ്" },
  ta: { refresh: "அறிவிப்புகளைப் புதுப்பிக்கவும்", share: "பகிர்வு அட்டை", empty: "தற்போது அறிவிப்புகள் அல்லது எச்சரிக்கைகள் இல்லை.", loading: "அறிவிப்புகள் ஏற்றப்படுகின்றன…", error: "அறிவிப்புகளைப் புதுப்பிக்க முடியவில்லை. மீண்டும் முயலவும்.", read: "அறிவிப்பைப் படிக்க", caution: "எச்சரிக்கை", attention: "கவனம்", notice: "அறிவிப்பு" },
};

type Props = {
  lang: keyof typeof copy;
  notices: NoticeItem[];
  status: "loading" | "ready" | "error";
  onRefresh: () => void;
  onDownloadCard?: (notice: NoticeItem) => void;
};

export default function NoticesWidget({ lang, notices, status, onRefresh, onDownloadCard }: Props) {
  const t = copy[lang];
  const noticeText = (notice: NoticeItem, field: "title" | "content") => {
    const keys = lang === "ta" ? ["Ta", "En", "Ml"] as const : lang === "ml" ? ["Ml", "En", "Ta"] as const : ["En", "Ml", "Ta"] as const;
    return keys.map(key => notice[`${field}${key}`]).find(value => typeof value === "string" && value.trim()) || "";
  };

  return (
    <section id="notices-and-alerts" aria-labelledby="notices-heading" className="min-w-0 scroll-mt-5 overflow-hidden rounded-2xl border border-[#dce7d8] bg-[#f4f6f2] shadow-sm lg:col-span-12">
      <div className="flex items-center justify-between gap-3 border-t-4 border-[#90c54c] bg-[#27512b] px-4 py-2.5 text-white sm:px-6">
        <h2 id="notices-heading" lang="en" className="ao-fixed-ui flex items-center gap-2.5 text-lg leading-tight font-extrabold tracking-wide sm:text-2xl">
          <Megaphone aria-hidden="true" className="h-5 w-5 shrink-0 text-[#d1ecad] sm:h-6 sm:w-6" />
          NOTICES &amp; ALERTS
        </h2>
        <button type="button" onClick={onRefresh} disabled={status === "loading"} aria-label={t.refresh} title={t.refresh} className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-lg border border-white/30 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white disabled:cursor-default">
          <RefreshCw aria-hidden="true" className={`h-4 w-4 ${status === "loading" ? "motion-safe:animate-spin" : ""}`} />
        </button>
      </div>
      <div lang={lang} className="ao-localized-content p-3 sm:p-5">
        {status === "error" && <p role="status" className="px-2 pb-2 text-base text-amber-900">{t.error}</p>}
        {notices.length === 0 ? (
          status !== "error" && <p role="status" className="px-2 py-1 text-base text-[#465447]">{status === "loading" ? t.loading : t.empty}</p>
        ) : (
          <ul className={`grid gap-3 ${notices.length > 1 ? "lg:grid-cols-2" : ""}`}>
            {notices.map(notice => {
              const high = notice.severity === "high";
              const caution = notice.type === "caution";
              const attention = notice.type === "attention";
              const tone = high ? "bg-rose-100 text-rose-900" : caution || attention ? "bg-amber-100 text-amber-950" : "bg-[#e8f1e4] text-[#27512b]";
              const Icon = high || caution ? AlertTriangle : attention ? Bell : Megaphone;
              const date = notice.date ? new Date(notice.date) : null;
              const formattedDate = date && Number.isFinite(date.getTime())
                ? date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })
                : "";
              return (
                <li key={notice.id} className="flex min-w-0 flex-col gap-2 rounded-xl border border-[#dce7d8] bg-white p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-bold ${tone}`}>
                      <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                      {caution ? t.caution : attention ? t.attention : t.notice}
                    </span>
                    {formattedDate && <time lang="en" dateTime={notice.date} className="ao-fixed-ui text-sm text-[#465447]">{formattedDate}</time>}
                  </div>
                  <div className="flex min-w-0 items-start gap-3 sm:gap-5">
                    <div className="min-w-0 flex-1 space-y-2">
                      <h3 className="text-xl leading-snug font-extrabold text-[#202620] [overflow-wrap:anywhere] sm:text-2xl">
                        <a className="rounded-sm hover:text-[#27512b] hover:underline focus-visible:outline-2 focus-visible:outline-[#27512b]" href={noticePath(notice.id, lang)}>
                          {noticeText(notice, "title")}
                        </a>
                      </h3>
                      <p className="line-clamp-3 whitespace-pre-line text-base leading-relaxed text-[#394439] [overflow-wrap:anywhere] sm:text-lg">{noticeText(notice, "content")}</p>
                    </div>
                    {notice.image && (
                      <img src={notice.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-12 w-12 shrink-0 rounded-lg border border-[#dce7d8] bg-[#f4f6f2] object-cover sm:h-16 sm:w-16" />
                    )}
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-base font-bold text-[#27512b]">
                    <a href={noticePath(notice.id, lang)} className="inline-flex min-h-11 items-center gap-1.5 rounded-md hover:underline focus-visible:outline-2">
                      {t.read}<ArrowRight aria-hidden="true" className="h-4 w-4" />
                    </a>
                    {onDownloadCard && (
                      <button type="button" onClick={() => onDownloadCard(notice)} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[#edf3e9] px-3 hover:bg-[#dce7d8] focus-visible:outline-2">
                        <IdCard aria-hidden="true" className="h-4 w-4" />
                        {t.share}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
