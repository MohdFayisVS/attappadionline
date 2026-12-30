import test from 'node:test';
import assert from 'node:assert/strict';
import { ksrtcThroughRoutes as routes } from '../src/data/ksrtcThrough20261231';
test('only eight owner-supplied through trips with exact origin times',()=>{
 assert.equal(routes.length,8);
 assert.equal(new Set(routes.map(r=>r.id)).size,8);
 assert.deepEqual(routes.map(r=>[r.list[0].typeEn,r.list.at(-1)!.typeEn,r.list[0].time]),[
 ['Kongad','Anaikatty','08:35'],['Kongad','Anaikatty','13:30'],['Kongad','Pudur','17:30'],['Kongad','Mettupalayam','07:25'],['Palakkad','Mettupalayam','09:40'],['Mettupalayam','Palakkad','12:50'],['Mettupalayam','Mannarkkad','15:40'],['Pudur','Palakkad','05:00']]);
 for(const r of routes){
  assert.equal(r.type,'KSRTC');assert.equal(r.busTypeEn,'Ordinary');
  assert(r.list.slice(1).every(s=>s.time.endsWith(' ≈')));
  assert(r.list.every(s=>s.typeMl&&s.typeTa));
  assert(r.list.every((s,i)=>i===0||s.time.slice(0,5)>r.list[i-1].time.slice(0,5)));
  assert(r.list.some(s=>s.typeEn==='Agali'));
 }
 assert(routes.find(r=>r.routeEn==='Kongad - Pudur')!.list.some(s=>s.typeEn==='Chavadiyur'));
});
