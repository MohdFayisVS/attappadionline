import test from "node:test";
import assert from "node:assert/strict";
import data from "../src/data/suppliedBusTimetables.json";
import { busIdentity } from "../src/utils/busService";

test("supplied bus timetable data is distinct and uses dated source information", () => {
  assert.equal(data.length,12);
  const routes=data.map(d=>d.route);
  assert.equal(new Set(routes.map(r=>r.id)).size,routes.length);
  for(const route of routes) {
    assert.ok(route.frequencyEn.includes("Attappadi Hillstation"));
    assert.ok(route.list.length>1);
    assert.ok(route.list.every(stop=>/^([01]\d|2[0-3]):[0-5]\d$/.test(stop.time) && stop.typeEn && stop.typeMl && stop.typeTa));
  }
  assert.equal(data.filter(d=>d.mode==="update").length,1);
  assert.equal(routes.filter(r=>r.routeEn.includes("Ponkunnam")&&r.serviceStatus==="temporarily-stopped").length,2);
  assert.equal(routes.filter(r=>r.privateBusName==="CHOLA" && busIdentity(r.type,r.privateBusName,r.busTypeEn)==="CHOLA · LS").length,2);
  assert.equal(routes.filter(r=>r.privateBusName==="KMS" && r.serviceStatus==="unconfirmed").length,2);
});
