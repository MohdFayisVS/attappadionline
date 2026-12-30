import { useState } from 'react';
import type { BusRouteItem } from '../types';
import { adminFetch } from '../services/adminAuth';
import { ksrtcThroughRoutes } from '../data/ksrtcThrough20261231';
import { isOrdinalKsrtc, sameOrdSchedule } from '../data/ksrtcOrd20261231';
const headers={'Content-Type':'application/json'};
type Registered=Pick<BusRouteItem,'routeEn'|'routeMl'|'routeTa'> & {id:string};
const norm=(s:string)=>s.toLowerCase().replace(/[^a-z]/g,'');
const key=(r:BusRouteItem)=>[norm(r.list[0]?.typeEn||''),r.list[0]?.time,norm(r.list.at(-1)?.typeEn||'')].join('|');
export default function ThroughDecemberTimetables({refresh}:{refresh:()=>void}){
 const [expanded,setExpanded]=useState(false),[busy,setBusy]=useState(false),[done,setDone]=useState(false),[message,setMessage]=useState('');
 const publish=async()=>{
  if(busy)return;setBusy(true);setMessage('Checking eight additional schedules…');
  try{
   const [br,rr]=await Promise.all([adminFetch('/api/busroutes',{cache:'no-store'}),adminFetch('/api/routes',{cache:'no-store'})]);
   if(!br.ok||!rr.ok)throw Error('Unable to load existing timetables.');
   const existing:BusRouteItem[]=await br.json(),registered:Registered[]=await rr.json();
   for(const r of ksrtcThroughRoutes){
    if(existing.some(x=>x.id===r.id&&!sameOrdSchedule(x,r)))throw Error('Existing record has different data: '+r.id);
    if(existing.some(x=>x.id!==r.id&&isOrdinalKsrtc(x)&&key(x)===key(r)))throw Error('Possible duplicate: '+r.routeEn+' '+r.list[0].time);
   }
   let confirmed=0;
   for(const r of ksrtcThroughRoutes){
    if(existing.some(x=>x.id===r.id)){confirmed++;continue;}
    if(!registered.some(x=>norm(x.routeEn)===norm(r.routeEn))){
     const res=await adminFetch('/api/routes',{method:'POST',headers,body:JSON.stringify({routeEn:r.routeEn,routeMl:r.routeMl,routeTa:r.routeTa})});
     if(!res.ok)throw Error('Route registration failed: '+r.routeEn);registered.push(await res.json());
    }
    const res=await adminFetch('/api/busroutes',{method:'POST',headers,body:JSON.stringify(r)});
    if(!res.ok)throw Error('Save failed: '+r.routeEn+' '+r.list[0].time);
    const s=await res.json();if(s.id!==r.id||!sameOrdSchedule(s,r))throw Error('Unexpected save response: '+r.id);
    confirmed++;setMessage(`Confirmed ${confirmed}/8 schedules.`);
   }
   const res=await adminFetch('/api/busroutes',{cache:'no-store'});if(!res.ok)throw Error('Could not verify records.');
   const final:BusRouteItem[]=await res.json();
   if(!ksrtcThroughRoutes.every(r=>final.some(s=>s.id===r.id&&sameOrdSchedule(s,r))))throw Error('Verification incomplete; check existing records before retry.');
   setMessage('Verified eight additional ORD services, including 05:00 Pudur to Palakkad. No previous schedules changed.');setDone(true);
  }catch(e){setMessage(e instanceof Error?e.message:'Import failed.');}finally{setBusy(false);refresh();}
 };
 return <section className="rounded-xl border border-[#8dc63f] bg-[#f5faed] p-4 text-sm space-y-3">
  <h3 className="font-black">KSRTC ORD · ADDITIONAL THROUGH SERVICES</h3><p className="text-xs text-slate-600">Eight additional departures from Kongad, Palakkad, Mettupalayam and Pudur. Intermediate times are estimates. Excludes both already listed Palakkad to Anaikatty departures. No deletions or replacements.</p>
  <button type="button" className="rounded-lg border bg-white px-3 py-2 font-bold text-xs" onClick={()=>setExpanded(!expanded)}>{expanded?'Hide eight service review':'Review eight additional services'}</button>
  {expanded&&<><div className="space-y-2 max-h-96 overflow-y-auto">{ksrtcThroughRoutes.map(r=><details key={r.id} className="rounded-lg border bg-white p-2"><summary className="cursor-pointer text-xs font-bold">{r.routeEn} · {r.list[0].time}</summary>{r.list.map((s,i)=><div key={i} className="py-1 text-xs">{s.time} · {s.typeEn}</div>)}</details>)}</div><button type="button" disabled={busy||done} className="rounded-lg bg-[#202020] px-4 py-2 font-bold text-[#ffe500] disabled:opacity-50" onClick={()=>void publish()}>{busy?'Publishing eight…':done?'Eight services verified':'Publish eight additional ORD services'}</button></>}
  {message&&<p role="status" className="text-xs font-bold">{message}</p>}
 </section>;
}
