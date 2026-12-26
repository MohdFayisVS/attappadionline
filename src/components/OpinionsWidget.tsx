import React, { useState, useEffect } from "react";
import { ChevronDown, Send, CheckCircle2, User, Sparkles, BookOpen } from "lucide-react";
import { OpinionItem, ColumnSection } from "../types";
import { publishedColumns } from "../utils/columnSection";

export default function OpinionsWidget({ lang, children, section = "readers", latestOnly = false, onViewAll }: { lang: "en" | "ml" | "ta"; children?: React.ReactNode; section?: ColumnSection; latestOnly?: boolean; onViewAll?: () => void }) {
  const [opinions, setOpinions] = useState<OpinionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Form states
  const [authorName, setAuthorName] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const labels = {
    en: { invalid: "Please fill in all blanks.", failed: "Action failed. Try again.", connection: "Connection timeout.", loading: "Loading opinion columns...", empty: "No editorial columns approved yet.", heading: "Attappadi Citizen Voices", question: "Have an outlook on Attappadi's local reforms?", intro: "Submit your views on local development, the environment, farming, healthcare or infrastructure. Submissions are reviewed before publication.", success: "Opinion Submitted Successfully!", successDetail: "Our editorial desk has queued your column for moderation review. Thank you for contributing to Attappadi's local journalism.", name: "Your Full Name & Designation", topic: "Topic / Headline of Opinion", body: "Write your opinion here...", submit: "Submit for Moderation", policy: "All submissions are strictly moderated to prevent hate speech." },
    ml: { invalid: "എല്ലാ വിവരങ്ങളും പൂരിപ്പിക്കുക.", failed: "സമർപ്പിക്കാൻ കഴിഞ്ഞില്ല. വീണ്ടും ശ്രമിക്കുക.", connection: "കണക്ഷൻ സമയം കഴിഞ്ഞു.", loading: "അഭിപ്രായങ്ങൾ ലഭ്യമാക്കുന്നു...", empty: "അംഗീകരിച്ച അഭിപ്രായങ്ങൾ ഇതുവരെ ഇല്ല.", heading: "Attappadi Citizen Voices", question: "അട്ടപ്പാടിയുടെ വികസനത്തെക്കുറിച്ച് അഭിപ്രായമുണ്ടോ?", intro: "പ്രാദേശിക വികസനം, പരിസ്ഥിതി, കൃഷി, ആരോഗ്യം, അടിസ്ഥാന സൗകര്യങ്ങൾ എന്നിവയെക്കുറിച്ചുള്ള അഭിപ്രായങ്ങൾ അയയ്ക്കുക. പ്രസിദ്ധീകരിക്കുന്നതിന് മുമ്പ് പരിശോധിക്കും.", success: "അഭിപ്രായം അയച്ചു!", successDetail: "നിങ്ങളുടെ അഭിപ്രായം പരിശോധനയ്ക്കായി അയച്ചിട്ടുണ്ട്. നന്ദി.", name: "പേരും പദവിയും", topic: "അഭിപ്രായത്തിന്റെ തലക്കെട്ട്", body: "നിങ്ങളുടെ അഭിപ്രായം എഴുതുക...", submit: "പരിശോധനയ്ക്കായി അയയ്ക്കുക", policy: "വിദ്വേഷ പ്രസംഗം തടയുന്നതിനായി എല്ലാ അഭിപ്രായങ്ങളും പരിശോധിക്കും." },
    ta: { invalid: "அனைத்து விவரங்களையும் நிரப்பவும்.", failed: "சமர்ப்பிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.", connection: "இணைப்பு நேரம் முடிந்தது.", loading: "கருத்துகள் ஏற்றப்படுகின்றன...", empty: "அங்கீகரிக்கப்பட்ட கருத்துகள் இதுவரை இல்லை.", heading: "Attappadi Citizen Voices", question: "அட்டப்பாடியின் வளர்ச்சி குறித்து கருத்து உள்ளதா?", intro: "உள்ளூர் வளர்ச்சி, சுற்றுச்சூழல், விவசாயம், சுகாதாரம் மற்றும் உள்கட்டமைப்பு குறித்து உங்கள் கருத்துகளை அனுப்புங்கள். வெளியிடுவதற்கு முன் மதிப்பாய்வு செய்யப்படும்.", success: "கருத்து அனுப்பப்பட்டது!", successDetail: "உங்கள் கருத்து மதிப்பாய்வுக்கு அனுப்பப்பட்டுள்ளது. நன்றி.", name: "பெயர் மற்றும் பதவி", topic: "கருத்தின் தலைப்பு", body: "உங்கள் கருத்தை எழுதுங்கள்...", submit: "பரிசீலனைக்கு அனுப்பு", policy: "வெறுப்புப் பேச்சைத் தடுக்க அனைத்து கருத்துகளும் மதிப்பாய்வு செய்யப்படும்." }
  }[lang];

  const getOpinionText = (op: OpinionItem, field: "title" | "content") => {
    const values = lang === "ta"
      ? [op[`${field}Ta`], op[`${field}En`], op[`${field}Ml`]]
      : lang === "ml"
        ? [op[`${field}Ml`], op[`${field}En`], op[`${field}Ta`]]
        : [op[`${field}En`], op[`${field}Ml`], op[`${field}Ta`]];
    return values.find(value => typeof value === "string" && value.trim()) || "";
  };

  const fetchOpinions = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/opinions");
      if (!res.ok) throw new Error("Opinions unavailable");
      const data = await res.json();
      // Only show approved columns
      setOpinions(data);
    } catch (err) {
      setLoadError(true);
      console.error("Opinion loading error", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOpinions();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !title.trim() || !content.trim()) {
      setSubmitError(labels.invalid);
      return;
    }

    setSubmitError("");
    setSubmitSuccess(false);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/opinions/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorName, title, content, language: lang })
      });

      if (res.ok) {
        setAuthorName("");
        setTitle("");
        setContent("");
        setSubmitSuccess(true);

      } else {
        setSubmitError(labels.failed);
      }
    } catch (_) {
      setSubmitError(labels.connection);
    } finally {
      setIsSubmitting(false);
    }
  };

  const visibleOpinions = publishedColumns(opinions, section, latestOnly ? 1 : undefined);
  const editorial = section === "editorial";
  const readLabel = editorial ? { en: "Read column", ml: "ലേഖനം വായിക്കുക", ta: "கட்டுரையைப் படிக்கவும்" }[lang] : { en: "Read opinion", ml: "അഭിപ്രായം വായിക്കുക", ta: "கருத்தைப் படிக்கவும்" }[lang];
  if (latestOnly && (loading || loadError || visibleOpinions.length === 0)) return null;
  return (
    <div lang={lang} className={`ao-localized-content space-y-5 text-[#202020] ${latestOnly ? "mb-8" : ""}`}>
      {latestOnly && <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3">
        <h3 lang="en" className="ao-home-section-heading font-anek-english uppercase">COLUMN</h3>
        {onViewAll && <button type="button" onClick={onViewAll} lang="en" className="rounded-md bg-[#ffe500] px-4 py-2 text-sm font-anek-english font-extrabold text-[#202020] hover:bg-[#f3d900] focus-visible:outline-2 focus-visible:outline-offset-2">ALL COLUMNS →</button>}
      </div>}
      <section aria-label={editorial ? "Editorial Columns" : "Published Opinions"} className="ao-reader-panel">
        {!latestOnly && <h3 lang="en" className="ao-reader-panel-title">
          <BookOpen className="size-5 shrink-0" aria-hidden="true" /> {editorial ? "EDITORIAL COLUMNS" : "PUBLISHED OPINIONS"}
        </h3>}
        {loading || loadError || visibleOpinions.length === 0 ? (
          <p role="status" className="text-sm text-[#525952]">{loading ? labels.loading : loadError ? labels.failed : editorial ? ({en: "No columns have been published yet.", ml: "ലേഖനങ്ങൾ ഇതുവരെ പ്രസിദ്ധീകരിച്ചിട്ടില്ല.", ta: "இதுவரை கட்டுரைகள் வெளியிடப்படவில்லை."}[lang]) : labels.empty}</p>
        ) : (
          <div className="grid gap-3">
            {visibleOpinions.map(op => (
              <details key={op.id} className="ao-opinion-entry">
                <summary className="ao-opinion-summary">
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-[#525952]">
                      <User className="mr-1 inline size-3.5" aria-hidden="true" />
                      {op.authorName} · {new Date(op.createdAt).toLocaleDateString(lang === "ml" ? "ml-IN" : lang === "ta" ? "ta-IN" : "en-IN", { timeZone: "Asia/Kolkata" })}
                    </span>
                    <span className="mt-1 block text-lg font-bold leading-snug">{getOpinionText(op, "title")}</span>
                    <span className="ao-opinion-read mt-1 block text-xs font-semibold text-[#36561b]">{readLabel}</span>
                  </span>
                  <ChevronDown className="size-5 shrink-0" aria-hidden="true" />
                </summary>
                <div className="space-y-3 whitespace-pre-line px-4 pb-4 text-sm leading-relaxed [overflow-wrap:anywhere] sm:text-base">{getOpinionText(op, "content")}</div>
              </details>
            ))}
          </div>
        )}
      </section>

      {!editorial && <div className="grid min-w-0 gap-5 md:grid-cols-2 md:items-stretch">
        {/* SUBMISSION FORM */}
        <div className="ao-reader-panel flex flex-col justify-between">
          <div>
            <h3 lang="en" className="ao-reader-panel-title">
              <Sparkles className="size-5 shrink-0" aria-hidden="true" />
              OPINION SUBMISSION
            </h3>
            <h4 lang={lang} className="text-base font-extrabold mt-2 mb-2 leading-tight">
              {labels.question}
            </h4>
            
            <p className="text-sm text-[#525952] leading-relaxed mb-4">
              {labels.intro}
            </p>

            {submitSuccess && (
              <div role="status" className="p-4 bg-emerald-50 text-emerald-800 border-l-4 border-emerald-500 rounded text-xs space-y-1 mb-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span className="font-bold">{labels.success}</span>
                </div>
                <p className="text-[11px] text-emerald-700 font-medium">
                  {labels.successDetail}
                </p>
              </div>
            )}

            {submitError && <p role="alert" className="mb-4 text-sm text-red-800">{submitError}</p>}
            <form onSubmit={handleSubmit} className="space-y-3.5 text-slate-800 text-xs">
              <div>
                <input 
                  type="text"
                  placeholder={labels.name}
                  aria-label={labels.name}
                  maxLength={120}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-[#639812] focus:outline-none"
                  required
                />
              </div>

              <div>
                <input 
                  type="text"
                  placeholder={labels.topic}
                  aria-label={labels.topic}
                  maxLength={180}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-[#639812] focus:outline-none"
                  required
                />
              </div>

              <div>
                <textarea 
                  rows={4}
                  placeholder={labels.body}
                  aria-label={labels.body}
                  maxLength={8000}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-[#639812] focus:outline-none leading-relaxed"
                  required
                ></textarea>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="ao-reader-submit"
              >
                {isSubmitting ? (
                  <span className="animate-spin text-slate-900 rounded-full h-4 h-4 border-2 border-slate-900 border-t-transparent inline-block mr-1"></span>
                ) : (
                  <Send className="w-4 h-4" />
                )}
                {labels.submit}
              </button>
            </form>
          </div>

          <div className="mt-5 border-t border-[#dce7d8] pt-3">
            <span className="text-xs text-[#525952] block">
              {labels.policy}
            </span>
          </div>
        </div>
        {children}
      </div>}
    </div>
  );
}
