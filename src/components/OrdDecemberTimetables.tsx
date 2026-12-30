import { useState } from 'react';
import { adminFetch } from '../services/adminAuth';
import type { BusRouteItem } from '../types';
import { ksrtcOrdRoutes, obsoletePalakkadOutbound, legacyAnaikkattiPalakkad, otherObsoleteOrd, sameOrdSchedule, legacyMatches, isOrdinalKsrtc } from '../data/ksrtcOrd20261231';

type RegistryRoute=Pick<BusRouteItem,'routeEn'|'routeMl'|'routeTa'> & {id:string};
const jsonHeaders={'Content-Type':'application/json'};
const norm=(s:string)=>s.toLowerCase().replace(/\s+/g,'').replace(/–/g,'-');
const endpointKey=(r:BusRouteItem)=>`${norm(r.list[0]?.typeEn||'')}|${r.list[0]?.time}|${norm(r.list.at(-1)?.typeEn||'')}`;
export default function OrdDecemberTimetables({refresh}:{refresh:()=>void}) {
 const [expanded,setExpanded]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[done,setDone]=useState(false);
 const publish=async()=>{
  if(busy)return;
  setBusy(true);setDone(false);setMessage('Checking the saved Ordinary timetables…');
  let confirmed=0,removed=0;
  try {
   const [busRes,regRes]=await Promise.all([adminFetch('/api/busroutes',{cache:'no-store'}),adminFetch('/api/routes',{cache:'no-store'})]);
   if(!busRes.ok||!regRes.ok)throw Error('Unable to load existing timetables. Sign in and retry.');
   const existing:BusRouteItem[]=await busRes.json(),registry:RegistryRoute[]=await regRes.json();
   if(!Array.isArray(existing)||!Array.isArray(registry))throw Error('Unexpected timetable response.');
   const plannedRetire=[...obsoletePalakkadOutbound.map(([id,time])=>({id,time,from:'Palakkad',to:'Anaikatty'})),...legacyAnaikkattiPalakkad.map(([id,time])=>({id,time,from:'Anaikatty',to:'Palakkad'})),...otherObsoleteOrd.map(([id,time,from,to])=>({id,time,from,to}))];
   // Validate all changed/deleted IDs and potential duplicates before making any write.
   for(const old of plannedRetire){const actual=existing.find(r=>r.id===old.id);if(actual&&!legacyMatches(actual,old.time,old.from,old.to))throw Error(`Legacy route changed: ${old.from} ${old.time}. Review before removal.`);}
   const retireIds=new Set<string>(plannedRetire.map(x=>x.id));
   const checkedIds=new Set<string>();
   const approvedIds=new Set(ksrtcOrdRoutes.map(r=>r.id));
   if(existing.some(r=>isOrdinalKsrtc(r)&&!retireIds.has(r.id)&&!approvedIds.has(r.id)))throw Error('An additional Ordinary KSRTC record was added after the review. Review before replacing.');
   for(const r of ksrtcOrdRoutes){
    if(checkedIds.has(r.id))throw Error('Duplicated draft ID.');checkedIds.add(r.id);
    const sameId=existing.find(x=>x.id===r.id);
    if(sameId&&!sameOrdSchedule(sameId,r))throw Error(`Existing draft ID has different data: ${r.routeEn} ${r.list[0].time}.`);
    if(existing.some(x=>x.id!==r.id&&!retireIds.has(x.id)&&isOrdinalKsrtc(x)&&endpointKey(x)===endpointKey(r)))throw Error(`Review possible duplicate: ${r.routeEn} ${r.list[0].time}.`);
   }
   for(const r of ksrtcOrdRoutes){
    if(existing.some(x=>x.id===r.id&&sameOrdSchedule(x,r))){confirmed++;continue;}
    if(!registry.some(x=>norm(x.routeEn)===norm(r.routeEn))){
     const res=await adminFetch('/api/routes',{method:'POST',headers:jsonHeaders,body:JSON.stringify({routeEn:r.routeEn,routeMl:r.routeMl,routeTa:r.routeTa})});
     if(!res.ok)throw Error(`Could not register ${r.routeEn} (HTTP ${res.status}).`);
     registry.push(await res.json());
    }
    const res=await adminFetch('/api/busroutes',{method:'POST',headers:jsonHeaders,body:JSON.stringify(r)});
    if(!res.ok)throw Error(`Could not save ${r.routeEn} ${r.list[0].time} (HTTP ${res.status}). Reload and check before retrying.`);
    const saved=await res.json();if(!sameOrdSchedule(saved,r)||saved.id!==r.id)throw Error(`Unexpected save response for ${r.id}; check saved records before retrying.`);
    existing.push(saved);confirmed++;setMessage(`Saved ${confirmed} of ${ksrtcOrdRoutes.length} new schedules.`);
   }
   // Confirm every new record from a fresh read before retiring old ones.
   const beforeRetire=await adminFetch('/api/busroutes',{cache:'no-store'});if(!beforeRetire.ok)throw Error('Unable to verify new records; no obsolete records removed.');
   const latest:BusRouteItem[]=await beforeRetire.json();
   if(!ksrtcOrdRoutes.every(r=>latest.some(x=>x.id===r.id&&sameOrdSchedule(x,r))))throw Error('New timetable verification incomplete; no obsolete records removed.');
   for(const old of plannedRetire){
    const actual=latest.find(r=>r.id===old.id);if(!actual)continue;
    if(!legacyMatches(actual,old.time,old.from,old.to))throw Error('Legacy service changed during import. No further removals made.');
    const res=await adminFetch(`/api/busroutes/${encodeURIComponent(old.id)}`,{method:'DELETE'});
    if(!res.ok)throw Error(`Could not remove outdated ${old.from} ${old.time}. Check before retrying.`);
    removed++;
   }
   const finalRes=await adminFetch('/api/busroutes',{cache:'no-store'});if(!finalRes.ok)throw Error('Unable to verify resulting published timetable.');
   const final:BusRouteItem[]=await finalRes.json();
   if(!ksrtcOrdRoutes.every(r=>final.some(x=>x.id===r.id&&sameOrdSchedule(x,r)))||plannedRetire.some(old=>final.some(x=>x.id===old.id)))throw Error('Final verification incomplete. Check saved records; imports are resumable.');
   setMessage(`Verified all ${ksrtcOrdRoutes.length} ORD schedules; removed ${removed} outdated records in this run. Other operators and classes unchanged.`);setDone(true);
  } catch(e){setMessage(`${confirmed}/${ksrtcOrdRoutes.length} saved or confirmed; ${removed} old records removed. ${e instanceof Error?e.message:'Import failed.'}`);}
  finally{setBusy(false);refresh();}
 };
 return <section className="rounded-xl border border-[#8dc63f] bg-[#f5faed] p-4 text-sm space-y-3">
  <h3 className="font-black text-[#202020]">KSRTC ORD · 31 DEC 2026</h3>
  <p className="text-xs text-slate-600">50 supplied start times; later stops and arrivals explicitly marked ≈. Replaces the nine known older KSRTC Ordinary records. All other operators and service types remain untouched.</p>
  <button type="button" onClick={()=>setExpanded(!expanded)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold">{expanded?'Hide ORD timetable review':'Review 50 ORD schedules'}</button>
  {expanded&&<><div className="space-y-2 max-h-96 overflow-y-auto">{ksrtcOrdRoutes.map(r=><details key={r.id} className="rounded-lg border bg-white p-2"><summary className="cursor-pointer text-xs font-bold">{r.routeEn} · {r.list[0].time}</summary>{r.list.map((s,i)=><div className="py-1 text-xs" key={i}>{s.time} · {s.typeEn}</div>)}</details>)}</div>
  <button type="button" disabled={busy||done} onClick={()=>void publish()} className="rounded-lg bg-[#202020] px-4 py-2 font-bold text-[#ffe500] disabled:opacity-50">{busy?'Publishing ORD…':done?'ORD import verified':'Publish 50 ORD schedules'}</button></>}
  {message&&<p role="status" className="text-xs font-bold">{message}</p>}
 </section>;
}
