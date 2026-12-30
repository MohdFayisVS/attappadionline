import { randomUUID } from "node:crypto";
import type { Express } from "express";
import { rateLimit } from "express-rate-limit";
import type { Queryable } from "./postgresStore.js";
import { validStoryId } from "../src/utils/articleLinks.js";
import { COMMENT_NAME_MAX, COMMENT_TEXT_MAX, type NewsComment, type AdminNewsComment, type CommentPage } from "../src/utils/newsComments.js";

const TABLE = "migration.firestore_documents";
const COLLECTION = "newsComments";
const COMMENT_ID = /^comment_[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
type CommentInput = Pick<NewsComment, "authorName" | "text">;
type Cursor = Pick<NewsComment, "publishedAt" | "id">;

export function validateComment(input: unknown): CommentInput {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Invalid comment");
  const body = input as Record<string, unknown>;
  // This hidden field is only to catch form-filling bots; it is never saved.
  if (body.website !== undefined && body.website !== "") throw new Error("Invalid comment");
  if (typeof body.authorName !== "string" || typeof body.text !== "string") throw new Error("Name and comment are required");
  const authorName = body.authorName.trim(), text = body.text.trim();
  if (!authorName || authorName.length > COMMENT_NAME_MAX || /[\u0000-\u001f\u007f]/.test(authorName)) throw new Error("Enter a valid display name");
  if (!text || text.length > COMMENT_TEXT_MAX || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)) throw new Error("Enter a valid comment");
  // Never copy user-controlled IDs, timestamps, article titles, flags or contact details.
  return { authorName, text };
}
export function commentCursor(comment: Cursor): string {
  return Buffer.from(JSON.stringify({ publishedAt: comment.publishedAt, id: comment.id }), "utf8").toString("base64url");
}
export function parseCommentCursor(input: unknown): Cursor | undefined {
  if (input === undefined) return undefined;
  if (typeof input !== "string" || !/^[A-Za-z0-9_-]{1,200}$/.test(input)) throw new Error("Invalid cursor");
  let parsed: any;
  try { parsed = JSON.parse(Buffer.from(input, "base64url").toString("utf8")); } catch { throw new Error("Invalid cursor"); }
  if (!parsed || typeof parsed.publishedAt !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(parsed.publishedAt) ||
    !Number.isFinite(Date.parse(parsed.publishedAt)) || typeof parsed.id !== "string" || !COMMENT_ID.test(parsed.id)) throw new Error("Invalid cursor");
  return { publishedAt: parsed.publishedAt, id: parsed.id };
}

function publicComment(row: any): NewsComment {
  // Explicit allowlist, not a spread of the stored document.
  return { id: row.document_id, articleId: row.article_id, authorName: row.author_name, text: row.comment_text, publishedAt: row.published_at };
}
function page<T extends NewsComment>(items: T[], limit: number): CommentPage<T> {
  const comments = items.slice(0, limit);
  return { comments, nextCursor: items.length > limit ? commentCursor(comments[comments.length - 1]) : null };
}

/** The existing PostgreSQL document table is used without creating a new schema or public files. */
export function makeNewsCommentStore(db: Queryable) {
  async function exists(articleId: string) {
    const {rows} = await db.query(`SELECT 1 FROM ${TABLE} WHERE path=$1 AND collection_path='news'`, ["news/" + articleId]);
    return rows.length === 1;
  }
  async function create(articleId: string, input: CommentInput): Promise<NewsComment | null> {
    const comment: NewsComment = { id: "comment_" + randomUUID(), articleId, ...input, publishedAt: new Date().toISOString() };
    const {rows} = await db.query(`INSERT INTO ${TABLE}(path,collection_path,document_id,data)
      SELECT $1,$2,$3,$4::jsonb WHERE EXISTS (SELECT 1 FROM ${TABLE} WHERE path=$5 AND collection_path='news')
      RETURNING document_id`, [COLLECTION+"/"+comment.id, COLLECTION, comment.id, JSON.stringify(comment), "news/"+articleId]);
    return rows.length ? comment : null;
  }
  async function rowsFor(articleId: string | undefined, cursor: Cursor | undefined, limit: number, admin: boolean) {
    const params: any[] = [COLLECTION];
    const where = ["c.collection_path=$1"];
    if (articleId !== undefined) {
      params.push(articleId); where.push(`c.data->>'articleId'=$${params.length}`);
    }
    if (cursor) {
      params.push(cursor.publishedAt, cursor.id);
      where.push(`(c.data->>'publishedAt',c.document_id)<($${params.length-1}::text,$${params.length}::text)`);
    }
    params.push(limit+1);
    const join = admin ? "LEFT JOIN" : "JOIN";
    const {rows} = await db.query(`SELECT c.document_id,c.data->>'articleId' AS article_id,c.data->>'authorName' AS author_name,
      c.data->>'text' AS comment_text,c.data->>'publishedAt' AS published_at
      ${admin ? ",n.data->>'titleEn' AS article_title_en,n.data->>'titleMl' AS article_title_ml,n.path IS NOT NULL AS article_exists" : ""}
      FROM ${TABLE} c ${join} ${TABLE} n ON n.path=('news/' || (c.data->>'articleId')) AND n.collection_path='news'
      WHERE ${where.join(" AND ")}
      ORDER BY c.data->>'publishedAt' DESC,c.document_id DESC LIMIT $${params.length}::int`, params);
    return rows;
  }
  async function publicList(articleId: string, cursor?: Cursor): Promise<CommentPage | null> {
    if (!await exists(articleId)) return null;
    return page((await rowsFor(articleId,cursor,30,false)).map(publicComment),30);
  }
  async function adminList(articleId?: string, cursor?: Cursor): Promise<CommentPage<AdminNewsComment>> {
    const rows = await rowsFor(articleId,cursor,50,true);
    return page(rows.map(row=>({...publicComment(row),articleTitleEn:row.article_title_en,articleTitleMl:row.article_title_ml,articleExists:row.article_exists})),50);
  }
  async function remove(id: string) {
    const {rows} = await db.query(`DELETE FROM ${TABLE} WHERE path=$1 AND collection_path=$2 RETURNING document_id`,[COLLECTION+"/"+id,COLLECTION]);
    return rows.length === 1;
  }
  return {create, publicList, adminList, remove};
}
type Store = ReturnType<typeof makeNewsCommentStore>;

export function registerNewsCommentRoutes(app: Express, getStore: () => Promise<Store>) {
  const ipLimit = rateLimit({windowMs:10*60_000,limit:5,standardHeaders:"draft-8",legacyHeaders:false,message:{error:"Too many comments. Please try again later."}});
  const globalLimit = rateLimit({windowMs:60_000,limit:50,keyGenerator:()=>"all-news-comments",standardHeaders:false,legacyHeaders:false,message:{error:"Comments are busy. Please try again shortly."}});
  app.get("/api/news/:id/comments", async (req,res)=>{
    res.set("Cache-Control","private, no-store");
    if(!validStoryId(req.params.id)) return res.status(404).json({error:"News not found"});
    let cursor:Cursor|undefined;
    try {cursor=parseCommentCursor(req.query.cursor)} catch {return res.status(400).json({error:"Invalid cursor"})}
    try {
      const result=await (await getStore()).publicList(req.params.id,cursor);
      return result?res.json(result):res.status(404).json({error:"News not found"});
    } catch {return res.status(503).json({error:"Comments temporarily unavailable"})}
  });
  app.post("/api/news/:id/comments", globalLimit, ipLimit, async (req,res)=>{
    res.set("Cache-Control","private, no-store");
    if(!validStoryId(req.params.id)) return res.status(404).json({error:"News not found"});
    if(!req.is("application/json")) return res.status(415).json({error:"JSON required"});
    const origin=req.get("origin");
    if(origin && origin !== (process.env.LOCAL_ADMIN_ORIGIN || `${req.protocol}://${req.get("host")}`)) return res.status(403).json({error:"Invalid origin"});
    let input:CommentInput;
    try {input=validateComment(req.body)} catch (err) {return res.status(400).json({error:(err as Error).message})}
    try {
      const comment=await (await getStore()).create(req.params.id,input);
      return comment?res.status(201).json(comment):res.status(404).json({error:"News not found"});
    } catch {return res.status(503).json({error:"Unable to post comment. Please retry."})}
  });
  // The existing /api admin guard protects these paths and checks mutation origin.
  app.get("/api/admin/news-comments",async(req,res)=>{
    res.set("Cache-Control","private, no-store");
    const articleId=req.query.articleId;
    if(articleId!==undefined && !validStoryId(articleId))return res.status(400).json({error:"Invalid article"});
    let cursor:Cursor|undefined;
    try {cursor=parseCommentCursor(req.query.cursor)}catch{return res.status(400).json({error:"Invalid cursor"})}
    try{return res.json(await (await getStore()).adminList(articleId as string|undefined,cursor))}
    catch{return res.status(503).json({error:"Comments temporarily unavailable"})}
  });
  app.delete("/api/admin/news-comments/:id",async(req,res)=>{
    res.set("Cache-Control","private, no-store");
    if(!COMMENT_ID.test(req.params.id))return res.status(404).json({error:"Comment not found"});
    try{return await (await getStore()).remove(req.params.id)?res.json({success:true}):res.status(404).json({error:"Comment not found"})}
    catch{return res.status(503).json({error:"Unable to delete comment"})}
  });
}
