import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import session from 'express-session';
import { localAuthConfig, installLocalAdminRoutes, makeAdminHash, verifyAdminPassword } from '../api/localAdminAuth.js';
import type { AddressInfo } from 'node:net';

test('salted scrypt hashes and verifies without disclosing passwords',async()=>{
  const password='A staging password - long';
  const first=await makeAdminHash(password), second=await makeAdminHash(password);
  assert.notEqual(first,second);
  assert.ok(!first.includes(password));
  assert.equal(await verifyAdminPassword(password,first),true);
  assert.equal(await verifyAdminPassword('wrong',first),false);
  await assert.rejects(makeAdminHash('short'));
});

test('local session requires valid password, cookie and same-origin mutations; logout revokes token',async()=>{
  const app=express(); app.use(express.json({limit:'4kb'}));
  const hash=await makeAdminHash('Some strong testing phrase');
  const origin='http://127.0.0.1:3000';
  const guard=installLocalAdminRoutes(app,{email:'editor@example.com',hash,secret:'a'.repeat(64),origin,secure:false},new session.MemoryStore());
  app.get('/api/admin/session',guard,(_req,res)=>res.json({authorized:true}));
  app.put('/api/station-chart',guard,(_req,res)=>res.json({saved:true}));
  const server=app.listen(0,'127.0.0.1');
  await new Promise<void>(resolve=>server.once('listening',resolve));
  const base=`http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const send=(path:string, init:RequestInit={})=>fetch(base+path,init);
  const login=(email:string,password:string,from=origin)=>send('/api/admin/login',{method:'POST',headers:{Origin:from,'Content-Type':'application/json'},body:JSON.stringify({email,password})});
  try {
    assert.equal((await send('/api/admin/session')).status,401);
    assert.equal((await login('wrong@example.com','Some strong testing phrase')).status,401);
    assert.equal((await login('editor@example.com','wrong')).status,401);
    assert.equal((await login('editor@example.com','Some strong testing phrase','https://example.net')).status,403);
    const response=await login('editor@example.com','Some strong testing phrase');
    assert.equal(response.status,200); const setCookie=response.headers.get('set-cookie')!;
    assert.match(setCookie,/HttpOnly/i);assert.match(setCookie,/SameSite=Strict/i);
    const cookie=setCookie.split(';')[0];
    assert.equal((await send('/api/admin/session',{headers:{Cookie:cookie}})).status,200);
    assert.equal((await send('/api/station-chart',{method:'PUT',headers:{Cookie:cookie,Origin:'https://example.net'}})).status,403);
    assert.equal((await send('/api/station-chart',{method:'PUT',headers:{Cookie:cookie,Origin:origin}})).status,200);
    assert.equal((await send('/api/admin/logout',{method:'POST',headers:{Cookie:cookie,Origin:origin}})).status,200);
    assert.equal((await send('/api/admin/session',{headers:{Cookie:cookie}})).status,401);
  } finally { await new Promise<void>((resolve,reject)=>server.close(err=>err?reject(err):resolve())); }
});

test('local auth configuration fails closed outside staging or on insecure public HTTP',async()=>{
  const values={AUTH_BACKEND:process.env.AUTH_BACKEND,DB_BACKEND:process.env.DB_BACKEND,LOCAL_ADMIN_EMAIL:process.env.LOCAL_ADMIN_EMAIL,LOCAL_ADMIN_PASSWORD_HASH:process.env.LOCAL_ADMIN_PASSWORD_HASH,LOCAL_ADMIN_SESSION_SECRET:process.env.LOCAL_ADMIN_SESSION_SECRET,LOCAL_ADMIN_ORIGIN:process.env.LOCAL_ADMIN_ORIGIN,VERCEL:process.env.VERCEL};
  try {
    Object.assign(process.env,{AUTH_BACKEND:'local-staging',DB_BACKEND:'postgres-staging',LOCAL_ADMIN_EMAIL:'editor@example.com',LOCAL_ADMIN_PASSWORD_HASH:await makeAdminHash('Some strong testing phrase'),LOCAL_ADMIN_SESSION_SECRET:'a'.repeat(64),LOCAL_ADMIN_ORIGIN:'http://example.com'});
    delete process.env.VERCEL;
    assert.throws(localAuthConfig,/HTTPS origin/);
    process.env.LOCAL_ADMIN_ORIGIN='https://example.com';assert.equal(localAuthConfig().secure,true);
    process.env.DB_BACKEND='firestore';assert.throws(localAuthConfig,/restricted/);
    process.env.DB_BACKEND='postgres-staging';process.env.VERCEL='1';assert.throws(localAuthConfig,/restricted/);
  }finally{for(const [k,v] of Object.entries(values)){if(v===undefined)delete process.env[k];else process.env[k]=v;}}
});

test('production local auth refuses HTTP, wrong domains and non-production configurations',async()=>{
  const values={...process.env};
  try {
    Object.assign(process.env,{AUTH_BACKEND:'local-production',DB_BACKEND:'postgres-production',NODE_ENV:'production',LOCAL_ADMIN_EMAIL:'editor@example.com',LOCAL_ADMIN_PASSWORD_HASH:await makeAdminHash('Production strong testing phrase'),LOCAL_ADMIN_SESSION_SECRET:'a'.repeat(64),LOCAL_ADMIN_ORIGIN:'https://www.attappadionline.in'});
    delete process.env.VERCEL;
    assert.equal(localAuthConfig().secure,true);
    for(const origin of ['http://127.0.0.1:3300','https://attappadionline.in','https://other.example']) {process.env.LOCAL_ADMIN_ORIGIN=origin;assert.throws(localAuthConfig,/Production admin/);}
    process.env.LOCAL_ADMIN_ORIGIN='https://www.attappadionline.in';process.env.DB_BACKEND='postgres-staging';assert.throws(localAuthConfig,/restricted/);
  }finally{for(const k of Object.keys(process.env)) if(!(k in values)) delete process.env[k];Object.assign(process.env,values);}
});
