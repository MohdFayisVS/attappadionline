import type { BusRouteItem } from "../types";
import { isTamilNaduAnaikkatti, townFrequencySchedule } from "./busService";

type Station = { id:string; nameEn:string; nameMl:string; nameTa?:string };
type Route = { id:string; routeEn:string; routeMl:string; routeTa?:string };
const compact=(value:string)=>value.replace(/\s/g,"").toUpperCase();
const legacy=(value:string)=>/^(?:A?ANAIK{1,2}ATT[IY]|ANAKKATT[IY])$/i.test(compact(value));
const coimbatore=(value:string)=>/^COIMBATORE$/i.test(compact(value));
function direction(title:string, anaikkatti:(name:string)=>boolean) {
  const parts=title.replace(/\s*\((?:KSRTC|TNSTC|TNRTC|PRIVATE)\)\s*$/i,"").split(/\s*[-–—→]\s*/).map(value=>value.trim());
  if(parts.length!==2)return null;
  if(anaikkatti(parts[0])&&coimbatore(parts[1]))return "outbound";
  if(coimbatore(parts[0])&&anaikkatti(parts[1]))return "inbound";
  return null;
}
export function planAnaikkattiTownMove(schedules:BusRouteItem[],registry:Route[],stations:Station[]) {
  const station=stations.find(item=>item.id==="ANAIKKATTI_TN"&&isTamilNaduAnaikkatti(item.nameEn));
  const updates: {id:string; direction:"outbound"|"inbound"; patch:Pick<BusRouteItem,"routeEn"|"routeMl"|"routeTa"|"list">}[]=[];
  const blocked:string[]=[];
  for(const schedule of schedules) {
    if(!/^(TNSTC|TNRTC|PRIVATE)$/i.test(schedule.type.trim()))continue;
    const way=direction(schedule.routeEn,legacy);
    if(!way)continue;
    const first=schedule.list?.[0],last=schedule.list?.at(-1);
    const frequency=townFrequencySchedule(schedule);
    const start=way==="outbound"?legacy:coimbatore,end=way==="outbound"?coimbatore:legacy;
    if(!first||!last||!start(first.typeEn)||(!end(last.typeEn)&&!(frequency&&schedule.list.length===1))) {
      blocked.push(schedule.id+": stop endpoints do not match "+schedule.routeEn);
      continue;
    }
    const route=registry.find(item=>direction(item.routeEn,isTamilNaduAnaikkatti)===way);
    if(!station?.nameMl||!station.nameTa||!route?.routeMl||!route.routeTa) {
      blocked.push(schedule.id+": register both translated TN station and route first");
      continue;
    }
    const lastIndex=schedule.list.length-1;
    const list=schedule.list.map((stop,index)=>(way==="outbound"?index===0:index===lastIndex)&&legacy(stop.typeEn)
      ?{...stop,typeEn:station.nameEn,typeMl:station.nameMl,typeTa:station.nameTa}:stop);
    const patch={routeEn:route.routeEn,routeMl:route.routeMl,routeTa:route.routeTa,list};
    updates.push({id:schedule.id,direction:way,patch});
  }
  return {updates,blocked};
}
