import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {publicInfoHtml,noticePageHtml,sitemapXml} from "../api/sitePages.ts";
import {articleHtml} from "../api/articleHtml.ts";
import type {NewsPost,NoticeItem} from "../src/types";
const template=readFileSync("index.html","utf8");
const story:NewsPost={id:"new_1",titleEn:"Story",titleMl:"വാർത്ത",titleTa:"செய்தி",contentEn:"Body",contentMl:"വിവരം",contentTa:"விவரம்",publishedAt:"2026-12-26T00:00:00Z",category:"latest",image:"",regions:[],views:0};
const notice:NoticeItem={id:"not_1",titleEn:"Notice",titleMl:"അറിയിപ്പ്",titleTa:"அறிவிப்பு",contentEn:"Details",contentMl:"വിവരം",contentTa:"விவரம்",type:"notice",severity:"medium",date:"2026-12-26",active:true};
test("homepage metadata includes one canonical, social preview and organization schema; article metadata replaces defaults",()=>{
 assert.match(template,/data-site-default name="description"/);
 assert.match(template,/data-site-default property="og:image"/);
 assert.match(template,/"@type":"Organization"/);
 for(const lang of ["ml","en","ta"] as const){
  const html=articleHtml(template,story,lang);
  assert.equal((html.match(/rel="canonical"/g)||[]).length,1);
  assert.equal((html.match(/name="description"/g)||[]).length,1);
  assert.equal((html.match(/property="og:title"/g)||[]).length,1);
  assert.match(html,/"@type":"NewsArticle"/);
  assert(!html.includes("data-site-default"));
 }
});
test("localized publication pages are indexable without JavaScript and expose only the known email",()=>{
 for(const lang of ["ml","en","ta"] as const){
  const h=publicInfoHtml(template,"contact",lang);
  assert(h.includes('<html lang="'+lang+'">'));
  assert(h.includes('href="mailto:attappadi.online@gmail.com"'));
  assert(h.includes('href="https://www.attappadionline.in/contact/'+lang+'"'));
  assert(h.includes('data-static-public-page'));
  assert.equal((h.match(/rel="canonical"/g)||[]).length,1);
 }
});
test("current notices directory is title-only, hides inactive records, and escapes markup",()=>{
 const h=publicInfoHtml(template,"notices","en",[notice,{...notice,id:"removed",active:false},{...notice,id:"evil",titleEn:"<script>alert(1)</script>"}]);
 assert(h.includes('/notices/en/not_1'));
 assert(!h.includes('removed'));
 assert(!h.includes(">Details<"));
 assert(!h.includes("<script>alert(1)</script>"));
 assert(h.includes("&lt;script&gt;"));
 assert.match(noticePageHtml(template,null,"en","removed"),/name="robots" content="noindex"/);
});
test("sitemap links real languages, public pages, active notices and no unpublished entries",()=>{
 const xml=sitemapXml([story,{...story,id:"bad",titleTa:"",contentTa:""}],[notice,{...notice,id:"removed",active:false}]);
 assert(xml.includes('/news/ml/new_1'));
 assert(xml.includes('/news/ta/new_1'));
 assert(!xml.includes('/news/ta/bad'));
 assert(xml.includes('/contact/ml'));
 assert(xml.includes('/notices/en/not_1'));
 assert(!xml.includes('removed'));
});

test("only exact original AI archive covers are identified; real replacement is not mislabeled", async()=>{
 const {articleContent}=await import("../src/utils/articleContent.ts");
 const id="news_1796891899272";
 const generated={...story,id,image:`https://www.attappadionline.in/news-covers/${id}.webp`};
 assert.match(articleContent(generated,"en").caption,/AI-generated/);
 assert.equal(articleContent({...generated,image:"/news/image/"+id},"en").caption,"");
});
