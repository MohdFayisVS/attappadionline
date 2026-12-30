import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { makePostgresStore, postgresIncrement, newStagingPostgresStore } from '../api/postgresStore.js';

test('PostgreSQL staging adapter preserves localized content, query semantics and atomic writes', async () => {
  const pg = new PGlite();
  try {
    await pg.exec(`CREATE SCHEMA migration; CREATE TABLE migration.firestore_documents(path text COLLATE "C" PRIMARY KEY, collection_path text COLLATE "C" NOT NULL, document_id text COLLATE "C" NOT NULL, data jsonb NOT NULL, UNIQUE(collection_path,document_id), CHECK(path=collection_path||'/'||document_id));`);
    const db=makePostgresStore(pg);
    const news=db.collection('news');
    await news.doc('old').set({titleMl:'അട്ടപ്പാടി',titleTa:'அட்டப்பாடி',titleEn:'Attappadi',publishedAt:'2026-12-22T10:00:00',category:'latest',views:0,isSlide:true});
    await news.doc('new').set({titleMl:'പുതിയ വാർത്ത',publishedAt:'2026-12-23T10:00:00',category:'breaking',isSlide:false,image:'data:image/jpeg;base64,AA==',views:10});
    await news.doc('missing-date').set({titleEn:'Undated',isSlide:'true'});
    assert.equal((await news.doc('old').get()).data()?.titleTa,'அட்டப்பாடி');
    assert.deepEqual((await news.orderBy('publishedAt','desc').limit(1).get()).docs.map(x=>x.id),['new']);
    assert.deepEqual((await news.where('publishedAt','>=','2026-12-23T00:00:00').where('publishedAt','<','2026-12-24T00:00:00').get()).docs.map(x=>x.id),['new']);
    assert.deepEqual((await news.where('publishedAt','<','2026-12-23T00:00:00').orderBy('publishedAt','desc').limit(10).get()).docs.map(x=>x.id),['old']);
    assert.equal((await news.where('category','==','breaking').count().get()).data().count,1);
    assert.deepEqual((await news.where('isSlide','==',true).get()).docs.map(x=>x.id),['old']);
    const opinions=db.collection('opinions');
    await opinions.doc('hidden').set({approved:false,content:'private draft'});
    await opinions.doc('approved').set({approved:true});
    await opinions.doc('string').set({approved:'true'});
    assert.deepEqual((await opinions.where('approved','==',true).get()).docs.map(x=>x.id),['approved']);
    await Promise.all(Array.from({length:20}, ()=>news.doc('new').update({views:postgresIncrement(1)})));
    await news.doc('new').update({titleEn:'Updated'});
    assert.equal((await news.doc('new').get()).data()?.views,30);
    assert.equal((await news.doc('new').get()).data()?.image,'data:image/jpeg;base64,AA==');
    await news.doc('new').set({publishedAt:'2026-12-23T10:00:00'});
    assert.equal((await news.doc('new').get()).data()?.views,undefined);
    const chart=db.collection('stationChart');
    await chart.doc('current').set({nodes:[{nameMl:'അഗളി',nameTa:'அகலி'}],lines:[{from:'a',to:'b'}]});
    assert.equal((await chart.doc('current').get()).data()?.nodes[0].nameMl,'അഗളി');
    await db.collection('stationChart/current/revisions').doc('one').set({version:1});
    assert.deepEqual((await chart.doc('current').listCollections()).map(c=>c.path),['stationChart/current/revisions']);
    assert.deepEqual((await db.listCollections()).map(c=>c.path),['news','opinions','stationChart']);
    await news.doc('old').delete();
    assert.equal((await news.doc('old').get()).exists,false);
    await assert.rejects(news.doc('old').update({views:postgresIncrement(1)}),{code:5});
    assert.throws(()=>news.where('x;DROP TABLE','==',1),/Unsupported query/);
    await assert.rejects(news.doc('new').update({'a.b':1}),/Unsupported update key/);
  } finally { await pg.close(); }
});
test('staging guard rejects production or external DB before connecting', () => {
  const previous=process.env.DATABASE_URL;
  try {
    for(const url of ['postgresql://user:pass@localhost/production','postgresql://user:pass@example.com/attappadi_staging','postgresql://user:pass@localhost/attappadi_staging?options=foo']) { process.env.DATABASE_URL=url; assert.throws(()=>newStagingPostgresStore(),/Staging database/); }
  } finally { if(previous === undefined) delete process.env.DATABASE_URL; else process.env.DATABASE_URL=previous; }
});

test('production pool rejects staging database, remote hosts, and incorrect database role',async()=>{
  const {getProductionPool}=await import('../api/postgresStore.js');
  const prior={DB_BACKEND:process.env.DB_BACKEND,DATABASE_URL:process.env.DATABASE_URL,VERCEL:process.env.VERCEL};
  try{
    process.env.DB_BACKEND='postgres-production';delete process.env.VERCEL;
    for(const url of ['postgresql://attappadi_production_app:p@127.0.0.1/attappadi_staging','postgresql://wrong:p@127.0.0.1/attappadi_production','postgresql://attappadi_production_app:p@external.example/attappadi_production']){process.env.DATABASE_URL=url;assert.throws(getProductionPool,/Production database/);}
  }finally{for(const [k,v] of Object.entries(prior)){if(v===undefined)delete process.env[k];else process.env[k]=v;}}
});
