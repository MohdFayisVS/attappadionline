// Independent passenger mode for the Virtual Attappadi corridor.
// All vehicle positions are timetable estimates, not live GPS.
const DAY=1440;
const modulo=(n,m)=>((n%m)+m)%m;
const asId=s=>typeof s==='string'?s:s?.id;
const delta=(a,b)=>Math.abs(a-b);
export function directJourneys(db,origin,destination){
 const from=asId(origin),to=asId(destination);
 if(!from||!to||from===to)return [];
 const out=[];
 for(const trip of db?.trips||[]){
  if(!trip.id||trip.status!=='active')continue;
  const s=trip.segs||[];
  for(let i=0;i<s.length;i++){
   if(s[i].from!==from)continue;
   for(let j=i;j<s.length;j++){
    if(j>i&&(s[j-1].to!==s[j].from||s[j-1].m1!==s[j].m0||delta(s[j-1].d1,s[j].d0)>0.001))break;
    if(s[j].to===to){
     out.push({id:trip.id,operator:trip.operator,name:trip.name,type:trip.type,route:trip.route,from,to,d0:s[i].d0,d1:s[j].d1,departure:s[i].m0,arrival:s[j].m1,segs:s.slice(i,j+1)});
     break;
    }
   }
  }
 }
 return out;
}
export function nextJourneys(db,origin,destination,now){
 return directJourneys(db,origin,destination).map(j=>({...j,wait:modulo(j.departure-now,DAY)})).sort((a,b)=>a.wait-b.wait);
}
// Use distance from mapped station's corridor projection, optionally lateral offset.
// Caller may pass stationDistanceM instead for a more precise marker-distance computation.
function nearStation(position,source,radius){
 const distance=position?.stationDistanceM??Math.abs((position?.d??Infinity)-source.d);
 return Number.isFinite(distance)&&distance<=radius;
}
function matchBoarding(journeys,positions,from,now){
 return (positions||[]).flatMap(bus=>{
  if(!bus.stopped||bus.atStop!==from)return [];
  return journeys.filter(j=>bus.id===j.id&&delta(bus.d,j.d0)<10&&modulo(j.departure-now,DAY)<1).map(j=>({bus,j}));
 }).sort((a,b)=>modulo(a.j.departure-now,DAY)-modulo(b.j.departure-now,DAY))[0]||null;
}
export function createPassengerController({radiusM=20}={}){
 let current,eligible=null,last=null;
 const idle=()=>({phase:'idle',from:null,to:null,journey:null,pose:null,next:null,message:'Select a boarding stop and destination.',scheduledOnly:true});
 current=idle();
 const snapshot=()=>({...current});
 function choose(db,from,to){
  if(current.phase==='riding'||current.phase==='arrived')return snapshot();
  eligible=null;last=null;
  const journeys=directJourneys(db,from,to);
  current={...idle(),phase:journeys.length?'walking':'unavailable',from:asId(from),to:asId(to),journeyCount:journeys.length,message:journeys.length?'Walk to the boarding stop.':'No direct mapped scheduled service for these stops.'};
  return snapshot();
 }
 function update({db,now,position,positions}){
  if(!Number.isFinite(now))return snapshot();
  last={db,now,position,positions};
  if(['walking','waiting','boarding'].includes(current.phase)){
   const journeys=nextJourneys(db,current.from,current.to,now);
   current.next=journeys[0]||null;
   eligible=null;
   if(!journeys.length){current={...current,phase:'unavailable',message:'No direct mapped scheduled service for these stops.'};return snapshot()}
   if(!nearStation(position,{d:journeys[0].d0},radiusM)){
    current={...current,phase:'walking',message:'Walk to the boarding stop.'};return snapshot();
   }
   eligible=matchBoarding(journeys,positions,current.from,now);
   current={...current,phase:eligible?'boarding':'waiting',boardingBus:eligible?.bus||null,message:eligible?'Scheduled bus at this stop. Board now.':'Wait at the boarding stop for a scheduled service.'};
  }else if(current.phase==='riding'){
   const j=current.journey;
   const bus=(positions||[]).find(b=>b.id===j.id);
   const elapsed=modulo(now-current.boardedAt,DAY);
   // A rejected discontinuity must not allow the user to fly along an unmapped gap.
   const untilArrival=modulo(j.arrival-current.boardedAt,DAY);
   if(bus?.atStop===current.to&&bus.stopped&&delta(bus.d,j.d1)<10||elapsed>=untilArrival&&elapsed<DAY/2){
    current={...current,phase:'arrived',pose:{d:j.d1,direction:bus?.direction||current.pose?.direction||1,stopped:true,pull:1,atStop:j.to},message:'Destination reached. Alight here.'};
   }else if(bus&&j.segs.some(s=>bus.from===s.from&&bus.to===s.to||bus.atStop===s.from||bus.atStop===s.to)){
    current={...current,pose:{d:bus.d,direction:bus.direction,stopped:bus.stopped,pull:bus.pull,atStop:bus.atStop},message:'Riding scheduled bus.'};
   }else current={...current,message:'Scheduled position temporarily unavailable. Stay on the bus.'};
  }
  return snapshot();
 }
 function board(){
  // Recheck the last observed bus and source proximity; an expired offer is invalidated by update().
  if(current.phase!=='boarding'||!eligible||!last)return snapshot();
  const {j,bus}=eligible;
  current={...current,phase:'riding',journey:j,boardedAt:last.now,boardingBus:null,pose:{d:bus.d,direction:bus.direction,stopped:bus.stopped,pull:bus.pull,atStop:bus.atStop},message:'Riding scheduled bus.'};
  eligible=null;return snapshot();
 }
 function alight(){
  if(current.phase!=='arrived')return snapshot();
  current={...current,phase:'completed',message:'You have alighted at your destination.'};return snapshot();
 }
 function reset(){current=idle();eligible=null;last=null;return snapshot()}
 return {choose,update,board,alight,reset,getState:snapshot};
}
