// Public timetable data, not GPS. Only project stops whose known coordinates match this corridor.
export const CORRIDOR_STOPS=[
 {id:'MANNARKKAD',name:'Mannarkkad',ml:'മണ്ണാർക്കാട്',d:176,lat:10.99203,lon:76.45505,kind:'station',offsetM:79},
 {id:'MUKKALI',name:'Mukkali',ml:'മുക്കാലി',d:20720,lat:11.061363,lon:76.539391,kind:'stop',offsetM:5},
 {id:'CHEMMANUR',name:'Chemmanur',ml:'ചെമ്മണ്ണൂർ',d:24920,lat:11.0749215,lon:76.5621555,kind:'stop',offsetM:3},
 {id:'THAVALAM',name:'Thavalam',ml:'താവളം',d:31272,lat:11.094538,lon:76.595922,kind:'place',offsetM:8},
 {id:'GOOLIKKADAVU',name:'Goolikkadavu',ml:'ഗൂളിക്കടവ്',d:38832,lat:11.095613,lon:76.641734,kind:'stop',offsetM:3},
 {id:'AGALI',name:'Agali',ml:'അഗളി',d:40800,lat:11.10571,lon:76.65476,kind:'place',offsetM:54},
 {id:'KOTTATHARA',name:'Kottathara',ml:'കോട്ടത്തറ',d:45776,lat:11.131512,lon:76.684609,kind:'place',offsetM:47},
 {id:'ANAIKKATTY',name:'Anaikkatti',ml:'ആനക്കട്ടി',d:55544,lat:11.11665,lon:76.74709,kind:'stop',offsetM:12},
];
const key=v=>String(v??'').toUpperCase().replace(/[^A-Z]/g,'');
const indexes=new Map(CORRIDOR_STOPS.map(s=>[key(s.name),s]));indexes.set('ANAIKATTY',CORRIDOR_STOPS.at(-1));indexes.set('AANAIKKATTY',CORRIDOR_STOPS.at(-1));indexes.set('ANAIKATTI',CORRIDOR_STOPS.at(-1));indexes.set('CHEMANUR',CORRIDOR_STOPS[2]);indexes.set('GOOLIKADAVU',CORRIDOR_STOPS[4]);
export const resolveStop=v=>indexes.get(key(v));
// Deliberately do not alias Anaikkatti (TN) to the Kerala border stop.
export function minutesIST(epoch=Date.now()){return ((epoch+19800000)%86400000)/60000}
export function clockIST(epoch=Date.now()){let m=Math.floor(minutesIST(epoch));return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
function parseTime(t){let m=String(t??'').match(/^(\d{1,2}):(\d{2})(?:\s*≈)?$/);if(!m||+m[1]>23||+m[2]>59)return null;return +m[1]*60+ +m[2]}
const clean=(v,n=90)=>String(v??'').replace(/[\x00-\x1f]/g,' ').trim().slice(0,n);
export function compileTimetable(records){
 const trips=[],departures=new Map(CORRIDOR_STOPS.map(s=>[s.id,[]]));let mappedTrips=0;
 for(const r of Array.isArray(records)?records:[]){
  if(!r||r.serviceStatus==='temporarily-stopped'||!Array.isArray(r.list)||r.list.length<2)continue;
  const operator=['KSRTC','TNSTC','PRIVATE'].includes(r.type)?r.type:'BUS',name=operator==='PRIVATE'?clean(r.privateBusName)||'PRIVATE':operator;
  const service={id:clean(r.id),operator,name,type:clean(r.busTypeEn),typeMl:clean(r.busTypeMl),route:clean(r.routeEn,180),routeMl:clean(r.routeMl,180),status:r.serviceStatus||'listed',runs:clean(r.runsEn)};
  const points=[];let prev=null,offset=0,valid=true;
  for(const row of r.list){
   let m=parseTime(row.time);if(m===null){valid=false;break}
   if(prev!==null&&m+offset<prev){if(prev-(m+offset)<360){valid=false;break}offset+=1440}
   m+=offset;prev=m;
   points.push({name:clean(row.typeEn),ml:clean(row.typeMl),station:resolveStop(row.typeEn),m,time:clean(row.time)});
  }
  if(!valid||points.length<2||points.at(-1).m-points[0].m>1440)continue;
  const final=points.at(-1);
  for(let i=0;i<points.length-1;i++){let point=points[i];if(point.station)departures.get(point.station.id).push({...service,station:point.station.id,departure:point.m,time:point.time,dest:final.name,destMl:final.ml})}
  if(service.status!=='active')continue;
  const segs=[];
  for(let i=0;i<points.length-1;i++){
   const a=points[i],b=points[i+1];
   // Consecutive mapped stops only. If a service leaves the mapped road (e.g. Sholayur),
   // do not interpolate it along the main-road geometry.
   if(!a.station||!b.station||a.station.id===b.station.id||b.m<=a.m)continue;
   const distance=Math.abs(b.station.d-a.station.d),speed=distance/((b.m-a.m)*60);
   if(speed>32)continue;
   segs.push({d0:a.station.d,d1:b.station.d,m0:a.m,m1:b.m,from:a.station.id,to:b.station.id});
  }
  if(segs.length){trips.push({...service,segs});mappedTrips++}
 }
 return {trips,departures,total:Array.isArray(records)?records.length:0,mappedTrips};
}
export function departuresAt(database,stationId,now,limit=8){
 return (database?.departures.get(stationId)||[]).map(x=>({...x,wait:((x.departure-now)%1440+1440)%1440})).sort((a,b)=>a.wait-b.wait).slice(0,limit);
}
// Hold at the station briefly before the published time, then ease back into traffic.
export function positionsAt(database,now){
 let result=[];for(const trip of database?.trips||[]){
  for(let offset of [0,1440,-1440]){
   let time=now+offset,seg=trip.segs.find(s=>time>=s.m0&&time<s.m1);
   if(!seg){const first=trip.segs.find(s=>time>=s.m0-.75&&time<s.m0);if(first){result.push({...trip,d:first.d0,direction:Math.sign(first.d1-first.d0),from:first.from,to:first.to,stopped:true,pull:1,atStop:first.from});break}continue}
   const travel=seg.m1-seg.m0,dwell=Math.min(.75,travel*.33),start=Math.min(.30,travel*.15);
   let f=Math.min(1,Math.max(0,(time-seg.m0)/(travel-dwell)));
   // Ease within the short station approach/departure windows without changing the listed times.
   const edge=Math.min(.16,start/(travel-dwell)),tail=Math.min(.16,dwell/(travel-dwell));
   if(f<edge)f=f*f*(2*edge-f)/(edge*edge);else if(f>1-tail){let x=1-f;f=1-x*x*(2*tail-x)/(tail*tail)}
   const stopped=time>=seg.m1-dwell,pull=stopped?1:Math.max(0,1-(time-seg.m0)/start,1-(seg.m1-dwell-time)/Math.max(.08,dwell));
   result.push({...trip,d:seg.d0+(seg.d1-seg.d0)*f,direction:Math.sign(seg.d1-seg.d0),from:seg.from,to:seg.to,stopped,pull:Math.min(1,pull),atStop:stopped?seg.to:null});break
  }
 }
 return result;
}
