import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import type { Express, Request, Response, NextFunction } from 'express';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { rateLimit } from 'express-rate-limit';
import { getLocalPostgresPool } from './postgresStore.js';

const scryptAsync = (password:string,salt:Buffer) => new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,64,settings,(error,key)=>error?reject(error):resolve(key)));
const settings = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const cookieName = (secure:boolean) => secure ? '__Host-attappadi_admin' : 'attappadi_staging_admin';
const TTL_MS = 8 * 60 * 60 * 1000;
declare module 'express-session' {
  interface SessionData { localAdmin?: string; }
}
export async function makeAdminHash(password:string) {
  if (password.length < 14 || Buffer.byteLength(password) > 1024) throw new Error('Use a password between 14 and 1024 bytes');
  const salt=randomBytes(16);
  const hash=await scryptAsync(password,salt);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}
function parseHash(hash:string) {
  const match=/^scrypt\$([a-f0-9]{32})\$([a-f0-9]{128})$/.exec(hash);
  if(!match) throw new Error('Invalid admin password hash');
  return {salt:Buffer.from(match[1],'hex'),hash:Buffer.from(match[2],'hex')};
}
export async function verifyAdminPassword(password:string,encoded:string) {
  if (typeof password !== 'string' || Buffer.byteLength(password)>1024) return false;
  const {salt,hash}=parseHash(encoded);
  const computed=await scryptAsync(password,salt);
  return timingSafeEqual(hash,computed);
}
export type AuthConfig={ email:string; hash:string; secret:string; origin:string; secure:boolean };
export const usingLocalAuth=()=>['local-staging','local-production'].includes(process.env.AUTH_BACKEND || '');
export function localAuthConfig(): AuthConfig {
  const production = process.env.AUTH_BACKEND === 'local-production';
  if (!usingLocalAuth() || process.env.DB_BACKEND !== (production ? 'postgres-production' : 'postgres-staging') || process.env.VERCEL) throw new Error('Local sign-in is restricted to matching self-hosted mode');
  const email=(process.env.LOCAL_ADMIN_EMAIL || '').trim().toLowerCase(), hash=process.env.LOCAL_ADMIN_PASSWORD_HASH || '', secret=process.env.LOCAL_ADMIN_SESSION_SECRET || '', origin=process.env.LOCAL_ADMIN_ORIGIN || '';
  if (!/^[^\s@]+@[^\s@]+$/.test(email) || !/^[0-9a-f]{64,}$/.test(secret)) throw new Error('Local admin email and random session secret required');
  parseHash(hash);
  const url=new URL(origin);
  if(url.origin!==origin || !(url.protocol==='https:' || (url.protocol==='http:' && ['127.0.0.1','localhost','[::1]'].includes(url.hostname)))) throw new Error('Admin origin must be an HTTPS origin or local SSH tunnel');
  if (production && (origin !== 'https://www.attappadionline.in' || process.env.NODE_ENV !== 'production')) throw new Error('Production admin requires canonical HTTPS origin and production mode');
  return {email,hash,secret,origin,secure:url.protocol==='https:'};
}
function requireOrigin(config:AuthConfig,req:Request,res:Response,next:NextFunction) {
  // Browser mutation requests must originate from the exact admin site; no CORS or wildcard trust.
  if (req.get('origin')!==config.origin) return res.status(403).json({error:'Invalid request origin'});
  next();
}
export function localAdminGuard(config:AuthConfig) {
  return (req:Request,res:Response,next:NextFunction)=>{
    if(req.session?.localAdmin !== config.email) return res.status(401).set('Cache-Control','private, no-store').json({error:'Authentication required'});
    if(!['GET','HEAD','OPTIONS'].includes(req.method)) return requireOrigin(config,req,res,next);
    next();
  };
}
export function installLocalAdminRoutes(app:Express,config:AuthConfig,store:session.Store) {
  // Only the explicitly trusted loopback Nginx proxy is allowed to set proxy headers.
  app.set('trust proxy','loopback');
  const cookie = {httpOnly:true,secure:config.secure,sameSite:'strict' as const,maxAge:TTL_MS,path:'/'};
  const cookieOptions = {name:cookieName(config.secure),secret:config.secret,store,resave:false,saveUninitialized:false,rolling:false,cookie};
  // Session middleware only touches admin routes and privileged writes; mounting it on /api is safe because
  // anonymous reads use saveUninitialized:false and do not create or persist sessions.
  app.use('/api',session(cookieOptions));
  const attemptLimit=rateLimit({windowMs:15*60*1000,limit:10,standardHeaders:'draft-8',legacyHeaders:false,message:{error:'Too many sign-in attempts. Try again later.'}});
  const globalLimit=rateLimit({windowMs:60*1000,limit:30,keyGenerator:()=> 'all-admin-logins',standardHeaders:false,legacyHeaders:false,message:{error:'Too many sign-in attempts. Try again later.'}});
  app.post('/api/admin/login',globalLimit,attemptLimit,(req,res,next)=>requireOrigin(config,req,res,next),async(req,res)=>{
    res.set('Cache-Control','private, no-store');
    if(!req.is('application/json')) return res.status(415).json({error:'JSON required'});
    const {email,password}=req.body || {};
    if (typeof email!=='string'||typeof password!=='string'||email.length>320||Buffer.byteLength(password)>1024) return res.status(401).json({error:'Invalid credentials'});
    const valid=await verifyAdminPassword(password,config.hash);
    if(!valid || email.trim().toLowerCase()!==config.email) return res.status(401).json({error:'Invalid credentials'});
    await new Promise<void>((resolve,reject)=>req.session.regenerate(error=>error?reject(error):resolve()));
    req.session.localAdmin=config.email;
    await new Promise<void>((resolve,reject)=>req.session.save(error=>error?reject(error):resolve()));
    return res.json({authorized:true});
  });
  app.post('/api/admin/logout',(req,res,next)=>requireOrigin(config,req,res,next),async(req,res)=>{
    res.set('Cache-Control','private, no-store');
    await new Promise<void>((resolve,reject)=>req.session.destroy(error=>error?reject(error):resolve()));
    res.clearCookie(cookieName(config.secure),{httpOnly:true,secure:cookie.secure,sameSite:'strict',path:'/'});
    return res.json({authorized:false});
  });
  return localAdminGuard(config);
}
export function enableLocalAdminAuth(app:Express) {
  const config=localAuthConfig();
  const PgStore=connectPgSimple(session);
  const store=new PgStore({pool:getLocalPostgresPool(),schemaName:'migration',tableName:'local_admin_sessions',createTableIfMissing:false});
  return installLocalAdminRoutes(app,config,store);
}
