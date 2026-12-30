import {test} from "node:test";
import assert from "node:assert/strict";
import express from "express";
import {PGlite} from "@electric-sql/pglite";
import {makeNewsCommentStore,validateComment,parseCommentCursor,commentCursor,registerNewsCommentRoutes} from "../api/newsComments";
import {makePostgresStore} from "../api/postgresStore";
import {requiresAdmin} from "../api/middleware/routePolicy";
import {renderToStaticMarkup} from "react-dom/server";
import React from "react";
import ArticleComments from "../src/components/ArticleComments";

const schema=`CREATE SCHEMA migration; CREATE TABLE migration.firestore_documents(path text COLLATE "C" PRIMARY KEY, collection_path text COLLATE "C" NOT NULL, document_id text COLLATE "C" NOT NULL, data jsonb NOT NULL, UNIQUE(collection_path,document_id), CHECK(path=collection_path||'/'||document_id));`;

test("comment validation accepts Malayalam, Tamil and plain text, rejects spam fields and oversized inputs",()=>{
  assert.deepEqual(validateComment({authorName:" അഗളി ",text:" നല്ല വാർത്ത ",approved:true,articleId:"wrong",email:"private",publishedAt:"wrong"}),{authorName:"അഗളി",text:"നല്ല വാർത്ത"});
  assert.deepEqual(validateComment({authorName:"மணி",text:"நன்றி\nவாழ்த்துகள்",website:""}),{authorName:"மணி",text:"நன்றி\nவாழ்த்துகள்"});
  for(const input of [null,[],{authorName:"",text:"hi"},{authorName:"x",text:" "},{authorName:"x".repeat(61),text:"hi"},{authorName:"x",text:"a".repeat(1001)},{authorName:"x",text:"hello",website:"https://spam.test"},{authorName:"x",text:"abc\0"},{authorName:{x:1},text:"abc"}])assert.throws(()=>validateComment(input));
  assert.throws(()=>parseCommentCursor("bogus"));
});

test("comments persist immediately, stay on their own article, paginate and can be removed by an admin",async()=>{
  const pg=new PGlite();
  try{
    await pg.exec(schema);
    const db=makePostgresStore(pg);
    await db.collection("news").doc("one").set({titleEn:"Article one",titleMl:"വാർത്ത ഒന്ന്"});
    await db.collection("news").doc("two").set({titleEn:"Article two"});
    const store=makeNewsCommentStore(pg);
    assert.equal(await store.create("missing",{authorName:"A",text:"B"}),null);
    assert.equal(await store.publicList("missing"),null);
    const first=await store.create("one",{authorName:"Reader",text:"നല്ല വാർത്ത"});
    assert(first);
    assert.deepEqual((await store.publicList("one"))?.comments,[first]);
    assert.deepEqual((await store.publicList("two"))?.comments,[]);
    for(let i=0;i<34;i++)assert(await store.create("one",{authorName:"Reader"+i,text:"Comment "+i}));
    const list=await store.publicList("one");assert(list?.nextCursor);assert.equal(list.comments.length,30);
    const rest=await store.publicList("one",parseCommentCursor(list.nextCursor));assert(rest);assert.equal(rest.comments.length,5);
    assert.equal(new Set([...list.comments,...rest.comments].map(c=>c.id)).size,35);
    assert.equal(rest.nextCursor,null);
    assert.deepEqual(parseCommentCursor(commentCursor(first)),{id:first.id,publishedAt:first.publishedAt});
    const admin=await store.adminList("one");assert.equal(admin.comments.length,35);assert.equal(admin.comments[0].articleTitleEn,"Article one");
    assert(await store.remove(first.id));assert.equal(await store.remove(first.id),false);
    assert(!(await store.publicList("one"))!.comments.some(c=>c.id===first.id));
    await db.collection("news").doc("one").delete();
    assert.equal(await store.publicList("one"),null);
    assert.equal((await store.adminList("one")).comments[0].articleExists,false);
  }finally{await pg.close()}
});

test("public POST is limited to comments; all direct moderation operations require admin",()=>{
  assert.equal(requiresAdmin("GET","/news/story/comments"),false);
  assert.equal(requiresAdmin("POST","/news/story/comments"),false);
  for(const path of ["/admin/news-comments","/Admin/news-comments","/admin/news-comments/comment_abc","/news/story/comments/comment_abc"]){
    assert.equal(requiresAdmin("DELETE",path),true);
    if(path.toLowerCase().startsWith("/admin"))assert.equal(requiresAdmin("GET",path),true);
  }
  assert.equal(requiresAdmin("POST","/news/story/comments/approve"),true);
  assert.equal(requiresAdmin("PUT","/news/story/comments"),true);
});

test("HTTP flow posts immediately, isolates articles, rate limits and prevents anonymous deletion",async()=>{
  const pg=new PGlite();
  await pg.exec(schema);
  const db=makePostgresStore(pg);
  await db.collection("news").doc("one").set({titleEn:"Article one"});
  await db.collection("news").doc("two").set({titleEn:"Article two"});
  const app=express();app.use(express.json({limit:"8kb"}));
  app.use("/api",(req,res,next)=>{
    if(requiresAdmin(req.method,req.path)&&req.get("x-test-admin")!=="yes")return res.status(401).json({error:"Authentication required"});
    next();
  });
  registerNewsCommentRoutes(app,async()=>makeNewsCommentStore(pg));
  const server=app.listen(0,"127.0.0.1");
  try{
    await new Promise<void>(r=>server.once("listening",r));
    const base="http://127.0.0.1:"+(server.address() as {port:number}).port+"/api";
    const post=(body:unknown,article="one")=>fetch(base+"/news/"+article+"/comments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    const response=await post({authorName:"Reader",text:"<script>alert(1)</script>",articleId:"two",email:"private"});
    assert.equal(response.status,201);const created=await response.json();
    assert.equal(created.articleId,"one");assert(!("email" in created));
    assert.equal((await (await fetch(base+"/news/one/comments")).json()).comments[0].id,created.id);
    assert.deepEqual((await (await fetch(base+"/news/two/comments")).json()).comments,[]);
    assert.equal((await fetch(base+"/admin/news-comments")).status,401);
    assert.equal((await fetch(base+"/Admin/news-comments")).status,401);
    assert.equal((await fetch(base+"/admin/news-comments/"+created.id,{method:"DELETE"})).status,401);
    const admin=await fetch(base+"/admin/news-comments",{headers:{"x-test-admin":"yes"}});assert.equal(admin.status,200);assert.equal((await admin.json()).comments[0].articleTitleEn,"Article one");
    assert.equal((await fetch(base+"/admin/news-comments/"+created.id,{method:"DELETE",headers:{"x-test-admin":"yes"}})).status,200);
    assert.deepEqual((await (await fetch(base+"/news/one/comments")).json()).comments,[]);
    assert.equal((await post({authorName:"Reader",text:"test"},"missing")).status,404);
    assert.equal((await post({authorName:"Reader",text:"test",website:"spam"})).status,400);
    assert.equal((await post({authorName:"Reader",text:"a"})).status,201);
    assert.equal((await post({authorName:"Reader",text:"b"})).status,201);
    assert.equal((await post({authorName:"Reader",text:"c"})).status,429);
  }finally{await new Promise<void>(resolve=>server.close(()=>resolve()));await pg.close()}
});

test("reader comment form is accessible in all three languages without requiring an account",()=>{
  for(const [lang,heading] of [["ml","കമന്റുകൾ"],["en","Comments"],["ta","கருத்துகள்"]] as const){
    const html=renderToStaticMarkup(React.createElement(ArticleComments,{articleId:"one",lang}));
    assert(html.includes(heading));
    assert.match(html,/name="authorName"/);assert.match(html,/name="comment"/);
    assert.doesNotMatch(html,/type="email"|type="password"/);
    assert.match(html,/id="comments"/);
  }
});
