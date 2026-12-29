import test from "node:test";
import assert from "node:assert/strict";
import {guidePlaces,mergeExplorePlaces,placePoint,matchesPlace,kmBetween} from "../src/utils/explorePlaces";
test("trilingual directory and meaningful access constraints",()=>{
 assert.equal(guidePlaces.length,12);
 for(const p of guidePlaces) { assert.ok(p.nameMl&&p.nameTa&&p.descriptionMl&&p.descriptionTa&&p.instructionsEn); if(p.image) assert.ok(p.photoCredit&&p.photoSource&&p.photoLicense); }
 assert.ok(guidePlaces.filter(p=>p.accessStatus==="restricted").every(p=>placePoint(p)===null));
 assert.ok(matchesPlace(guidePlaces[0],"സൈലന്റ് വാലി"));assert.ok(matchesPlace(guidePlaces[0],"சைலண்ட் வேலி"));assert.ok(matchesPlace(guidePlaces[0],"silent valley"));
});
test("legacy rows retain IDs without a duplicate and explicit reviewed edits win",()=>{
 const seed=guidePlaces[0];
 const legacy={...seed,guideKey:undefined,id:"dest_legacy",nameEn:"SILENT VALLEY NATIONAL PARK",image:"https://encrypted-tbn0.gstatic.com/old"};
 let result=mergeExplorePlaces([legacy]);assert.equal(result.length,12);assert.equal(result.find(p=>p.guideKey===seed.guideKey)?.id,"dest_legacy");assert.equal(result.find(p=>p.id==="dest_legacy")?.image,seed.image);
 const edited={...seed,id:"dest_reviewed",descriptionEn:"Reviewed by the local desk"};
 result=mergeExplorePlaces([legacy,edited]);assert.equal(result.length,12);assert.equal(result.find(p=>p.guideKey===seed.guideKey)?.descriptionEn,edited.descriptionEn);
});
test("no unverified or restricted map pins, and distance is non-negative",()=>{
 const p=guidePlaces[0];assert.ok(placePoint(p));assert.equal(placePoint({...p,latitude:""}),null);assert.equal(placePoint({...p,locationVerified:false}),null);assert.equal(placePoint({...p,accessStatus:"restricted"}),null);assert.ok(kmBetween([11,76],[11.1,76.1])>0);
});
