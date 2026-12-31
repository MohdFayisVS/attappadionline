import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { discoveryHtml, newsSitemapXml, seoNewsFields, type DiscoveryNews } from "../api/newsDiscovery";
import { sitemapXml } from "../api/sitePages";
import { homeTitle, newsArchiveLanguage, newsArchivePath } from "../src/utils/discoverySeo";
import { PGlite } from "@electric-sql/pglite";
import { makePostgresStore } from "../api/postgresStore";
const template=readFileSync("index.html","utf8");
const now=new Date("2026-12-31T06:00:00Z");
const story=(id:string,publishedAt:string,override:Partial<DiscoveryNews>={}):DiscoveryNews=>({id,publishedAt,category:"latest",titleEn:"Attappadi <local> & news",titleMl:"അട്ടപ്പാടി വാർത്ത",titleTa:"அட்டப்பாடி செய்தி",contentEn:"Body",contentMl:"വിവരം",contentTa:"விவரம்",...override});
const today=story("today","2026-12-31T01:00:00Z");
const yesterday=story("yesterday","2026-12-30T10:00:00Z");
const old=story("old","2026-12-20T00:00:00Z");
test("homepage contains visible news links before any JavaScript, correctly split by Kerala date",()=>{
 const html=discoveryHtml(template,[today,yesterday,old,today],"ml",false,now);
 assert.match(html,/<h1[^>]*>അട്ടപ്പാടി വാർത്തകൾ<\/h1>/);
 assert(html.includes(homeTitle));
 assert(html.includes('href="/news/ml/today"')); assert(html.includes('href="/news/ml/yesterday"'));
 assert.equal((html.match(/href="\/news\/ml\/today"/g)||[]).length,1);
 assert.match(html,/href="\/news\/ml"/);
 assert.match(html,/<link rel="canonical" href="https:\/\/www.attappadionline.in\/">/);
 assert(!html.includes("data-static-public-page")); assert(!html.includes("data-site-default"));
 assert(!html.includes('<div id="root"></div>'));
});
test("each language archive is directly indexable, escaped, and links to its translated articles",()=>{
 for (const lang of ["ml","en","ta"] as const) {
  const html=discoveryHtml(template,[today,old,story("bad","2026-12-30T00:00:00Z",{titleMl:"",titleEn:"",titleTa:""})],lang,true,now);
  assert(html.includes('href="/news/'+lang+'/today"'));
  assert(html.includes('href="/news/'+lang+'/old"'));
  assert(!html.includes('/bad'));
  assert(html.includes('href="https://www.attappadionline.in/news/'+lang+'"'));
  assert.equal((html.match(/hreflang="/g)||[]).length,3);
  assert(!html.includes("data-static-public-page"));
  assert.equal(newsArchiveLanguage(newsArchivePath(lang)),lang);
 }
 assert.match(discoveryHtml(template,[today],"en",true,now),/Attappadi &lt;local&gt; &amp; news/);
 assert.equal(newsArchiveLanguage("/news/en/today"),null);
 assert.equal(newsArchiveLanguage("/news/image"),null);
});
test("news sitemap includes only complete translations published in the past 48 hours",()=>{
 const xml=newsSitemapXml([today,yesterday,old,story("future","2027-01-01T00:00:00Z"),story("partial","2026-12-30T00:00:00Z",{contentTa:""}),today],now);
 assert.match(xml,/xmlns:news="http:\/\/www.google.com\/schemas\/sitemap-news\/0.9"/);
 assert.match(xml,/<news:publication_date>2026-12-31T01:00:00.000Z<\/news:publication_date>/);
 assert.match(xml,/Attappadi &lt;local&gt; &amp; news/);
 for(const lang of ["ml","en","ta"]) assert(xml.includes('/news/'+lang+'/today'));
 assert(!xml.includes("/old")); assert(!xml.includes("/future")); assert(!xml.includes("/news/ta/partial"));
 assert.equal((xml.match(/\/news\/en\/today<\/loc>/g)||[]).length,1);
 const normal=sitemapXml([today,old]);
 for(const lang of ["ml","en","ta"]) assert(normal.includes('/news/'+lang+'</loc>'));
 assert(normal.includes('/news/en/old'));
});
test("PostgreSQL discovery projection excludes original images, private fields and unsafe projections",async()=>{
 const pg=new PGlite();try{
  await pg.exec("CREATE SCHEMA migration; CREATE TABLE migration.firestore_documents(path text PRIMARY KEY, collection_path text NOT NULL, document_id text NOT NULL, data jsonb NOT NULL);");
  const db=makePostgresStore(pg), coll=db.collection("news");
  await coll.doc("today").set({...today,image:"data:image/jpeg;base64,AA==",privateNote:"Not public"});
  const projected=(await coll.select(...seoNewsFields).get()).docs[0].data();
  assert.equal(projected.titleEn,today.titleEn);assert.equal(projected.contentTa,today.contentTa);
  assert(!("image" in projected));assert(!("privateNote" in projected));
  assert.throws(()=>coll.select("image"),/Unsupported projection/);
  assert.throws(()=>db.collection("opinions").select("titleEn"),/Unsupported projection/);
 }finally{await pg.close();}
});
