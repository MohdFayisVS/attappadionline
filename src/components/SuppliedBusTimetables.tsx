import { useState } from "react";
import ThroughDecemberTimetables from "./ThroughDecemberTimetables";
import OrdDecemberTimetables from "./OrdDecemberTimetables";
import { adminFetch } from "../services/adminAuth";
import { busIdentity, busStatusLabel } from "../utils/busService";
import type { BusRouteItem } from "../types";
import drafts from "../data/suppliedBusTimetables.json";

type Draft = { mode: "add" | "update"; route: BusRouteItem };
const supplied = drafts as Draft[];
type RegisteredRoute = Pick<BusRouteItem,"routeEn"|"routeMl"|"routeTa"> & {id:string};

export default function SuppliedBusTimetables({ refresh }: {refresh:()=>void}) {
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [done,setDone] = useState<string[]>([]);
  const [expanded,setExpanded] = useState(false);

  const publish = async () => {
    if (busy) return;
    setBusy(true);
    setMessage("Checking saved timetables…");
    const completed: string[] = [];
    try {
      const [busResponse,routeResponse] = await Promise.all([adminFetch("/api/busroutes"),adminFetch("/api/routes")]);
      if (!busResponse.ok || !routeResponse.ok) throw new Error("Unable to read saved routes. Sign in before importing.");
      const existing:BusRouteItem[] = await busResponse.json();
      const registry:RegisteredRoute[] = await routeResponse.json();
      if (!Array.isArray(existing) || !Array.isArray(registry)) throw new Error("Unexpected timetable response.");
      // Validate the single replacement before any write; never overwrite unrelated data.
      const replacement = supplied.find(item=>item.mode==="update")!.route;
      const old = existing.find(item=>item.id===replacement.id);
      const hasSameTimings = (a:BusRouteItem,b:BusRouteItem) => a.routeEn === b.routeEn && a.list.length === b.list.length && a.list.every((s,i)=>s.typeEn===b.list[i].typeEn && s.time===b.list[i].time);
      if (!old || (!hasSameTimings(old,replacement) && (old.type !== "KSRTC" || old.list[0]?.typeEn !== "Mannarkkad" || old.list[0]?.time !== "08:30" || old.list.at(-1)?.typeEn !== "Coimbatore" || old.list.at(-1)?.time !== "11:50"))) throw new Error("The existing 08:30 Mannarkkad trip has changed. Review before replacing it.");
      for (const {route,mode} of supplied) {
        const saved=existing.find(r=>r.id===route.id);
        if (saved && hasSameTimings(saved,route)) {
          completed.push(route.id);setDone([...completed]);continue;
        }
        if (mode==="add" && saved) throw new Error(`Import ID already exists with different timings: ${route.routeEn}.`);
        // Avoid duplicates even if an administrator has manually created the same service.
        if (mode==="add" && existing.some(r=>r.type===route.type && r.list[0]?.typeEn===route.list[0].typeEn && r.list[0]?.time===route.list[0].time && r.list.at(-1)?.typeEn===route.list.at(-1)?.typeEn)) {
          throw new Error(`Possible duplicate: ${route.routeEn} ${route.list[0].time}. Review the existing record.`);
        }
        if (!registry.some(r=>r.routeEn===route.routeEn)) {
          const result=await adminFetch("/api/routes",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({routeEn:route.routeEn,routeMl:route.routeMl,routeTa:route.routeTa})});
          if (!result.ok) throw new Error(`Could not register ${route.routeEn}.`);
          registry.push(await result.json());
        }
        const response=await adminFetch(mode==="update"?`/api/busroutes/${encodeURIComponent(route.id)}`:"/api/busroutes",{method:mode==="update"?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(route)});
        if (!response.ok) throw new Error(`Could not save ${route.routeEn}. Check the saved list before retrying.`);
        completed.push(route.id);setDone([...completed]);
        setMessage(`Saved ${completed.length} of ${supplied.length} schedules.`);
      }
      setMessage(`Imported all ${supplied.length} schedules. Review the live timetable below.`);
    } catch (error) {
      setMessage(`${completed.length} of ${supplied.length} confirmed. ${error instanceof Error?error.message:"Import failed"}`);
    } finally {
      setBusy(false);refresh();
    }
  };

  return <div className="space-y-4"><ThroughDecemberTimetables refresh={refresh}/><OrdDecemberTimetables refresh={refresh}/><section className="rounded-xl border border-[#8dc63f] bg-[#f5faed] p-4 text-sm space-y-3">
    <h3 className="font-black text-[#202020]">SUPPLIED TIMETABLES · Review & import</h3>
    <p className="text-xs text-slate-600">12 dated community schedules. Existing matching Thamarassery service is extended, not duplicated. Ponkunnam is temporarily stopped. Conflicting or unverified schedules remain searchable but are not treated as upcoming services.</p>
    <button type="button" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold" onClick={()=>setExpanded(v=>!v)}>{expanded?"Hide timetable review":"Review all 12 schedules"}</button>
    {expanded && <div className="space-y-2 max-h-[540px] overflow-y-auto">
      {supplied.map(({route,mode})=><details key={route.id} className="rounded-lg border bg-white p-3">
        <summary className="cursor-pointer text-xs font-bold">{route.routeEn} · {route.list[0].time} · {busIdentity(route.type,route.privateBusName,route.busTypeEn)} {busStatusLabel(route.serviceStatus) && <span className="text-red-700">· {busStatusLabel(route.serviceStatus)}</span>} {done.includes(route.id)?"✓":mode==="update"?" · Update":" · New"}</summary>
        <p className="mt-2 text-xs text-slate-500">{route.frequencyEn}</p>
        {route.list.map((stop,i)=><div key={i} className="flex gap-2 text-xs py-1"><strong>{stop.time}</strong>{stop.typeEn} · {stop.typeMl} · {stop.typeTa}</div>)}
      </details>)}
    </div>}
    {expanded && <button type="button" disabled={busy || done.length===supplied.length} onClick={()=>void publish()} className="rounded-lg bg-[#202020] px-4 py-2 font-bold text-[#ffe500] disabled:opacity-50">{busy?"Importing…":done.length===supplied.length?"Imported":"Publish reviewed timetables"}</button>}
    {message && <p role="status" className="text-xs font-bold text-slate-800">{message}</p>}
  </section></div>;
}
