/** Self-hosted PostgreSQL adapter for the existing document-store API.
 * The import kit creates migration.firestore_documents; this adapter never creates
 * or drops tables and only connects to explicitly selected local databases.
 */
import { Pool } from "pg";

type RecordData = Record<string, any>;
type Result = { rows: any[]; rowCount?: number | null };
export interface Queryable { query(sql: string, params?: any[]): Promise<Result>; }
const TABLE = 'migration.firestore_documents';
const incrementSymbol = Symbol('increment');
export function postgresIncrement(n: number) {
  if (!Number.isFinite(n)) throw new Error('Invalid increment');
  return { [incrementSymbol]: n };
}
function checkPath(path: string, document: boolean) {
  const parts = path.split('/');
  if (parts.some(part => !part || part.includes('\0')) || (parts.length % 2 === 0) !== document) throw new Error('Invalid document path');
  return path;
}
function serialize(value: RecordData) {
  const json = JSON.stringify(value);
  if (!json || Array.isArray(value) || typeof value !== 'object' || value === null) throw new Error('Document must be an object');
  return json;
}
export function makePostgresStore(q: Queryable) {
  class Doc {
    readonly id: string; readonly path: string;
    constructor(readonly parent: string, id: string) {
      if (!id || id.includes('/')) throw new Error('Invalid document ID');
      this.id = id; this.path = checkPath(`${parent}/${id}`, true);
    }
    async get() {
      const { rows } = await q.query(`SELECT data FROM ${TABLE} WHERE path=$1`, [this.path]);
      return { id: this.id, exists: rows.length === 1, data: () => rows[0]?.data, ref: this };
    }
    async set(data: RecordData) {
      await q.query(`INSERT INTO ${TABLE}(path,collection_path,document_id,data) VALUES ($1,$2,$3,$4::jsonb) ON CONFLICT(path) DO UPDATE SET data=EXCLUDED.data`, [this.path,this.parent,this.id,serialize(data)]);
    }
    async delete() { await q.query(`DELETE FROM ${TABLE} WHERE path=$1`, [this.path]); }
    async update(fields: RecordData) {
      const normal: RecordData = Object.create(null); let views: number | undefined;
      for (const [key,value] of Object.entries(fields)) {
        if (key.includes('.') || key === '__proto__') throw new Error('Unsupported update key');
        if (value && typeof value === 'object' && incrementSymbol in value) {
          if (key !== 'views' || views !== undefined) throw new Error('Unsupported increment field');
          views = value[incrementSymbol];
        } else normal[key]=value;
      }
      const params: any[] = [this.path,serialize(normal)];
      let expression = 'data || $2::jsonb';
      if (views !== undefined) {
        params.push(views);
        expression = `jsonb_set(data || $2::jsonb, '{views}', to_jsonb((CASE WHEN jsonb_typeof(data->'views')='number' THEN (data->>'views')::numeric ELSE 0 END)+$3::numeric), true)`;
      }
      const { rows } = await q.query(`UPDATE ${TABLE} SET data=${expression} WHERE path=$1 RETURNING path`,params);
      if (!rows.length) throw Object.assign(new Error('Document not found'), {code:5});
    }
    async listCollections() { return collections(this.path); }
  }
  type Filter = { field: 'category'|'approved'|'isSlide'|'publishedAt'; op: '=='|'>='|'<'; value: unknown };
  class Collection {
    constructor(readonly path: string, readonly filters: Filter[] = [], readonly ordering?: 'asc'|'desc', readonly max?: number, readonly fields?: readonly string[]) { checkPath(path,false); }
    doc(id: string) { return new Doc(this.path,id); }
    where(field: string,op: string,value: unknown): Collection {
      if (field === 'category' && op === '==' && typeof value === 'string' || (field === 'approved' || field === 'isSlide') && op === '==' && typeof value === 'boolean' || field === 'publishedAt' && ['>=','<','=='].includes(op) && typeof value === 'string') {
        return new Collection(this.path,[...this.filters,{field,op,value} as Filter],this.ordering,this.max,this.fields);
      }
      throw new Error('Unsupported query');
    }
    orderBy(field: string,direction: string = 'asc'): Collection {
      if(field !== 'publishedAt' || !['asc','desc'].includes(direction)) throw new Error('Unsupported ordering');
      return new Collection(this.path,this.filters,direction as 'asc'|'desc',this.max,this.fields);
    }
    limit(n: number): Collection {
      if (!Number.isSafeInteger(n) || n < 0) throw new Error('Invalid limit');
      return new Collection(this.path,this.filters,this.ordering,n,this.fields);
    }
    select(...fields: string[]): Collection {
      // Only simple, explicitly approved public news metadata fields.
      const supported = new Set(["titleEn","titleMl","titleTa","contentEn","contentMl","contentTa","publishedAt","modifiedAt","category"]);
      if (this.path !== "news" || !fields.length || fields.some(field => !supported.has(field))) throw new Error("Unsupported projection");
      return new Collection(this.path,this.filters,this.ordering,this.max,[...new Set(fields)]);
    }
    private queryParts() {
      const params: any[]=[this.path], conditions=['collection_path=$1'];
      for(const {field,op,value} of this.filters) {
        const booleanField=field === 'approved' || field === 'isSlide';
        params.push(booleanField ? JSON.stringify(value) : value);
        conditions.push(booleanField ? `data->'${field}'=$${params.length}::jsonb` : `data->>'${field}' ${op === '==' ? '=' : op} $${params.length}::text`);
      }
      if(this.ordering) conditions.push("jsonb_typeof(data->'publishedAt')='string'");
      let suffix = `WHERE ${conditions.join(' AND ')} ORDER BY ${this.ordering ? `(data->>'publishedAt') ${this.ordering}, ` : ''}document_id ASC`;
      if(this.max!==undefined) { params.push(this.max); suffix+=` LIMIT $${params.length}::int`; }
      return {suffix,params};
    }
    async get() {
      const {suffix,params}=this.queryParts();
      const projection = this.fields ? `jsonb_build_object(${this.fields.map(f=>`'${f}',data->'${f}'`).join(",")}) AS data` : "data";
      const {rows}=await q.query(`SELECT document_id,${projection} FROM ${TABLE} ${suffix}`,params);
      return {size:rows.length,docs:rows.map(row=>({id:row.document_id,exists:true,data:()=>row.data,ref:this.doc(row.document_id)}))};
    }
    count() { return { get: async () => {
      const {suffix,params}=this.queryParts();
      const {rows}=await q.query(`SELECT count(*)::int AS count FROM (SELECT 1 FROM ${TABLE} ${suffix}) AS matched`,params);
      return {data:()=>({count:rows[0].count})};
    }}; }
  }
  async function collections(parent: string = '') {
    const prefix = parent ? parent+'/' : '';
    const { rows }=await q.query(`SELECT DISTINCT collection_path FROM ${TABLE} WHERE left(collection_path,length($1::text))=$1 ORDER BY collection_path`,[prefix]);
    return rows.filter(row=>!row.collection_path.slice(prefix.length).includes('/')).map(row=>new Collection(row.collection_path));
  }
  return {collection:(path:string)=>new Collection(path),listCollections:()=>collections()};
}
export type PostgresStore = ReturnType<typeof makePostgresStore>;
let stagingPool: Pool | undefined;
export function getStagingPool() {
  const url=process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required in postgres-staging mode');
  const target=new URL(url);
  if (!['postgres:','postgresql:'].includes(target.protocol) || target.pathname !== '/attappadi_staging' || !['127.0.0.1','localhost','[::1]'].includes(target.hostname) || target.search || target.hash) throw new Error('Staging database must be attappadi_staging on localhost');
  stagingPool ??= new Pool({connectionString:url,max:8,connectionTimeoutMillis:5000,idleTimeoutMillis:30000,statement_timeout:15000});
  return stagingPool;
}

export function newStagingPostgresStore() { return makePostgresStore(getStagingPool()); }

let productionPool: Pool | undefined;
export function getProductionPool() {
  if (process.env.VERCEL || process.env.DB_BACKEND !== 'postgres-production') throw new Error('Production database restricted to self-hosted mode');
  const url=process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL required');
  const target=new URL(url);
  if (!['postgres:','postgresql:'].includes(target.protocol) || target.pathname !== '/attappadi_production' || target.username !== 'attappadi_production_app' || target.hostname !== '127.0.0.1' || target.search || target.hash) throw new Error('Production database must use the dedicated attappadi_production_app role on 127.0.0.1');
  productionPool ??= new Pool({connectionString:url,max:12,connectionTimeoutMillis:5000,idleTimeoutMillis:30000,statement_timeout:15000});
  return productionPool;
}
export function getLocalPostgresPool() {
  return process.env.DB_BACKEND === 'postgres-production' ? getProductionPool() : getStagingPool();
}
export function newLocalPostgresStore() { return makePostgresStore(getLocalPostgresPool()); }
