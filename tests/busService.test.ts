import test from "node:test";
import assert from "node:assert/strict";
import { busIdentity, busServiceCode } from "../src/utils/busService";

test("standard class codes are stable across all languages", () => {
  for (const [label, code] of [["Ordinary Private","ORD"],["Limited Stop","LS"],["Limited Stop Ordinary","LS"],["Fast Passenger","FP"],["KSRTC Superfast","SF"],["SWIFT Super Fast","SF"],["Limited Stop Fast Passenger","LSFP"],["Super Deluxe","SD"],["Interstate Express","EXP"]]) {
    assert.equal(busServiceCode(label), code);
  }
  assert.equal(busServiceCode("Private"), "");
  assert.equal(busServiceCode("Service type unconfirmed"), "");
});
test("name or registration stays intact alongside known service class", () => {
  assert.equal(busIdentity("PRIVATE","CHOLA","Limited Stop Ordinary"),"CHOLA · LS");
  assert.equal(busIdentity("PRIVATE","KMS",""),"KMS");
  assert.equal(busIdentity("PRIVATE","KL 09 M 2284","Ordinary Private"),"KL 09 M 2284 · ORD");
  assert.equal(busIdentity("KSRTC","","Fast Passenger"),"KSRTC · FP");
  assert.equal(busIdentity("KSRTC",undefined,"Superfast"),"KSRTC · SF");
});

import { busStatusLabel, isUpcomingService } from "../src/utils/busService";
import { visibleStationDepartures } from "../src/utils/busDepartureTime";
test("stopped and unconfirmed services are retained in full timetables, not upcoming",()=>{
  const rows=[{time:"08:00",serviceStatus:"temporarily-stopped"},{time:"08:30",serviceStatus:"unconfirmed"},{time:"09:00",serviceStatus:"active"},{time:"10:00"}];
  assert.deepEqual(visibleStationDepartures(rows,"07:00",true),rows.slice(2));
  assert.deepEqual(visibleStationDepartures(rows,"07:00",false),rows);
  assert.equal(busStatusLabel("temporarily-stopped"),"TEMPORARILY STOPPED");
  assert.equal(isUpcomingService("unconfirmed"),false);
});
