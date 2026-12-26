import { ChevronRight, RefreshCw } from "lucide-react";
import type { NoticeItem } from "../types";
import { noticePath } from "../utils/noticeLinks";

const copy = {
  en: { refresh: "Refresh notices", empty: "No active notices or alerts.", loading: "Loading notices…", error: "Couldn’t refresh notices. Try again." },
  ml: { refresh: "അറിയിപ്പുകൾ റിഫ്രഷ് ചെയ്യുക", empty: "നിലവിൽ അറിയിപ്പുകളോ മുന്നറിയിപ്പുകളോ ഇല്ല.", loading: "അറിയിപ്പുകൾ ലഭ്യമാക്കുന്നു…", error: "അറിയിപ്പുകൾ പുതുക്കാനായില്ല. വീണ്ടും ശ്രമിക്കുക." },
  ta: { refresh: "அறிவிப்புகளை Refresh செய்", empty: "தற்போது அறிவிப்புகள் அல்லது எச்சரிக்கைகள் இல்லை.", loading: "அறிவிப்புகள் லோட் ஆகின்றன…", error: "அறிவிப்புகளைப் புதுப்பிக்க முடியவில்லை. மீண்டும் முயலவும்." },
};

type Props = {
  lang: keyof typeof copy;
  notices: NoticeItem[];
  status: "loading" | "ready" | "error";
  onRefresh: () => void;
};

export default function NoticesWidget({ lang, notices, status, onRefresh }: Props) {
  const t = copy[lang];
  const titleKeys = lang === "ta" ? ["titleTa", "titleEn", "titleMl"] as const
    : lang === "ml" ? ["titleMl", "titleEn", "titleTa"] as const
    : ["titleEn", "titleMl", "titleTa"] as const;

  return (
    <section id="notices-and-alerts" aria-labelledby="notices-heading" className="min-w-0 scroll-mt-5 space-y-3 lg:col-span-12">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="notices-heading" lang="en" className="ao-home-section-heading ao-fixed-ui">
          NOTICES &amp; ALERTS
        </h2>
        <div className="flex items-center gap-2">
        <a href={`/notices/${lang}`} lang="en" className="inline-flex min-h-11 items-center rounded-lg bg-[#ffe500] px-3 font-bold text-[#202020] hover:bg-[#f0d800]">All notices</a>
        <button type="button" onClick={onRefresh} disabled={status === "loading"} aria-label={t.refresh} title={t.refresh} className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-lg border border-[#dce7d8] bg-white text-[#202020] hover:bg-[#edf5e4] focus-visible:outline-2 focus-visible:outline-[#507c17] disabled:cursor-default">
          <RefreshCw aria-hidden="true" className={`h-4 w-4 ${status === "loading" ? "motion-safe:animate-spin" : ""}`} />
        </button>
        </div>
      </div>
      <div lang={lang} className="ao-localized-content rounded-2xl border border-[#dce7d8] bg-[#f4f8ef] p-3 shadow-sm sm:p-5">
        {status === "error" && <p role="status" className="px-2 pb-2 text-base text-amber-900">{t.error}</p>}
        {notices.length === 0 ? (
          status !== "error" && <p role="status" className="px-2 py-1 text-base text-[#465447]">{status === "loading" ? t.loading : t.empty}</p>
        ) : (
          <ul className={`grid gap-3 ${notices.length > 1 ? "lg:grid-cols-2" : ""}`}>
            {notices.map(notice => (
              <li key={notice.id} className="min-w-0">
                <h3 className="h-full text-xl leading-snug font-extrabold text-[#202620] sm:text-2xl">
                  <a href={noticePath(notice.id, lang)} className="flex h-full min-h-11 items-center justify-between gap-3 rounded-xl border border-[#dce7d8] bg-white px-4 py-3 hover:bg-[#edf3e9] focus-visible:outline-2 focus-visible:outline-[#202020] sm:px-5">
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                      {titleKeys.map(key => notice[key]).find(value => typeof value === "string" && value.trim())}
                    </span>
                    <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-[#3c551f]" />
                  </a>
                </h3>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
