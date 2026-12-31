import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { articleDateModified, articleLastmod, markSignificantArticleEdit } from "../src/utils/articleFreshness";
import { articleHtml } from "../api/articleHtml";
import { sitemapXml } from "../api/sitePages";
import { newsSitemapXml } from "../api/newsDiscovery";
import type { NewsPost } from "../src/types";
const publishedAt="2026-12-20T08:00:00.000Z";
const modifiedAt="2026-12-31T09:00:00.000Z";
const now=new Date(modifiedAt);
const original:NewsPost={id:"news_test",titleEn:"Thachampara",titleMl:"തച്ചമ്പാറ",titleTa:"தச்சம்பாறை",contentEn:"Report",contentMl:"വിവരം",contentTa:"செய்தி",publishedAt,category:"latest",image:"",regions:[],views:1};
test("editorial correction preserves publication but records server-assigned modification",()=>{
 const edited=markSignificantArticleEdit(original,{...original,titleEn:"Thenkara",publishedAt:"2026-12-31T08:00:00Z",modifiedAt:"2099-01-01T00:00:00Z"},now);
 assert.equal(edited.publishedAt,publishedAt);assert.equal(edited.modifiedAt,modifiedAt);
 assert.equal(articleLastmod(edited),modifiedAt);
 const template=readFileSync("index.html","utf8");
 const page=articleHtml(template,edited,"en");
 assert(page.includes('"dateModified":"'+modifiedAt+'"'));
 assert(page.includes('"datePublished":"'+publishedAt+'"'));
 assert(page.includes('property="article:modified_time" content="'+modifiedAt+'"'));
 assert(page.includes('datetime="'+modifiedAt+'"'));
 assert(sitemapXml([edited]).includes('<lastmod>'+modifiedAt+'</lastmod>'));
 assert(!newsSitemapXml([edited],now).includes(edited.id)); // old story remains outside rolling publication window
});
test("views, feature toggles, whitespace, and region reordering do not mark an editorial revision",()=>{
 const previous={...original,modifiedAt,regions:["a","b"]};
 const saved=markSignificantArticleEdit(previous,{...previous,views:99,isSlide:true,isCard:true,regions:["b","a"],contentEn:"  Report  "},new Date("2027-01-01T00:00:00Z"));
 assert.equal(saved.modifiedAt,modifiedAt);
 assert.equal(markSignificantArticleEdit(original,{...original,views:2},now).modifiedAt,undefined);
 assert.equal(articleDateModified({...original,modifiedAt:"2020-01-01T00:00:00Z"}),undefined);
 assert.equal(articleLastmod(original),publishedAt);
});
