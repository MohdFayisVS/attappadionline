import { ChevronRight, Megaphone, RefreshCw } from "lucide-react";
import type { NoticeItem } from "../types";
import { noticePath } from "../utils/noticeLinks";

const copy = {
  en: { refresh: "Refresh notices", empty: "No active notices or alerts.", loading: "Loading notices…", error: "Couldn’t refresh notices. Try again." },
  ml: { refresh: "അറിയിപ്പുകൾ പുതുക്കുക", empty: "നിലവിൽ അറിയിപ്പുകളോ മുന്നറിയിപ്പുകളോ ഇല്ല.", loading: "അറിയിപ്പുകൾ ലഭ്യമാക്കുന്നു…", error: "അറിയിപ്പുകൾ പുതുക്കാനായില്ല. വീണ്ടും ശ്രമിക്കുക." },
  ta: { refresh: "அறிவிப்புகளைப் புதுப்பிக்கவும்", empty: "தற்போது அறிவிப்புகள் அல்லது எச்சரிக்கைகள் இல்லை.", loading: "அறிவிப்புகள் ஏற்றப்படுகின்றன…", error: "அறிவிப்புகளைப் புதுப்பிக்க முடியவில்லை. மீண்டும் முயலவும்." },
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
            {notices.map(notice => (
              <li key={notice.id} className="min-w-0">
                <h3 className="h-full text-xl leading-snug font-extrabold text-[#202620] sm:text-2xl">
                  <a href={noticePath(notice.id, lang)} className="flex h-full min-h-11 items-center justify-between gap-3 rounded-xl border border-[#dce7d8] bg-white px-4 py-3 hover:bg-[#edf3e9] hover:text-[#27512b] focus-visible:outline-2 focus-visible:outline-[#27512b] sm:px-5">
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                      {titleKeys.map(key => notice[key]).find(value => typeof value === "string" && value.trim())}
                    </span>
                    <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-[#315d37]" />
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
