// Scheduled passenger simulation. These are published timetable estimates, not live GPS.
const DAY=1440,modulo=(n,m)=>((n%m)+m)%m,asId=s=>typeof s==='string'?s:s?.id,delta=(a,b)=>Math.abs(a-b);
const signedOffset=(n,m)=>modulo(n-m+DAY/2,DAY)-DAY/2;
export function directJourneys(db,origin,destination){
 const from=asId(origin),to=asId(destination);if(!from||!to||from===to)return [];
 const out=[];
 for(const trip of db?.trips||[]){if(!trip.id||trip.status!=='active')continue;const s=trip.segs||[];
  for(let i=0;i<s.length;i++){if(s[i].from!==from)continue;
   for(let j=i;j<s.length;j++){
    if(j>i&&(s[j-1].to!==s[j].from||s[j-1].m1!==s[j].m0||delta(s[j-1].d1,s[j].d0)>0.001))break;
    if(s[j].to===to){out.push({id:trip.id,operator:trip.operator,name:trip.name,type:trip.type,route:trip.route,from,to,d0:s[i].d0,d1:s[j].d1,departure:s[i].m0,arrival:s[j].m1,segs:s.slice(i,j+1)});break}
   }
  }
 }
 return out;
}
export function nextJourneys(db,origin,destination,now){
 return directJourneys(db,origin,destination).map(j=>({...j,wait:modulo(j.departure-now,DAY)})).sort((a,b)=>a.wait-b.wait)
}
function nearStation(position,source,radius){const distance=position?.stationDistanceM??Math.abs((position?.d??Infinity)-source.d);return Number.isFinite(distance)&&distance<=radius}
const sameJourney=(bus,j)=>bus&&bus.id===j.id;
const departureSeconds=(j,now)=>Math.round(signedOffset(j.departure,now)*60);
function matchesBoarding(bus,j,now){
 if(!sameJourney(bus,j))return false;
 const sec=departureSeconds(j,now);
 // Actual scheduled stop before departure; allow a small UI grace only while it is
 // still at the stop or easing away within 12 metres, never a passing distant bus.
 if(bus.stopped&&bus.atStop===j.from&&delta(bus.d,j.d0)<12&&sec>=-10&&sec<=70)return true;
 return sec>=-9&&sec<=0&&bus.from===j.from&&bus.pull>=.62&&delta(bus.d,j.d0)<=12;
}
function matchBoarding(journeys,positions,now){
 return (positions||[]).flatMap(bus=>journeys.filter(j=>matchesBoarding(bus,j,now)).map(j=>({bus,j})))
 .sort((a,b)=>Math.abs(departureSeconds(a.j,now))-Math.abs(departureSeconds(b.j,now)))[0]||null;
}
function approachFor(journeys,positions,now){
 for(const j of journeys){if(j.wait>2)break;const bus=(positions||[]).find(v=>v.id===j.id);const meters=bus?delta(bus.d,j.d0):null;
  if(j.wait<=1.25||(meters!==null&&meters<350))return {journey:j,bus:bus||null,meters,seconds:Math.max(0,Math.ceil(j.wait*60))}
 }
 return null;
}
export function createPassengerController({radiusM=40}={}){
 let current,eligible=null,last=null;
 const idle=()=>({phase:'idle',from:null,to:null,journey:null,pose:null,next:null,approach:null,boardingBus:null,boardingJourney:null,passingBus:null,missed:null,zoneRadius:radiusM,message:'Select a boarding stop and destination.',scheduledOnly:true});
 current=idle();const snapshot=()=>({...current});
 function choose(db,from,to){
  if(current.phase==='riding'||current.phase==='arrived')return snapshot();
  eligible=null;last=null;const journeys=directJourneys(db,from,to);
  current={...idle(),phase:journeys.length?'walking':'unavailable',from:asId(from),to:asId(to),journeyCount:journeys.length,message:journeys.length?'Walk to the boarding stop.':'No direct mapped scheduled service for these stops.'};
  return snapshot();
 }
 function update({db,now,position,positions}){
  if(!Number.isFinite(now))return snapshot();last={db,now,position,positions};
  if(['walking','waiting','approaching','boarding','unavailable'].includes(current.phase)){
   const previous=current,journeys=nextJourneys(db,current.from,current.to,now);eligible=null;
   if(!journeys.length){current={...current,phase:'unavailable',next:null,approach:null,boardingBus:null,boardingJourney:null,passingBus:null,message:'No direct mapped scheduled service for these stops.'};return snapshot()}
   const next=journeys[0],inside=nearStation(position,{d:next.d0},radiusM),appearance=approachFor(journeys,positions,now);
   eligible=inside?matchBoarding(journeys,positions,now):null;
   const passing=(positions||[]).filter(b=>delta(b.d,next.d0)<150&&!journeys.some(j=>j.id===b.id&&departureSeconds(j,now)>-12&&departureSeconds(j,now)<120))
     .sort((a,b)=>delta(a.d,next.d0)-delta(b.d,next.d0))[0]||null;
   let missed=null;if(previous.phase==='boarding'&&!eligible&&previous.boardingJourney)missed=previous.boardingJourney;else if(previous.missed&&departureSeconds(previous.missed,now)>=-40)missed=previous.missed;
   const phase=!inside?'walking':eligible?'boarding':appearance?'approaching':'waiting';
   current={...current,next,phase,approach:appearance,boardingBus:eligible?.bus||null,boardingJourney:eligible?.j||null,secondsToDeparture:eligible?Math.max(0,departureSeconds(eligible.j,now)):Math.ceil(next.wait*60),passingBus:passing,missed,insideZone:inside,
    message:phase==='walking'?'Walk to the boarding stop.':phase==='boarding'?'Scheduled bus at this stop. Board now.':phase==='approaching'?'Your bus is approaching.':'Wait at the boarding stop for a scheduled service.'};
  }else if(current.phase==='riding'){
   const j=current.journey,bus=(positions||[]).find(b=>b.id===j.id),elapsed=modulo(now-current.boardedAt,DAY),untilArrival=modulo(j.arrival-current.boardedAt,DAY);
   if((bus?.atStop===current.to&&bus.stopped&&delta(bus.d,j.d1)<10)||(elapsed>=untilArrival&&elapsed<DAY/2)){
    current={...current,phase:'arrived',pose:{d:j.d1,direction:bus?.direction||current.pose?.direction||1,stopped:true,pull:1,atStop:j.to},message:'Destination reached. Alight here.'};
   }else if(bus&&j.segs.some(s=>bus.from===s.from&&bus.to===s.to||bus.atStop===s.from||bus.atStop===s.to)){
    current={...current,pose:{d:bus.d,direction:bus.direction,stopped:bus.stopped,pull:bus.pull,atStop:bus.atStop},message:'Riding scheduled bus.'};
   }else current={...current,message:'Scheduled position temporarily unavailable. Stay on the bus.'};
  }
  return snapshot();
 }
 function board(){
  if(current.phase!=='boarding'||!eligible||!last)return snapshot();
  const {j,bus}=eligible;
  current={...current,phase:'riding',journey:j,boardedAt:last.now,boardingBus:null,boardingJourney:null,approach:null,passingBus:null,missed:null,pose:{d:bus.d,direction:bus.direction,stopped:bus.stopped,pull:bus.pull,atStop:bus.atStop},message:'Riding scheduled bus.'};
  eligible=null;return snapshot();
 }
 function alight(){if(current.phase!=='arrived')return snapshot();current={...current,phase:'completed',message:'You have alighted at your destination.'};return snapshot()}
 function reset(){current=idle();eligible=null;last=null;return snapshot()}
 return {choose,update,board,alight,reset,getState:snapshot}
}
