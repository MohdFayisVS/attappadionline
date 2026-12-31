import { familiarMediaTerms } from "../utils/editorialLanguage";
import type { MouseEvent } from "react";
import { ArrowLeft, ArrowUpRight, Bookmark, Share2, Eye } from "lucide-react";
import type { NewsPost } from "../types";
import { articleShareUrl, type ArticleLanguage } from "../utils/articleLinks";
import { articleCaptionParts, articleContent, articleDate, articleLanguages, languageLabel, storyLabels } from "../utils/articleContent";
import { breakingHeadlineColor } from "../utils/articleTopics";
import NewsCategoryBadge from "./NewsCategoryBadge";
import ShareButtons from "./ShareButtons";
import { articleDateModified } from "../utils/articleFreshness";
import ArticleComments from "./ArticleComments";
import NewYearGreeting from "./NewYearGreeting";

type Props = {
  showNewYearGreeting?: boolean;
  story: NewsPost | null;
  lang: ArticleLanguage;
  origin: string;
  loading: boolean;
  failed: boolean;
  related: NewsPost[];
  bookmarked: boolean;
  onBack: (event: MouseEvent<HTMLAnchorElement>) => void;
  onLanguage: (lang: ArticleLanguage) => void;
  onRead: (story: NewsPost) => void;
  onBookmark: () => void;
  onCard: () => void;
};

export function followArticleLink(event: MouseEvent<HTMLAnchorElement>, action: () => void) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  action();
}

export default function ArticlePage({ showNewYearGreeting = false, story, lang, origin, loading, failed, related, bookmarked, onBack, onLanguage, onRead, onBookmark, onCard }: Props) {
  const labels = storyLabels[lang];
  const font = lang === "ml" ? "font-anek-malayalam" : lang === "ta" ? "font-anek-tamil" : "font-anek-english";
  const link = (id: string, language = lang) => articleShareUrl(origin, id, language);
  const content = story ? articleContent(story, lang) : null;
  const modified = story ? articleDateModified(story) : undefined;
  return (
    <div className={`min-h-screen bg-[#fcfcfb] text-slate-900 ${font}`} lang={lang}>
      <header className="border-b-4 border-[#94d900] bg-[#202020] text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-7">
          <a href="/" className="flex min-h-11 items-center gap-2" onClick={onBack} lang="en">
            <img src="/attappadi-mark.svg" alt="" className="size-10 rounded-full bg-white p-1" />
            <span className="ao-brand-wordmark font-anek-english text-xl font-extrabold sm:text-2xl">attappadi <span className="text-[#b4ed23]">online</span></span>
          </a>
          {story && <nav aria-label="Article language" className="flex flex-wrap gap-1">
            {articleLanguages.map(language => <a key={language} href={link(story.id, language)} lang={language}
              aria-current={language === lang ? "page" : undefined}
              onClick={event => followArticleLink(event, () => onLanguage(language))}
              className={`inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold ${language === lang ? "bg-[#ffe500] text-[#202020]" : "text-white hover:bg-white/15"}`}>
              {languageLabel[language]}
            </a>)}
          </nav>}
        </div>
        {showNewYearGreeting && <NewYearGreeting />}
      </header>

      <main className="mx-auto w-full max-w-[52rem] px-4 pb-12 pt-5 sm:px-8 sm:pt-8">
        <a href="/" onClick={onBack} className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#3a3a3a] hover:underline"><ArrowLeft className="size-4" />{labels.back}</a>
        {story && content ? <>
          <article aria-labelledby="article-heading" className="min-w-0">
            <div className="mb-2"><NewsCategoryBadge story={story} showFallback /></div>
            <h1 id="article-heading" tabIndex={-1} style={{ color: breakingHeadlineColor(story) }} className="ao-article-title break-words text-3xl font-extrabold leading-[1.3] text-[#202020] focus:outline-none sm:text-5xl">{content.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
              <a lang="en" href={`/about/${lang}`} className="font-semibold hover:underline">Attappadi Online</a>
              <time dateTime={story.publishedAt}>{articleDate(story.publishedAt, lang)}</time>
              {modified && <span><span lang="en">Updated:</span> <time dateTime={modified}>{articleDate(modified,lang)}</time></span>}
              <span className="inline-flex items-center gap-1.5"><Eye className="size-4" aria-hidden="true" />{(story.views ?? 0).toLocaleString("en-IN")} {familiarMediaTerms.views[lang]}</span>
            </div>
            {story.image && <figure className="mt-5">
              <img src={story.image} alt={content.title} width="1000" height="562" fetchPriority="high"
                referrerPolicy="no-referrer" className="block h-auto max-h-[34rem] w-full rounded-lg bg-slate-100 object-contain" />
              {content.caption && <figcaption className="mt-2 break-words text-xs leading-relaxed text-slate-600">
                {articleCaptionParts(content.caption).map((part, i) => part.href
                  ? <a key={i} href={part.href} className="underline">{part.text}</a> : <span key={i}>{part.text}</span>)}
              </figcaption>}
            </figure>}
            <div className="my-5 flex flex-wrap items-center justify-between gap-3 border-y border-slate-200 py-3">
              <ShareButtons lang={lang} title={content.title} url={link(story.id)} showCopyLink layout="row" />
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={onCard} className="inline-flex min-h-11 items-center gap-1.5 rounded border border-slate-200 px-3 text-sm font-bold text-[#202020] hover:bg-slate-100"><Share2 className="size-4" />{labels.card}</button>
                <button type="button" onClick={onBookmark} aria-pressed={bookmarked} className="inline-flex min-h-11 items-center gap-1.5 rounded border border-slate-200 px-3 text-sm font-bold text-[#202020] hover:bg-slate-100"><Bookmark className={`size-4 ${bookmarked ? "fill-current" : ""}`} />{bookmarked ? labels.saved : labels.save}</button>
              </div>
            </div>
            <div className="max-w-[68ch] space-y-4 break-words text-[1.1rem] leading-[1.8] sm:text-xl">
              {content.body.split(/\r?\n\s*\r?\n/).map((paragraph, i) => <p key={i} className="whitespace-pre-line">{paragraph}</p>)}
            </div>
          </article>
          <div key={story.id}><ArticleComments articleId={story.id} lang={lang} /></div>
          {related.length > 0 && <section aria-labelledby="more-stories" className="mt-10 border-t border-slate-200 pt-5">
            <h2 id="more-stories" className="mb-4 text-xl font-extrabold text-[#202020]">{labels.related}</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {related.map(other => <li key={other.id}>
                <a href={link(other.id)} onClick={event => followArticleLink(event, () => onRead(other))}
                  className="flex h-full items-center gap-3 rounded-lg border border-slate-200 bg-white p-3 font-bold leading-snug text-[#202020] hover:border-[#3a3a3a] hover:underline">
                  {other.image && <img src={other.image} alt="" className="aspect-video w-20 shrink-0 rounded object-cover" loading="lazy" />}
                  <span style={{ color: breakingHeadlineColor(other) }} className="flex-1 break-words">{articleContent(other, lang).title}</span><ArrowUpRight className="size-4 shrink-0" />
                </a>
              </li>)}
            </ul>
          </section>}
        </> : <h1 id="article-heading" tabIndex={-1} className="text-2xl font-bold text-[#202020]">{loading ? labels.loading : failed ? labels.unavailable : labels.missing}</h1>}
      </main>
      <footer lang="en" className="border-t border-slate-200 px-4 py-6 text-center text-sm text-slate-600">Attappadi Online · Local news and community <span className="block mt-2"><a href={`/editorial-policy/${lang}`} className="underline">Editorial Policy</a> · <a href={`/contact/${lang}`} className="underline">Contact</a></span></footer>
    </div>
  );
}
