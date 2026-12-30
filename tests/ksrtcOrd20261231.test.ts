import test from 'node:test';
import assert from 'node:assert/strict';
import { ksrtcOrdRoutes, obsoletePalakkadOutbound, legacyAnaikkattiPalakkad, sameOrdSchedule } from '../src/data/ksrtcOrd20261231';
import { scheduledMinute } from '../src/utils/busDepartureTime';
import { withEstimatedBusStops } from '../src/utils/busEstimates';

test('exact supplied start times, distinct IDs and estimated downstream times',()=>{
 assert.equal(ksrtcOrdRoutes.length,50); assert.equal(new Set(ksrtcOrdRoutes.map(r=>r.id)).size,50);
 for(const route of ksrtcOrdRoutes){assert.equal(route.type,'KSRTC');assert.equal(route.busTypeEn,'Ordinary');assert.match(route.list[0].time,/^\d\d:\d\d$/);assert.ok(route.list.slice(1).every(s=>s.time.endsWith(' ≈')));assert.ok(route.list.every(s=>s.typeEn&&s.typeMl&&s.typeTa));assert.ok(route.list.every((s,i)=>i===0||scheduledMinute(s.time)!>scheduledMinute(route.list[i-1].time)!));assert.deepEqual(withEstimatedBusStops(route),route);}
 const times=(from:string,to:string)=>ksrtcOrdRoutes.filter(r=>r.list[0].typeEn===from&&r.list.at(-1)!.typeEn===to).map(r=>r.list[0].time);
 assert.deepEqual(times('Mannarkkad','Anaikatty'),['06:30','06:45','07:00','07:15','07:30','07:40','07:50','08:00','09:05','11:20','12:20','12:40','13:00','13:15','13:30','14:00','14:30','16:50']);
 assert.deepEqual(times('Anaikatty','Mannarkkad'),['06:15','09:00','09:20','09:40','10:00','10:10','10:20','10:40','11:15','12:15','13:10','14:05','15:10','15:30','15:50','16:00','16:10','16:40','17:10','17:30']);
 assert.deepEqual(times('Palakkad','Anaikatty'),['08:10','17:40']);assert.deepEqual(times('Anaikatty','Agali'),['10:20','13:10']);assert.deepEqual(times('Agali','Anaikatty'),['11:40']);
});
test('branch order and idempotent detection',()=>{
 const route=ksrtcOrdRoutes.find(r=>r.id.includes('moo-mkd'))!;assert.deepEqual(route.list.map(s=>s.typeEn),['Moolagangal','Sholayur','Anaikatty','Kottathara','Agali','Goolikkadavu','Thavalam','Chemmanur','Mukkali','Mannarkkad']);
 assert.ok(sameOrdSchedule(route,route));assert.equal(sameOrdSchedule({...route,type:'PRIVATE'},route),false);assert.equal(obsoletePalakkadOutbound.length,3);assert.equal(legacyAnaikkattiPalakkad.length,5);
});
