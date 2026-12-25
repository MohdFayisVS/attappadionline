import test from "node:test";
import assert from "node:assert/strict";
import { paginateBusCardRows, busCardFilename, type BusCardData } from "../src/utils/busShareCard";

test("station and trip cards retain every row across fixed-size pages",()=>{
  const rows=Array.from({length:23},(_,i)=>({label:"Route "+i,time:"08:00 ≈"}));
  const pages=paginateBusCardRows(rows);
  assert.deepEqual(pages.flat(),rows);
  assert.equal(pages.length,3);
  assert.ok(pages.every(p=>p.length<=8 && p.length>0));
  assert.deepEqual(paginateBusCardRows(rows.slice(0,3)),[rows.slice(0,3)]);
  assert.deepEqual(paginateBusCardRows([]),[]);
});
test("downloads distinguish timetable pages and preserve the approximation marker",()=>{
  const data:BusCardData={kind:"station",lang:"ta",title:"முக்காலி",subtitle:"Timetable",date:"26 DEC 2026",filename:"bus-mukkali",rows:[{label:"ஆனைக்கட்டி",time:"08:00 ≈"}]};
  assert.equal(busCardFilename(data,1,3),"bus-mukkali-2-of-3.png");
  assert.equal(busCardFilename(data,0,1),"bus-mukkali.png");
  assert.equal(paginateBusCardRows(data.rows)[0][0].time,"08:00 ≈");
});
