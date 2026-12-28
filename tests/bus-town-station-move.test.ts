import test from "node:test";
import assert from "node:assert/strict";
import type { BusRouteItem } from "../src/types";
import { planAnaikkattiTownMove } from "../src/utils/busTownStationMove";

const station={id:"ANAIKKATTI_TN",nameEn:"Anaikkatti (TN)",nameMl:"ആനക്കട്ടി (TN)",nameTa:"ஆனைக்கட்டி (TN)"};
const registry=[{id:"out",routeEn:"Anaikkatti (TN) - Coimbatore",routeMl:"ആനക്കട്ടി (TN) - കോയമ്പത്തൂർ",routeTa:"ஆனைக்கட்டி (TN) - கோயம்புத்தூர்"},{id:"in",routeEn:"Coimbatore - Anaikkatti (TN)",routeMl:"കോയമ്പത്തൂർ - ആനക്കട്ടി (TN)",routeTa:"கோயம்புத்தூர் - ஆனைக்கட்டி (TN)"}];
const stop=(typeEn:string,time:string)=>({typeEn,time,typeMl:typeEn,typeTa:typeEn,viaCodeEn:"test",viaCodeMl:"test",viaCodeTa:"test"});
const schedule:BusRouteItem={id:"a",type:"TNSTC",routeEn:"Anaikatty - Coimbatore",routeMl:"old ml",routeTa:"old ta",busTypeEn:"Ordinary",busTypeMl:"Ordinary",busTypeTa:"Ordinary",runsEn:"Daily",runsMl:"Daily",runsTa:"Daily",frequencyEn:"",frequencyMl:"",timingsEn:"",timingsMl:"",privateBusName:"",list:[stop("ANAIKKATTY","05:30"),stop("Intermediate","06:00"),stop("COIMBATORE","06:45")]};

test("plan updates only town route and correct endpoint while preserving times and stop metadata",()=>{
 const inbound={...schedule,id:"b",type:"Private",routeEn:"Coimbatore - Anaikkatti",list:[stop("COIMBATORE","07:00"),stop("ANAIKKATTY","08:15")]};
 const result=planAnaikkattiTownMove([schedule,inbound],registry,[station]);
 assert.equal(result.updates.length,2);
 assert.equal(result.blocked.length,0);
 const [out,ret]=result.updates;
 assert.equal(out.patch.routeEn,registry[0].routeEn);
 assert.equal(ret.patch.routeEn,registry[1].routeEn);
 assert.equal(out.patch.list[0].typeEn,station.nameEn);
 assert.equal(ret.patch.list[1].typeEn,station.nameEn);
 assert.equal(out.patch.list[0].time,"05:30");
 assert.equal(out.patch.list[0].viaCodeEn,"test");
 assert.deepEqual(out.patch.list[1],schedule.list[1]);
 assert.equal(planAnaikkattiTownMove([{...schedule,...out.patch},{...inbound,...ret.patch}],registry,[station]).updates.length,0);
});
test("non-town, wrong endpoints, existing TN routes and non-target operators are never moved",()=>{
 const result=planAnaikkattiTownMove([ {...schedule,id:"through",routeEn:"Coimbatore - Anaikatty - Agali"}, {...schedule,id:"wrong",list:[...schedule.list,stop("Agali","08:00")]}, {...schedule,id:"tn",routeEn:registry[0].routeEn}, {...schedule,id:"ks",type:"KSRTC"} ],registry,[station]);
 assert.equal(result.updates.length,0);
 assert.equal(result.blocked.length,1);
 assert.ok(result.blocked[0].startsWith("wrong"));
 assert.equal(planAnaikkattiTownMove([schedule],registry,[]).blocked.length,1);
});
test("one-anchor frequency service moves source without inventing a destination arrival",()=>{
 const source={...schedule,frequencyEn:"Frequency only: approximately every 30 minutes",timingsEn:"05:30–21:30",list:[schedule.list[0]]};
 const result=planAnaikkattiTownMove([source],registry,[station]);
 assert.equal(result.updates.length,1);
 assert.equal(result.updates[0].patch.list.length,1);
 assert.equal(result.updates[0].patch.list[0].typeEn,station.nameEn);
});
