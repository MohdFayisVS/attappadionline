import { familiarMediaTerms } from "../utils/editorialLanguage";
import { knownIllustrativeCover } from "../utils/articleContent";
import { articlePath } from "../utils/articleLinks";
import { breakingHeadlineColor } from "../utils/articleTopics";
import NewsCategoryBadge from "./NewsCategoryBadge";
import { archiveCategoryOptions, archiveNews } from "../utils/newsArchive";
import { followArticleLink } from "./ArticlePage";
import React, { useState } from "react";
import { Eye, Calendar, MapPin, Tag, ArrowUpRight, Search, Globe, ChevronRight, Bookmark, Sparkles, Share2 } from "lucide-react";
import { NewsPost } from "../types";
import { matchesNewsSection, NEWS_TIME_ZONE, type NewsTab } from "../utils/newsDay";

interface LatestNewsProps {
  news: NewsPost[];
  today: string;
  todayOnly?: boolean;
  showControls?: boolean;
  compactGrid?: boolean;
  showTabs?: boolean;
  initialTab?: NewsTab;
  tab?: NewsTab;
  onTabChange?: (tab: NewsTab) => void;
  loading?: boolean;
  failed?: boolean;
  lang: "en" | "ml" | "ta";
  activeRegion: string;
  onRegionChange?: (region: string) => void;
  onPostSelect: (post: NewsPost) => void;
  onDownloadCard?: (post: NewsPost) => void;
  bookmarks?: string[];
  onToggleBookmark?: (id: string, e: React.MouseEvent) => void;
}

export default function LatestNews({ 
  news,
  today,
  todayOnly = false,
  showControls = true,
  compactGrid = false,
  showTabs = true,
  initialTab = "all",
  tab,
  onTabChange,
  loading = false,
  failed = false,
  lang, 
  activeRegion, 
  onRegionChange, 
  onPostSelect, 
  onDownloadCard,
  bookmarks = [],
  onToggleBookmark
}: LatestNewsProps) {
  const [newsSearch, setNewsSearch] = useState("");
  const [archiveCategory, setArchiveCategory] = useState("all");
  const newsTitle = (post: NewsPost) => (lang === "ta" ? [post.titleTa, post.titleEn, post.titleMl] : lang === "ml" ? [post.titleMl, post.titleEn, post.titleTa] : [post.titleEn, post.titleMl, post.titleTa]).find(value => typeof value === "string" && value.trim()) || "";
  const newsBody = (post: NewsPost) => (lang === "ta" ? [post.contentTa, post.contentEn, post.contentMl] : lang === "ml" ? [post.contentMl, post.contentEn, post.contentTa] : [post.contentEn, post.contentMl, post.contentTa]).find(value => typeof value === "string" && value.trim()) || "";
  const [localTab, setLocalTab] = useState<NewsTab>(initialTab);
  const activeCategoryTab = tab ?? localTab;
  const selectTab = onTabChange ?? setLocalTab;

  const regionNames = {
    all: "All regions",
    agali: "Agali",
    mukkali: "Mukkali",
    thavalam: "Thavalam",
    kottathara: "Kottathara",
    sholayur: "Sholayur",
    pudur: "Pudur",
    anaikkatty: "Anaikatty",
    jellippara: "Jellippara",
    chittur: "Chittur",
  };

  // Filter posts based on region dropdown, searching input, and category tabs
  const matchingPosts = news.filter((post) => {
    // 1. Category Filter
    if (!matchesNewsSection(post, activeCategoryTab, today, todayOnly)) {
      return false;
    }

    // 2. Region Filter
    if (activeRegion !== "all" && !(post.regions || []).includes(activeRegion)) {
      return false;
    }

    // 3. Text Search
    if (newsSearch.trim() !== "") {
      const q = newsSearch.trim().toLowerCase();
      const matchEn = (post.titleEn || "").toLowerCase().includes(q) || (post.contentEn || "").toLowerCase().includes(q);
      const matchMl = (post.titleMl || "").toLowerCase().includes(q) || (post.contentMl || "").toLowerCase().includes(q);
      const matchTa = (post.titleTa || "").toLowerCase().includes(q) || (post.contentTa || "").toLowerCase().includes(q);
      return matchEn || matchMl || matchTa;
    }

    return true;
  });

  const dailyUpdates = activeCategoryTab === "updates";
  const archiveList = tab === "all" && !todayOnly;
  const filteredPosts = archiveList ? archiveNews(matchingPosts, archiveCategory) : matchingPosts;
  const showingToday = todayOnly || activeCategoryTab === "latest" || dailyUpdates;
  const emptyCopy = newsSearch.trim()
    ? { en: "No stories found for your search.", ml: "വാർത്ത കണ്ടെത്താനായില്ല.", ta: "நீங்கள் தேடிய செய்தி கிடைக்கவில்லை." }
    : archiveList && archiveCategory !== "all"
      ? { en: "No stories found for these filters.", ml: "ഈ വിഭാഗത്തിൽ വാർത്തകളൊന്നും കണ്ടെത്തിയില്ല.", ta: "இந்த Filter-ல் செய்திகள் இல்லை." }
      : activeRegion !== "all"
      ? { en: "No stories to show for this area.", ml: "ഈ പ്രദേശത്തെ വാർത്തകളൊന്നും കാണിക്കാനില്ല.", ta: "இந்தப் பகுதிக்குக் காட்ட செய்திகள் இல்லை." }
      : activeCategoryTab === "breaking"
        ? { en: "No breaking news right now.", ml: "ഇപ്പോൾ ബ്രേക്കിംഗ് ന്യൂസ് ഇല്ല.", ta: "இப்போது பிரேக்கிங் நியூஸ் இல்லை." }
        : showingToday
          ? { en: "No stories published so far today.", ml: "ഇന്ന് ഇതുവരെ വാർത്തകളൊന്നും പ്രസിദ്ധീകരിച്ചിട്ടില്ല.", ta: "இன்று இதுவரை செய்திகள் எதுவும் வெளியாகவில்லை." }
          : { en: "No stories to show.", ml: "കാണിക്കാൻ വാർത്തകളൊന്നുമില്ല.", ta: "காட்ட செய்திகள் இல்லை." };
  const emptyMessage = emptyCopy[lang];

  const storyUrl = (id: string) => articlePath(id, lang);

  return (
    <div lang={lang} className="ao-localized-content space-y-6 text-gray-800 dark:text-slate-200">
      
      {/* Category control bar & search */}
      {showControls && <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 p-4 rounded-lg shadow-sm space-y-4 animate-fade-in">
        
        {/* News sections */}
          {showTabs && <div lang="en" className="ao-news-tabs ao-fixed-ui grid grid-cols-2 sm:grid-cols-4 bg-slate-50 dark:bg-slate-950 border dark:border-slate-800 rounded-lg p-1 text-xs font-bold uppercase w-full min-w-0 overflow-visible">
            <button
              type="button"
              aria-pressed={activeCategoryTab === "all"}
              onClick={() => selectTab("all")}
              className={`min-w-0 px-2 sm:px-3 py-2 rounded-md transition cursor-pointer ${activeCategoryTab === "all" ? "bg-[#202020] dark:bg-blue-600 text-white shadow-xs" : "text-gray-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-850"}`}
            >
              All Sections
            </button>
            <button
              type="button"
              aria-pressed={activeCategoryTab === "breaking"}
              onClick={() => selectTab("breaking")}
              className={`min-w-0 px-2 sm:px-3 py-2 rounded-md transition cursor-pointer ${activeCategoryTab === "breaking" ? "bg-[#c70000] text-white shadow-xs" : "text-gray-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-850"}`}
            >
              Breaking
            </button>
            <button
              type="button"
              aria-pressed={activeCategoryTab === "latest"}
              onClick={() => selectTab("latest")}
              className={`min-w-0 px-2 sm:px-3 py-2 rounded-md transition cursor-pointer ${activeCategoryTab === "latest" ? "bg-[#202020]/90 dark:bg-blue-500/90 text-white shadow-xs" : "text-gray-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-850"}`}
            >
              Latest News
            </button>
            <button
              type="button"
              aria-pressed={activeCategoryTab === "updates"}
              onClick={() => selectTab("updates")}
              className={`min-w-0 px-2 sm:px-3 py-2 rounded-md transition cursor-pointer ${activeCategoryTab === "updates" ? "bg-amber-600 text-white shadow-xs" : "text-gray-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-850"}`}
            >
              Daily Updates
            </button>
          </div>}

        <div lang="en" className={`ao-fixed-ui grid min-w-0 gap-2 ${archiveList && onRegionChange
          ? "grid-cols-2 sm:grid-cols-[minmax(0,1fr)_minmax(7rem,0.75fr)_minmax(8rem,0.9fr)]"
          : onRegionChange || archiveList ? "grid-cols-[minmax(0,1fr)_minmax(6.75rem,0.8fr)] sm:grid-cols-[minmax(0,1fr)_minmax(9rem,13rem)]" : "grid-cols-1"}`}>
          <label className={`min-w-0 ${archiveList && onRegionChange ? "col-span-2 sm:col-span-1" : ""}`}>
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Search news</span>
            <span className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                placeholder="Search news"
                value={newsSearch}
                onChange={(e) => setNewsSearch(e.target.value)}
                className="min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white pl-9 pr-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#202020] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </span>
          </label>
          {onRegionChange && (
            <label className="min-w-0">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Region</span>
              <select
                value={activeRegion}
                onChange={(e) => onRegionChange(e.target.value)}
                className="min-h-11 w-full min-w-0 cursor-pointer rounded-lg border border-slate-300 bg-white px-2 text-sm font-semibold text-[#202020] focus:outline-none focus:ring-2 focus:ring-[#202020] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {Object.entries(regionNames).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </label>
          )}
          {archiveList && (
            <label className="min-w-0">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Category</span>
              <select
                aria-label="Category"
                lang="en"
                value={archiveCategory}
                onChange={(e) => setArchiveCategory(e.target.value)}
                className="min-h-11 w-full min-w-0 cursor-pointer rounded-lg border border-slate-300 bg-white px-2 text-sm font-semibold text-[#202020] focus:outline-none focus:ring-2 focus:ring-[#202020] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {archiveCategoryOptions().map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>}

      {loading ? (
        <p role="status" className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-600">
          {{ en: "Loading news…", ml: "വാർത്തകൾ ലോഡ് ചെയ്യുന്നു…", ta: "செய்திகள் ஏற்றப்படுகின்றன…" }[lang]}
        </p>
      ) : failed ? null : dailyUpdates && filteredPosts.length > 0 ? (
        <ul aria-label={lang === "ml" ? "ഇന്നത്തെ വാർത്താ തലക്കെട്ടുകൾ" : lang === "ta" ? "இன்றைய செய்தித் தலைப்புகள்" : "Today’s headlines"} className="list-disc space-y-3 rounded-lg border border-gray-100 bg-white py-5 pl-9 pr-5 shadow-sm marker:text-[#3a3a3a] dark:border-slate-800 dark:bg-slate-900 dark:marker:text-sky-400">
          {[...filteredPosts].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)).map(post => (
            <li key={post.id} className="pl-1">
              <a href={storyUrl(post.id)} onClick={event => followArticleLink(event, () => onPostSelect(post))} style={{ color: breakingHeadlineColor(post) }} className="cursor-pointer rounded-sm text-left font-semibold leading-snug text-[#202020] hover:underline focus-visible:outline focus-visible:outline-2 dark:text-sky-200">
                {newsTitle(post)}
              </a>
            </li>
          ))}
        </ul>
      ) : archiveList && filteredPosts.length > 0 ? (
        <ul className={compactGrid ? "ao-news-archive ao-home-news-grid grid grid-cols-1 gap-3 lg:grid-cols-2" : "ao-news-archive divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900"}>
          {filteredPosts.map(post => {
            const saved = bookmarks.includes(post.id);
            const bookmarkLabel = saved
              ? { en: "Remove Bookmark", ml: "ബുക്ക്‌മാർക്ക് നീക്കുക", ta: "சேமித்ததை நீக்கு" }[lang]
              : { en: "Bookmark Article", ml: "വാർത്ത ബുക്ക്‌മാർക്ക് ചെയ്യുക", ta: "செய்தியைச் சேமி" }[lang];
            const cardLabel = familiarMediaTerms["share news card"][lang];

            return (
              <li key={post.id} className={`ao-news-archive-row flex min-w-0 items-center gap-1 px-2 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/60 sm:gap-3 sm:px-3 ${compactGrid ? "h-full rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900" : "first:rounded-t-lg last:rounded-b-lg"}`}>
                <a href={storyUrl(post.id)}
                  onClick={event => followArticleLink(event, () => onPostSelect(post))}
                  className="group flex min-w-0 flex-1 items-center gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3a3a3a] sm:gap-4">
                  <div className="relative aspect-video w-[4.5rem] shrink-0 overflow-hidden rounded bg-slate-100 dark:bg-slate-800 min-[380px]:w-[5.25rem] sm:w-28">
                    {post.image && <img src={post.image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className="block size-full object-cover" />}
                    {knownIllustrativeCover(post) && <span lang="en" className="absolute bottom-0 inset-x-0 bg-[#202020]/90 py-0.5 text-center text-[9px] font-bold text-white">ILLUSTRATION</span>}
                  </div>
                  <div className="ao-localized-content min-w-0 [overflow-wrap:anywhere]">
                    <h4 style={{ color: breakingHeadlineColor(post) }} className="text-sm font-extrabold leading-snug text-[#202020] group-hover:underline sm:text-base dark:text-slate-100">
                      {newsTitle(post)}
                    </h4>
                    <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                      <NewsCategoryBadge story={post} />
                      <time dateTime={post.publishedAt}>{new Date(post.publishedAt).toLocaleDateString(lang === "ta" ? "ta-IN" : lang === "ml" ? "ml-IN" : "en-IN", { timeZone: NEWS_TIME_ZONE, day: "numeric", month: "short", year: "numeric" })}</time>
                      <span className="inline-flex items-center gap-1 whitespace-nowrap" aria-label={`${post.views ?? 0} ${familiarMediaTerms.views[lang]}`} title={familiarMediaTerms.views[lang]}>
                        <Eye className="size-3.5" aria-hidden="true" />{(post.views ?? 0).toLocaleString("en-IN")}
                      </span>
                    </p>
                  </div>
                </a>
                {(onToggleBookmark || onDownloadCard) && (
                  <div className="flex shrink-0 flex-col sm:flex-row">
                    {onToggleBookmark && (
                      <button type="button" aria-pressed={saved} aria-label={bookmarkLabel} title={bookmarkLabel} onClick={event => onToggleBookmark(post.id, event)}
                        className="flex size-11 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 focus-visible:outline-2 dark:text-slate-300 dark:hover:bg-slate-700 sm:size-11">
                        <Bookmark aria-hidden="true" className={`size-4 ${saved ? "fill-amber-500 text-amber-600" : ""}`} />
                      </button>
                    )}
                    {onDownloadCard && (
                      <button type="button" aria-label={cardLabel} title={cardLabel} onClick={() => onDownloadCard(post)}
                        className="flex size-11 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 focus-visible:outline-2 dark:text-slate-300 dark:hover:bg-slate-700 sm:size-11">
                        <Share2 aria-hidden="true" className="size-4" />
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-6">
        {filteredPosts.length === 0 ? (
          <div className="col-span-full text-center bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-lg py-12 px-4 shadow-sm text-gray-400">
            <Globe className="w-12 h-12 mx-auto text-gray-300 mb-3 animate-spin duration-3000" />
            <p lang={lang} className="ao-localized-content text-sm">
              {emptyMessage}
            </p>
          </div>
        ) : (
          filteredPosts.map((post) => (
            <article 
              key={post.id}
              onClick={() => onPostSelect(post)}
              onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onPostSelect(post); } }}
              tabIndex={0}
              aria-label={`${lang === "ta" ? "செய்தியைப் படிக்க" : lang === "en" ? "Read article" : "വാർത്ത വായിക്കുക"}: ${newsTitle(post)}`}
              className="ao-news-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm hover:shadow-lg hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-300 cursor-pointer overflow-hidden flex flex-col justify-between group focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <div>
                
                {/* Photo Header */}
                <div className="relative aspect-video overflow-hidden bg-slate-100 dark:bg-slate-950">
                  {post.image && <img
                    src={post.image}
                    alt={newsTitle(post)} 
                    className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500" loading="lazy" decoding="async"
                    referrerPolicy="no-referrer"
                  />}
                  
                  {knownIllustrativeCover(post) && <span lang="en" className="absolute bottom-2 left-2 rounded bg-[#202020]/90 px-2 py-1 text-xs font-bold text-white">ILLUSTRATION</span>}
                  {/* Bookmark Button Overlay */}
                  {onToggleBookmark && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleBookmark(post.id, e);
                      }}
                      className="absolute top-2.5 right-2.5 min-h-11 min-w-11 p-2 bg-white/95 hover:bg-white text-slate-700 hover:text-amber-500 rounded-full shadow-md hover:scale-110 transition duration-200 z-10 flex items-center justify-center cursor-pointer border border-slate-100"
                      title={bookmarks.includes(post.id) ? (lang === "ta" ? "சேமித்ததை நீக்கு" : lang === "ml" ? "ബുക്ക്‌മാർക്ക് നീക്കുക" : "Remove Bookmark") : (lang === "ta" ? "செய்தியைச் சேமி" : lang === "ml" ? "വാർത്ത ബുക്ക്‌മാർക്ക് ചെയ്യുക" : "Bookmark Article")}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${bookmarks.includes(post.id) ? "fill-amber-500 text-amber-500" : "text-slate-600"}`} />
                    </button>
                  )}
                </div>

                {/* Body Content */}
                <div className="p-4 sm:p-5 space-y-3">
                  
                  {/* Meta taggers */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{new Date(post.publishedAt).toLocaleDateString(lang === "ta" ? "ta-IN" : lang === "ml" ? "ml-IN" : "en-US", { timeZone: NEWS_TIME_ZONE })}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" />
                      <span>{post.views ?? 0} {familiarMediaTerms.views[lang]}</span>
                    </span>
                  </div>

                  <NewsCategoryBadge story={post} />

                  {/* Headline */}
                  <h4 style={{ color: breakingHeadlineColor(post) }} className="font-serif-guardian font-extrabold text-[#202020] dark:text-slate-100 leading-snug group-hover:text-[#3a3a3a] dark:group-hover:text-blue-400 transition-colors text-lg sm:text-xl line-clamp-3">
                    {newsTitle(post)}
                  </h4>

                  {/* Description snippet */}
                  <p className="text-sm text-gray-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                    {newsBody(post)}
                  </p>

                </div>

              </div>

              {/* Card Footer tags */}
              <div className="p-4 sm:px-5 border-t border-gray-100 dark:border-slate-800 flex flex-wrap justify-between items-center gap-3 bg-gray-50/50 dark:bg-slate-900/50">
                <div className="flex flex-wrap gap-1">
                  {(post.regions || []).map(r => (
                    <span key={r} className="flex items-center gap-0.5 text-[10px] text-[#3a3a3a] dark:text-sky-300 font-bold bg-sky-50 dark:bg-sky-950/40 px-1.5 py-0.5 rounded border border-sky-100 dark:border-sky-900/30 capitalize">
                      <MapPin className="w-2.5 h-2.5" />
                      {r}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  {onDownloadCard && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDownloadCard(post);
                      }}
                      className="px-2 py-0.5 bg-amber-500/10 hover:bg-amber-100 text-[#202020] hover:text-amber-800 border border-[#ffe500]/30 rounded text-[10px] font-black uppercase tracking-wider transition flex items-center gap-1 cursor-pointer select-none"
                      title={familiarMediaTerms["share news card"][lang]}
                    >
                      <Share2 className="w-3 h-3 text-amber-500 shrink-0" /> {familiarMediaTerms.share[lang]}
                    </button>
                  )}
                  <a href={storyUrl(post.id)}
                    onClick={event => { event.stopPropagation(); followArticleLink(event, () => onPostSelect(post)); }}
                    className="text-xs font-bold text-[#202020] hover:underline flex items-center gap-0.5">
                    Read article <ChevronRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

            </article>
          ))
        )}
      </div>
      )}

    </div>
  );
}
