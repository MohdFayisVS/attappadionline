import test from "node:test";
import assert from "node:assert/strict";
import {guidePlaces,mergeExplorePlaces,placePoint,matchesPlace,kmBetween,areaFor,exploreAreas,exploreBusPlaces,exploreBusStopCandidates} from "../src/utils/explorePlaces";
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
test("destination labels use specific multilingual place names",()=>{
 for(const place of guidePlaces) {
  for(const label of [place.locationEn,place.locationMl,place.locationTa]) {
   assert.ok(label);
   assert.doesNotMatch(label,/\bnear\b|\barea\b|സമീപം|മേഖല|அருகில்|பகுதி/i);
  }
 }
 assert.equal(guidePlaces.find(p=>p.guideKey==="sairandhri")?.locationEn,"Sairandhri, Silent Valley");
 assert.equal(guidePlaces.find(p=>p.guideKey==="sairandhri")?.nearestStop,"Mukkali");
 const old={...guidePlaces[0],guideKey:undefined,id:"dest_1796909404816",nameEn:"Narasimukku Viewpoint",locationEn:"Near Agali, Attappadi",locationMl:"അഗളിക്ക് സമീപം, അട്ടപ്പാടി",locationTa:"அகளி அருகில், அட்டப்பாடி",descriptionEn:"Near Agali, Narasimukku looks out over the hills."};
 const refined=mergeExplorePlaces([old]).find(p=>p.id===old.id)!;
 assert.equal(refined.locationEn,"Narasimukku, Agali");
 assert.equal(refined.locationMl,"നരസിമുക്ക്, അഗളി");
 assert.equal(refined.locationTa,"நரசிமுக்கு, அகளி");
 assert.equal(refined.descriptionEn,"Narasimukku looks out over the hills.");
 const edited={...old,locationEn:"Editor verified place",locationMl:"Edited",locationTa:"Edited"};
 assert.equal(mergeExplorePlaces([edited]).find(p=>p.id===old.id)?.locationEn,edited.locationEn);
});

test("main-place filter groups destinations independently from card locality",()=>{
 const mukkali=["silent-valley","ghat-road","sairandhri","attappadi-viewpoint"];
 for(const key of mukkali){const place=guidePlaces.find(p=>p.guideKey===key)!;assert.equal(areaFor(place),"mukkali");assert.ok(matchesPlace(place,"മുക്കാലി"));assert.ok(matchesPlace(place,"முக்காலி"));}
 assert.equal(areaFor(guidePlaces.find(p=>p.guideKey==="sairandhri")!),"mukkali");
 assert.equal(guidePlaces.find(p=>p.guideKey==="sairandhri")?.locationEn,"Sairandhri, Silent Valley");
 assert.deepEqual(exploreAreas.mukkali,["Mukkali","മുക്കാലി","முக்காலி"]);
 assert.equal(areaFor({...guidePlaces[0],guideKey:undefined,id:"new",nearestStop:"",locationEn:"Vellakulam, Sholayur",locationMl:"",locationTa:""}),"sholayur");
 assert.equal(areaFor({...guidePlaces[0],guideKey:undefined,id:"dest_1796909388758"}),"jellippara");
});

test("bus places reuse merged directory, preserve recorded stops and include Sehion once",()=>{
 const all=exploreBusPlaces([]);
 assert.equal(all.length,guidePlaces.length+1);
 assert.deepEqual(exploreBusStopCandidates(all.find(p=>p.id==="bus-sehion-retreat")!).slice(0,1),["Thavalam"]);
 assert.equal(exploreBusStopCandidates(all.find(p=>p.guideKey==="silent-valley")!)[0],"Mukkali");
 assert.equal(exploreBusStopCandidates(all.find(p=>p.guideKey==="ghat-road")!)[0],"Mukkali");
 assert.deepEqual(exploreBusStopCandidates(all.find(p=>p.guideKey==="bhavani-bridge")!).slice(0,2),["Seenkara","Chemmanur"]);
 assert.ok(all.every(p=>exploreBusStopCandidates(p).length>0));
 const custom={...all[0],id:"new",guideKey:undefined,nameEn:"A new place",locationEn:"Sholayur",nearestStop:"Pudur"};
 assert.equal(exploreBusStopCandidates(exploreBusPlaces([custom]).find(p=>p.id==="new")!)[0],"Pudur");
});
