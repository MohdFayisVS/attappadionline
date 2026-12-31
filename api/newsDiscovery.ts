import type { NewsPost } from "../src/types.js";
import { articlePath, articleShareUrl, validStoryId, type ArticleLanguage } from "../src/utils/articleLinks.js";
import { archiveCopy, homeDescription, homeTitle, newsArchivePath, newsLanguages } from "../src/utils/discoverySeo.js";
import { newsDay, isNewsOnDay } from "../src/utils/newsDay.js";
import { escapeHtml as e, safeJson, origin, stripDefaultSeo } from "./articleHtml.js";

export const seoNewsFields = ["titleEn","titleMl","titleTa","contentEn","contentMl","contentTa","publishedAt","modifiedAt","category"] as const;
export type DiscoveryNews = Pick<NewsPost, "id" | typeof seoNewsFields[number]>;
export function validDiscoveryLanguage(story: DiscoveryNews, lang: ArticleLanguage) {
  const suffix = {ml:"Ml",ta:"Ta",en:"En"}[lang] as "Ml"|"Ta"|"En";
  const title = story[`title${suffix}`], body = story[`content${suffix}`];
  return validStoryId(story.id) && typeof title === "string" && !!title.trim() && typeof body === "string" && !!body.trim();
}
function validRecords(news: DiscoveryNews[], lang: ArticleLanguage) {
  const seen = new Set<string>();
  return news.filter(story=>validDiscoveryLanguage(story,lang)&&Number.isFinite(Date.parse(story.publishedAt)))
    .sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)).filter(story=>{
      if (seen.has(story.id)) return false;
      seen.add(story.id);return true;
    });
}
function localizedTitle(story: DiscoveryNews, lang: ArticleLanguage) {
  return {ml:story.titleMl,en:story.titleEn,ta:story.titleTa}[lang];
}
const names = {ml:"മലയാളം",en:"English",ta:"தமிழ்"};
const font = {ml:"font-anek-malayalam",en:"font-anek-english",ta:"font-anek-tamil"};
function rows(stories: DiscoveryNews[], lang: ArticleLanguage) {
  if (!stories.length) return `<p>${e(archiveCopy[lang].empty)}</p>`;
  return `<ul class="space-y-3">${stories.map(s=>`<li><a class="block rounded-lg border border-[#dce7d8] bg-white p-4 hover:border-[#83c900]" href="${e(articlePath(s.id,lang))}"><time class="text-xs text-slate-600" datetime="${e(s.publishedAt)}">${e(new Intl.DateTimeFormat(lang,{timeZone:"Asia/Kolkata",dateStyle:"medium"}).format(new Date(s.publishedAt)))}</time><h3 class="mt-1 text-lg font-bold leading-snug">${e(localizedTitle(s,lang))}</h3></a></li>`).join("")}</ul>`;
}
export function discoveryHtml(template: string, news: DiscoveryNews[], lang: ArticleLanguage, archive: boolean, now = new Date()) {
  const copy=archiveCopy[lang], path=archive?newsArchivePath(lang):"/", url=origin+path;
  const title=archive?`${copy.title} | Attappadi Online`:homeTitle;
  const desc=archive?copy.description:homeDescription;
  const stories=validRecords(news,lang).filter(s=>Date.parse(s.publishedAt)<=now.getTime());
  const today=stories.filter(s=>isNewsOnDay(s.publishedAt,newsDay(now)));
  const older=stories.filter(s=>!isNewsOnDay(s.publishedAt,newsDay(now))).slice(0,10);
  const alt=archive?newsLanguages.map(l=>`<link rel="alternate" hreflang="${l}" href="${origin+newsArchivePath(l)}">`).join(""):"";
  const publisher={"@type":"Organization","@id":origin+"/#organization",name:"Attappadi Online",url:origin+"/",logo:{"@type":"ImageObject",url:origin+"/attappadi-mark.svg"},email:"attappadi.online@gmail.com"};
  const graph=archive?[publisher,{"@type":"CollectionPage",name:copy.title,url,inLanguage:lang,description:desc,isPartOf:{"@type":"WebSite",name:"Attappadi Online",url:origin+"/"},mainEntity:{"@type":"ItemList",itemListElement:stories.map((s,i)=>({"@type":"ListItem",position:i+1,url:articleShareUrl(origin,s.id,lang)}))}}]:[publisher,{"@type":"WebSite",name:"Attappadi Online",alternateName:"Attappadi News",url:origin+"/",inLanguage:newsLanguages,publisher:{"@id":publisher["@id"]}}];
  const tags=`<link rel="canonical" href="${url}">${alt}<meta name="description" content="${e(desc)}"><meta property="og:type" content="website"><meta property="og:site_name" content="Attappadi Online"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${origin}/social-preview.jpg"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${safeJson({"@context":"https://schema.org","@graph":graph})}</script>`;
  // This is ordinary user-visible fallback HTML, replaced by the same news app
  // on browsers with JavaScript. All links work even with JavaScript disabled.
  const fallback=`<div class="min-h-screen bg-[#fcfcfb] text-[#202020] ${font[lang]}"><header class="bg-[#202020] text-white p-4"><div class="mx-auto max-w-5xl flex flex-wrap items-center justify-between gap-3"><a href="/" class="ao-brand-wordmark text-2xl font-bold" lang="en">attappadi <span class="text-[#b4ed23]">online</span></a><nav aria-label="Content language" class="flex gap-3">${newsLanguages.map(l=>`<a lang="${l}" href="${newsArchivePath(l)}">${names[l]}</a>`).join("")}</nav></div></header><main class="mx-auto max-w-5xl p-5"><h1 class="text-3xl font-extrabold">${e(copy.title)}</h1><p class="mt-2 mb-6 text-slate-700">${e(copy.description)}</p>${archive?`<h2 class="text-xl font-bold mb-3">${e(copy.all)}</h2>${rows(stories,lang)}`:`<h2 class="text-xl font-bold mt-4 mb-3">${e(copy.latest)}</h2>${rows(today,lang)}<h2 class="text-xl font-bold mt-6 mb-3">${e(copy.older)}</h2>${rows(older,lang)}<a class="mt-5 block rounded-lg bg-[#ffe500] p-3 font-bold" href="${newsArchivePath(lang)}">${e(copy.all)}</a>`}</main><footer class="bg-[#202020] text-white p-5"><nav class="mx-auto max-w-5xl flex flex-wrap gap-5" lang="en"><a href="/">Home</a><a href="${newsArchivePath(lang)}">All News</a><a href="/notices/${lang}">Notices &amp; Alerts</a><a href="/about/${lang}">About</a><a href="/contact/${lang}">Contact</a><a href="/editorial-policy/${lang}">Editorial Policy</a><a href="/privacy/${lang}">Privacy</a></nav></footer></div>`;
  return stripDefaultSeo(template).replace('<html lang="en">',`<html lang="${lang}">`).replace("<title>Attappadi Online</title>",()=>`<title>${e(title)}</title>${tags}`).replace('<div id="root"></div>',()=>`<div id="root">${fallback}</div>`);
}
export function newsSitemapXml(news: DiscoveryNews[], now = new Date()) {
  const since=now.getTime()-48*60*60*1000, max=now.getTime();
  const seen=new Set<string>();
  const entries = [...news].filter(s=>Number.isFinite(Date.parse(s.publishedAt))&&Date.parse(s.publishedAt)>=since&&Date.parse(s.publishedAt)<=max)
    .sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt))
    .flatMap(s=>newsLanguages.filter(l=>validDiscoveryLanguage(s,l)).map(l=>({s,l,url:articleShareUrl(origin,s.id,l)})))
    .filter(x=>{if(seen.has(x.url))return false;seen.add(x.url);return true;}).slice(0,1000);
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">'+entries.map(({s,l,url})=>`<url><loc>${e(url)}</loc><news:news><news:publication><news:name>Attappadi Online</news:name><news:language>${l}</news:language></news:publication><news:publication_date>${new Date(s.publishedAt).toISOString()}</news:publication_date><news:title>${e(localizedTitle(s,l))}</news:title></news:news></url>`).join("")+'</urlset>';
}
