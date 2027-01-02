import express from 'express';
import { createPresenceStore } from './presence-store.mjs';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
export function installVirtualPresence(app,{origins=['https://www.attappadionline.in','https://attappadionline.in']}={}) {
 const router=express.Router(),store=createPresenceStore();
 let windowStart=Date.now(),writes=0,joins=0;
 router.use((req,res,next)=>{
  res.set('Cache-Control','private, no-store');
  if(req.method!=='POST'||!origins.includes(req.get('Origin'))||!['same-origin',undefined].includes(req.get('Sec-Fetch-Site')))return res.status(403).json({error:'Same-origin POST required'});
  if(!req.is('application/json'))return res.status(415).json({error:'JSON required'});
  const now=Date.now();if(now-windowStart>=60000){windowStart=now;joins=writes=0}
  if(++writes>5000|| (req.path==='/join'&&++joins>100))return res.status(429).json({error:'Busy'});
  next();
 });
 // nginx overwrites X-Real-IP in the self-hosted setup; do not trust arbitrary forwarded headers.
 const ipKey=req=>{const remote=req.socket.remoteAddress||'';const local=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(remote);return ipKeyGenerator(local?(req.get('X-Real-IP')||remote):remote)};
 router.post('/join',rateLimit({windowMs:60000,limit:12,standardHeaders:'draft-7',legacyHeaders:false,keyGenerator:ipKey,validate:{keyGeneratorIpFallback:false},handler:(_req,res)=>res.status(429).json({error:'Please retry later'})}),express.json({limit:'1kb'}),(_req,res)=>{const {status,...result}=store.join();res.status(status).json(result)});
 const key=req=>{const m=/^Bearer ([A-Za-z0-9_-]{32})$/.exec(req.get('Authorization')||'');return m?.[1]};
 router.post('/sync',express.json({limit:'1kb'}),(req,res)=>{const {status,...result}=store.sync(key(req),req.body?.position,req.body?.phrase);res.status(status).json(result)});
 router.post('/leave',express.json({limit:'1kb'}),(req,res)=>{const {status,...result}=store.leave(key(req));res.status(status).json(result)});
 router.use((err,_req,res,_next)=>res.status(err.status===413?413:400).json({error:'Invalid request'}));
 app.use('/api/virtual-presence',router);
}
