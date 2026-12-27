import test from "node:test";
import assert from "node:assert/strict";
import { describeBus, specificBusKey } from "../src/utils/busService";
import { paginateBusCardRows, paginateSpecificBusTrips, type BusCardTrip } from "../src/utils/busShareCard";
test("registration and name-based trip groups never combine different vehicles or classes",()=>{
  const local={type:"PRIVATE",privateBusName:"SAPTHAGIRI",busTypeEn:"Limited Stop"};
  assert.equal(specificBusKey(local),specificBusKey({...local,privateBusName:"sapthagiri"}));
  assert.notEqual(specificBusKey(local),specificBusKey({...local,busTypeEn:"Ordinary"}));
  assert.notEqual(specificBusKey({...local,privateBusName:"SAPTHAGIRI KL 09 A 1234"}),specificBusKey(local));
  assert.equal(specificBusKey({...local,privateBusName:"RPC (KL 50 C 2011)"}),specificBusKey({...local,privateBusName:"KL-50-C-2011"}));
  assert.equal(specificBusKey({type:"KSRTC",busTypeEn:"Fast Passenger"}),null);
  assert.equal(specificBusKey({type:"PRIVATE",busTypeEn:"Ordinary",privateBusName:"Stage Carrier"}),null);
  assert.deepEqual(describeBus({...local,privateBusName:"RPC (KL 50 C 2011)"}),{identity:"RPC",registration:"KL 50 C 2011",service:"LS",serviceLine:"PRIVATE · LS",name:"RPC",operator:"PRIVATE"});
});
test("all-trip card pagination preserves every trip and stop including estimates",()=>{
  const trips:BusCardTrip[]=Array.from({length:9},(_,i)=>({
    title:"Anaikatty – Palakkad",identity:"SAPTHAGIRI",serviceLine:"PRIVATE · LS",fromName:"Anaikatty",fromTime:"08:20",toName:"Palakkad",toTime:"12:20",
    rows:Array.from({length:7},(_,j)=>({label:`Stop ${i}:${j}`,time:`${j}:00 ≈`}))
  }));
  assert.deepEqual(paginateSpecificBusTrips(trips).flat(),trips);
  const small=paginateSpecificBusTrips(trips,900);assert.ok(small.length>1);assert.deepEqual(small.flat(),trips);
  assert.equal(paginateSpecificBusTrips(trips.slice(0,2)).length,1);
  assert.deepEqual(paginateBusCardRows(trips.flatMap(t=>t.rows)).flat(),trips.flatMap(t=>t.rows));
});
