import test from "node:test";
import assert from "node:assert/strict";
import { isLocalTownTnstc, normalizeTownTnstcClass, describeBus, townFrequencySchedule, townFrequencyVisible, isTamilNaduAnaikkatti } from "../src/utils/busService";

test("only legacy direct town TNSTC/TNRTC Interstate is normalized to Ordinary",()=>{
  const direct = {type:"TNSTC",routeEn:"COIMBATORE - ANAIKKATTY",busTypeEn:"Interstate",busTypeMl:"അന്തർസംസ്ഥാന സർവീസ്",busTypeTa:"மாநிலங்களுக்கு இடையேயான சேவை",id:"town"};
  const normalized = normalizeTownTnstcClass(direct);
  assert.equal(normalized.busTypeEn,"Ordinary");
  assert.equal(normalized.busTypeMl,"ഓർഡിനറി");
  assert.equal(normalized.busTypeTa,"சாதாரண பேருந்து");
  assert.equal(describeBus(normalized).service,"ORD");
  assert.equal(direct.busTypeEn,"Interstate");
  assert.equal(normalizeTownTnstcClass({...direct,type:"TNRTC",routeEn:"Anaikatty – Coimbatore (TNRTC)"}).busTypeEn,"Ordinary");
  assert.equal(normalizeTownTnstcClass({...direct,routeEn:"Coimbatore – Anaikatty – Mannarkkad"}).busTypeEn,"Interstate");
  assert.equal(normalizeTownTnstcClass({...direct,busTypeEn:"Interstate Express"}).busTypeEn,"Interstate Express");
  assert.equal(normalizeTownTnstcClass({...direct,type:"KSRTC"}).busTypeEn,"Interstate");
  assert.equal(isLocalTownTnstc({...direct,routeEn:"Palakkad - Coimbatore"}),false);
  assert.equal(isLocalTownTnstc({...direct,routeEn:"Anaikkatti - Coimbatore"}),true);
});

test("frequency-only return window is not turned into fictional exact trips",()=>{
  const service={type:"TNSTC",routeEn:"Anaikatty - Coimbatore",busTypeEn:"Ordinary",frequencyEn:"Frequency only: approximately every 30 minutes",timingsEn:"05:30–21:30",serviceStatus:"active"};
  assert.deepEqual(townFrequencySchedule(service),{from:"Anaikatty",to:"Coimbatore",minutes:30,startTime:"05:30",endTime:"21:30",startMinute:330,endMinute:1290,range:"05:30–21:30"});
  for(const time of ["00:30","05:30","06:17","14:45","21:30"]) assert.equal(townFrequencyVisible(service,time,true),true);
  assert.equal(townFrequencyVisible(service,"21:31",true),false);
  assert.equal(townFrequencyVisible(service,"22:00",false),true);
  assert.equal(townFrequencyVisible({...service,serviceStatus:"temporarily-stopped"},"10:20",true),false);
  assert.equal(townFrequencySchedule({...service,frequencyEn:"Every 30 minutes"}),null);
  assert.equal(townFrequencySchedule({...service,timingsEn:"21:30–05:30"}),null);
  assert.equal(townFrequencySchedule({...service,routeEn:"Anaikatty - Agali - Coimbatore"}),null);
});

test("TN station split keeps the town service distinct from Kerala-side trips",()=>{
  const direct={type:"TNSTC",routeEn:"Anaikkatti (TN) - Coimbatore",busTypeEn:"Interstate"};
  assert.equal(normalizeTownTnstcClass(direct).busTypeEn,"Ordinary");
  assert.equal(normalizeTownTnstcClass({...direct,routeEn:"Coimbatore - Anaikkatti (TN)"}).busTypeEn,"Ordinary");
  assert.equal(normalizeTownTnstcClass({...direct,routeEn:"ANAIKKATTI_TN - Coimbatore"}).busTypeEn,"Ordinary");
  assert.equal(normalizeTownTnstcClass({...direct,routeEn:"Anaikkatti (KL) - Coimbatore"}).busTypeEn,"Interstate");
  assert.equal(normalizeTownTnstcClass({...direct,busTypeEn:"Express"}).busTypeEn,"Express");
  const window={...direct,frequencyEn:"Frequency only: approximately every 30 minutes",timingsEn:"05:30–21:30"};
  assert.equal(townFrequencySchedule(window)?.from,"Anaikkatti (TN)");
  assert.equal(townFrequencySchedule({...window,routeEn:"Coimbatore – Anaikkatti (TN)"})?.to,"Anaikkatti (TN)");
  assert.equal(townFrequencySchedule({...window,routeEn:"Anaikkatti (KL) - Coimbatore"}),null);
});

test("only explicit TN-side aliases get the Tamil Nadu station identity",()=>{
  for(const name of ["ANAIKKATTI_TN","ANAIKKATTY_TN","Anaikkatti (TN)","Anaikatty (tn)"]) assert.equal(isTamilNaduAnaikkatti(name),true);
  for(const name of ["ANAIKKATTY","Anaikkatti","Anaikkatti (KL)","Anaikkatti (TN) extra","Mannarkkad"]) assert.equal(isTamilNaduAnaikkatti(name),false);
});
