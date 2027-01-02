import * as THREE from './assets/three.module.min.js';
import {makeRealWorld} from './real-world.js?v=12';
import {groundTexture,detailedFacade,roofFinish,cachedRoadside,drawRoadsideSprite,nativeMaterials,canvasGrade} from './graphics-polish.js?v=12';
import {facadeQuad,drawFacade} from './photo-landmarks.js?v=5';
import {t as tr,setLanguage,restoreLanguage,getLanguage,captureStatic,applyStatic} from './game-i18n.js?v=16'
import {CORRIDOR_STOPS,compileTimetable,departuresAt,positionsAt,minutesIST,clockIST,resolveStop} from './timetable-drive.js?v=15';
import {stationBoard,resetStationBoards} from './world-stops.js?v=15';
import {makePTZ} from './camera-ptz.js?v=12';
import {bindWalkingJoystick} from './walking-joystick.js?v=15';
import {makeWalker,drawWalker} from './walker-avatar.js?v=15';
import {VehicleSounds} from './vehicle-sounds.js?v=16';
import {makePlaces,category,nearby,label as placeLabel,distanceLabel,placeDistance,drawExploreMap} from './explore-world.js?v=13';
import {readMode,customRoute} from './world-mode.js?v=13';
import {createPassengerController,nextJourneys} from './public-transit.js?v=15';
import {installGamePresence} from './game-presence.js?v=13';
import {gearLimits,nextGear,driveForce,gameFare,targetSeconds,jerkComfort,formatClock,roughPatches} from './driving-mechanics.js?v=13';
import {WEATHER,VEHICLES,defectsIn,hitDefect} from './drive-enhancements.js?v=13';
import {wheelGesture,wheelInput,wheelAngle,ease,chooseQuality} from './steering-input.js';
import {vehicleCamera,hasExpandedVehicle,makeExpandedVehicle,drawExpandedVehicle} from './vehicle-expansion.js?v=13';
let realWorld,realData,landCover,busModel,autoModel,carModel,truckModel,headlights=[],elephant=null;const wildlife={at:null,started:false,done:false,t:0,lat:0,warned:false}; const lineCache=new WeakMap();const clouds=new Image(),groundDetail=new Image();clouds.src='./assets/clouds.webp';groundDetail.src='./assets/terrain-detail.jpg';
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t, fmt=v=>String(Math.round(v)).padStart(2,'0');
const V=THREE.Vector3, M=THREE.Matrix4; const PI=Math.PI;
let canvas=$('view'),fallback=false,canvasCtx=null;
const state={mode:'loading',dir:1,challenge:true,free:false,passenger:false,passengerRiding:false,scenario:null,d:0,v:0,lat:1.75,steer:0,latV:0,gear:1,manual:false,stage:0,fare:0,comfort:100,bumps:0,elapsed:0,condition:100,score:0,pax:6,served:0,missed:0,next:0,boarding:0,collision:0,camera:0,weather:'day',vehicle:'bus',bump:0,lastDefect:null,assist:true,cruise:false,sound:true,stops:[],overspeed:0};
let walker=null,parked=null,walkAngle=0,walkFacing=0,walkSpeed=0,walkPhase=0,walkJoystick=null,walkThird=true,ptz=null,lastWorldBoard=0;
let sharedDrive=null,socialReturn='menu',hudInfoReturn='menu',selection=readMode(),customScenario=null,allPlaces=[],mapFull=false,mapZoomed=false,mapReturn='menu',mapSelected=null,walkWaypoint=null,passengerController=createPassengerController({radiusM:40}),passengerState=null,passengerService=null,lastPassengerUI=0,lastTransitEvent='';const worldSigns=[];
let meta,route,terrain,renderer,scene,camera,clock,bus,busShadow,sky,worldLight,sun,roadChunks=new Map(),landChunks=new Map(),traffic=[],stopMeshes=[],lastEnv=0,lastHUD=0,selected='ghat',eventTimer=0,lastFrame=0,ctx;
const controls={clutch:false,accel:false,brake:false,left:false,right:false,strafeLeft:false,strafeRight:false};
const keyMap={shift:'clutch',w:'accel',arrowup:'accel',s:'brake',arrowdown:'brake',a:'left',arrowleft:'left',d:'right',arrowright:'right'};
let pointerMap=new Map(),wheelPointer=null,wheelPos=null,wheelRaw=0,wheelTarget=0,lastWheelReading=null;
let renderScale=1,qualityMode='auto',avgFrame=1/60,lastQualityCheck=0,simAccumulator=0,frameSamples=0,renderedFrame=0;
const routeColor='#b9ea60', seedRand=(seed)=>()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
function notify(msg,seconds=2.5){$('notification').textContent=tr(msg);$('notification').classList.add('show');eventTimer=seconds}
function show(id,on=true){$(id).classList.toggle('hidden',!on)}
const routeSampleCache=new Map();
function sample(d){
 if(Number.isInteger(d)&&routeSampleCache.has(d))return routeSampleCache.get(d);
 d=clamp(d,0,meta.distance);
 const j=clamp(Math.floor(d/8),0,meta.routeCount-2),i=j*4,k=i+4;const q=clamp((d-route[i+3])/(route[k+3]-route[i+3]||8),0,1);
 const prior=Math.max(0,j-1)*4,next=Math.min(meta.routeCount-1,j+2)*4;
 function smoothCoord(axis){let a=route[prior+axis],b=route[i+axis],c=route[k+axis],d=route[next+axis],linear=lerp(b,c,q);
  let cubic=.5*((2*b)+(-a+c)*q+(2*a-5*b+4*c-d)*q*q+(-a+3*b-3*c+d)*q*q*q);
  return linear+clamp(cubic-linear,axis===1?-.18:-.55,axis===1?.18:.55)
 }
 let x=smoothCoord(0),y=smoothCoord(1),z=smoothCoord(2);
 let ta=Math.max(0,j-2)*4,tb=Math.min(meta.routeCount-1,j+2)*4,tc=Math.max(0,j-1)*4,td=Math.min(meta.routeCount-1,j+3)*4;
 let ax=route[tb]-route[ta],az=route[tb+2]-route[ta+2],bx=route[td]-route[tc],bz=route[td+2]-route[tc+2],an=Math.hypot(ax,az)||1,bn=Math.hypot(bx,bz)||1;
 let tx=lerp(ax/an,bx/bn,q),tz=lerp(az/an,bz/bn,q),norm=Math.hypot(tx,tz)||1;tx/=norm;tz/=norm;
 const slope=lerp((route[tb+1]-route[ta+1])/an,(route[td+1]-route[tc+1])/bn,q);
 const out={x,y,z,tx,tz,nx:tz,nz:-tx,yaw:Math.atan2(tx,tz),slope};if(Number.isInteger(d)){if(routeSampleCache.size>18000)routeSampleCache.clear();routeSampleCache.set(d,out)}return out;
}
function playerSample(d,dir=state.dir||1){const q=sample(d);return dir<0?{...q,tx:-q.tx,tz:-q.tz,nx:-q.nx,nz:-q.nz,yaw:q.yaw+PI,slope:-q.slope}:q}
function curvature(d){
 const a=sample(d-18),b=sample(d+18);
 let k=b.yaw-a.yaw;while(k>PI)k-=2*PI;while(k<-PI)k+=2*PI;return k/36;
}
function heightAt(x,z){
 const fx=clamp((x-meta.x0)/meta.spacing,0,meta.nx-1.001),fz=clamp((z-meta.z0)/meta.spacing,0,meta.nz-1.001);
 const i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,idx=j*meta.nx+i;
 return lerp(lerp(terrain[idx],terrain[idx+1],u),lerp(terrain[idx+meta.nx],terrain[idx+meta.nx+1],u),v)/2;
}
function at(d,lateral=0){const q=sample(d);return new V(q.x+q.nx*lateral,q.y,q.z+q.nz*lateral)}
function mat(color,opts={}){return new THREE.MeshStandardMaterial({color,roughness:.83,...opts})}
const mats={};
function box(w,h,l,material,grp,x=0,y=0,z=0){const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),material);q.position.set(x,y,z);grp.add(q);return q}
function cyl(r,h,material,grp,x,y,z,rot=false){const q=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),material);q.position.set(x,y,z);if(rot)q.rotation.z=Math.PI/2;grp.add(q);return q}
function makeMaterials(){
 const tex=realWorld.materials();
 Object.assign(mats,{
  road:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,side:THREE.DoubleSide,map:tex.roadTexture}),
  ghatRoad:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide,map:tex.ghatRoadTexture}),
  land:new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide,map:tex.terrainTexture}),
  paint:mat('#b12a23',{roughness:.38,metalness:.12}),cream:mat('#eee2c3',{roughness:.38}),glass:mat('#244c58',{roughness:.16,metalness:.28}),glassFront:mat('#1e3b42',{roughness:.21}),rubber:mat('#171d1d'),metal:mat('#adb7aa',{metalness:.5}),dark:mat('#24322c'),yellow:mat('#f2c24d'),light:mat('#ffefc5',{emissive:'#ffdf8f',emissiveIntensity:.35}),tail:mat('#e5412d',{emissive:'#ba3419',emissiveIntensity:.4}),white:mat('#d7dfd6'),trunk:mat('#635440'),leaf:mat('#326b36'),leaf2:mat('#497d36'),rail:mat('#9eaea0',{metalness:.25}),post:mat('#b8c5b2'),stop:mat('#dccb9d'),roof:mat('#9b5440'),concrete:mat('#b4b5a2'),roadMark:mat('#efdfb7'),gravelPatch:mat('#8c7967',{roughness:1,side:THREE.DoubleSide}),tarmacRepair:mat('#3b4142',{roughness:.89,side:THREE.DoubleSide}),potEdge:mat('#56473b',{roughness:1,side:THREE.DoubleSide}),potDark:mat('#292e2d',{roughness:.96,side:THREE.DoubleSide}),potWet:mat('#556d71',{roughness:.16,metalness:.24,side:THREE.DoubleSide}),treeShade:new THREE.MeshBasicMaterial({color:'#182218',side:THREE.DoubleSide,transparent:true,opacity:.20,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),shadow:new THREE.MeshBasicMaterial({color:'#0e2018',transparent:true,opacity:.32,depthWrite:false})});
}
function textureText(txt,sub='',bg='#173727',fg='#fff6ce'){
 const c=document.createElement('canvas');c.width=512;c.height=sub?220:128;const d=c.getContext('2d');d.fillStyle=bg;d.fillRect(0,0,c.width,c.height);d.strokeStyle='#a6c790';d.lineWidth=6;d.strokeRect(5,5,c.width-10,c.height-10);d.textAlign='center';d.textBaseline='middle';d.fillStyle=fg;let size=62;do{d.font='bold '+size+'px Arial';if(d.measureText(txt).width<480)break;size-=2}while(size>22);d.fillText(txt,256,sub?83:64);if(sub){d.font='bold 42px Arial';d.fillText(sub,256,160)}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
// Merge rigid vehicle primitives with the same material. This cuts draw calls
// substantially on phones while retaining full geometry, normals and UVs.
function batchStaticModel(g){
 const buckets=new Map(),vec=new V(),nrm=new V(),normalMatrix=new THREE.Matrix3();
 g.updateMatrixWorld(true);
 for(let mesh of g.children){if(!mesh.isMesh||Array.isArray(mesh.material))continue;
  const raw=mesh.geometry,geo=raw.index?raw.toNonIndexed():raw,attrs=geo.attributes,p=attrs.position,n=attrs.normal,u=attrs.uv;
  if(!buckets.has(mesh.material))buckets.set(mesh.material,{pos:[],norm:[],uv:[]});
  const out=buckets.get(mesh.material);normalMatrix.getNormalMatrix(mesh.matrix);
  for(let i=0;i<p.count;i++){vec.fromBufferAttribute(p,i).applyMatrix4(mesh.matrix);out.pos.push(vec.x,vec.y,vec.z);if(n)nrm.fromBufferAttribute(n,i).applyMatrix3(normalMatrix).normalize();else nrm.set(0,1,0);out.norm.push(nrm.x,nrm.y,nrm.z);out.uv.push(u?u.getX(i):0,u?u.getY(i):0)}
  if(geo!==raw)geo.dispose();raw.dispose();
 }
 g.clear();
 for(let [material,out] of buckets){let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(out.pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(out.norm,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(out.uv,2));geo.computeBoundingBox();geo.computeBoundingSphere();g.add(new THREE.Mesh(geo,material))}
 return g;
}
function makeBus(service=null){
 const g=new THREE.Group();
 // Indian ordinary bus proportions: tall body, high side windows, two axles, red/cream public-bus-inspired livery.
 box(2.55,.68,10.5,mats.dark,g,0,.62,0);
 box(2.52,1.28,10.4,mats.paint,g,0,1.37,0);
 box(2.51,1.05,10.4,mats.cream,g,0,2.54,0);
 box(2.60,.18,10.55,mats.cream,g,0,3.18,0);
 box(2.56,.13,10.1,mats.paint,g,0,3.3,0);
 // front & rear face
 box(2.28,1.15,.055,mats.glassFront,g,0,2.48,5.23);
 box(.055,1.18,.08,mats.cream,g,0,2.48,5.27);
 box(2.20,.90,.055,mats.glass,g,0,2.50,-5.23);
 box(2.38,.29,.12,mats.metal,g,0,.85,5.28);
 box(2.35,.28,.12,mats.metal,g,0,.85,-5.28);
 box(1.44,.30,.06,mats.dark,g,0,1.07,5.31);
 for(let k=0;k<7;k++)box(.085,.25,.06,mats.metal,g,-.60+k*.20,1.07,5.35);
 [-.89,.89].forEach(x=>{box(.42,.27,.10,mats.light,g,x,1.39,5.27);box(.23,.37,.09,mats.tail,g,x,.98,-5.28)});
 const signMat=new THREE.MeshBasicMaterial({map:textureText(service?.operator||'ATTAPPADI')});box(2.15,.27,.075,signMat,g,0,3.02,5.27);
 const rearMat=new THREE.MeshBasicMaterial({map:textureText(service?.operator||'KSRTC-STYLE')});box(1.78,.24,.055,rearMat,g,0,3.01,-5.27);
 const plate=new THREE.MeshBasicMaterial({map:textureText(service?'SCHEDULED':'KL 50 · BUS 01','', '#dfa844','#18271a')});box(.86,.20,.05,plate,g,0,.81,-5.36);
 for(let side of [-1,1]){
  let x=side*1.28;
  for(let n=0;n<6;n++){let z=-4.20+n*1.55;box(.035,.77,1.27,mats.glass,g,x,2.51,z);box(.055,.075,1.34,mats.metal,g,x,2.11,z)}
  box(.045,.13,10.14,mats.cream,g,x,1.87,0);
  box(.04,.13,10.15,mats.yellow,g,x,1.09,0);
  // door panes and step
  box(.055,1.75,1.10,mats.dark,g,x,1.74,4.48);
  box(.061,.92,.48,mats.glass,g,x,2.23,4.72);box(.061,.92,.48,mats.glass,g,x,2.23,4.20);
  box(.10,.14,1.1,mats.metal,g,side*1.32,.78,4.48);
  box(.22,.055,.62,mats.metal,g,side*1.39,2.64,5.02);box(.15,.38,.25,mats.glassFront,g,side*1.51,2.59,5.25);
  for(let z of [-3.35,3.12]){let w=cyl(.52,.37,mats.rubber,g,side*1.13,.55,z,true);cyl(.29,.385,mats.metal,g,side*1.13,.55,z,true);cyl(.10,.4,mats.dark,g,side*1.13,.55,z,true)}
 }
 box(.65,.09,1.38,mats.dark,g,0,3.4,-1.25);
 const trim=mat('#397b47',{roughness:.57}),chrome=mat('#b7c3c2',{roughness:.23,metalness:.75}),lightRubber=mat('#424748');
 for(let side of [-1,1]){
  const x=side*1.30;box(.035,.13,10.1,trim,g,x,1.94,0);
  box(.032,.055,10.05,chrome,g,x,3.07,0);
  box(.035,.045,10.02,mats.dark,g,x,1.19,0);
  for(let i=0;i<6;i++){let z=-4.20+i*1.55;box(.04,.68,.045,chrome,g,x,2.51,z);box(.035,.035,1.23,mats.dark,g,x,2.49,z)}
  for(let i=0;i<4;i++)box(.05,.19,.08,chrome,g,x,1.18,-3.5+i*.92);
  box(.04,.44,.38,mats.dark,g,x,1.34,-4.83);
  for(let z of [-3.35,3.12]){cyl(.41,.38,lightRubber,g,side*1.13,.55,z,true);cyl(.26,.40,chrome,g,side*1.13,.55,z,true);for(let n=0;n<6;n++){let a=n*PI/3;cyl(.032,.03,mats.dark,g,side*1.345,.55+Math.cos(a)*.17,z+Math.sin(a)*.17,true)}}
  // Rear mudflap and bumper reflector.
  box(.36,.30,.07,mats.rubber,g,side*.99,.45,-3.91);
  box(.17,.095,.06,mats.yellow,g,side*.99,.72,-5.37);
 }
 // Roof rack and subtle rear grille / tail trim, independently modelled.
 for(let x of [-.92,.92]){box(.06,.06,5.6,chrome,g,x,3.55,-1.0);for(let z of [-3.65,-1.9,-.15,1.72])box(.055,.20,.055,chrome,g,x,3.46,z)}
 for(let z of [-3.65,-2.75,-1.85,-.95,-.05,.85,1.72])box(1.88,.045,.05,chrome,g,0,3.52,z);
 for(let n=0;n<7;n++)box(1.35,.045,.035,mats.dark,g,0,1.05+n*.059,-5.305);
 box(2.25,.075,.065,trim,g,0,1.92,-5.29);
 box(2.25,.05,.065,chrome,g,0,2.03,-5.29);
 return g;
}
function makeAuto(){
 const g=new THREE.Group(),yellow=mat('#e7b62b',{roughness:.46}),black=mat('#252a29',{roughness:.54}),canvas=mat('#302d27',{roughness:.92}),trim=mat('#b0b4a9',{metalness:.55,roughness:.36});
 box(1.42,.48,2.55,black,g,0,.62,-.15);box(1.42,.37,2.49,yellow,g,0,.98,-.18);
 box(1.36,.80,1.52,canvas,g,0,1.46,-.48);
 box(1.48,.15,2.38,black,g,0,2.02,-.1);
 box(1.21,.53,.075,mats.glass,g,0,1.57,1.04);box(1.32,.35,.12,yellow,g,0,1.1,1.04);
 box(.90,.30,.055,mats.glassFront,g,0,1.60,-1.26);
 box(.82,.35,.06,yellow,g,0,.79,-1.43);box(.88,.13,.12,trim,g,0,.49,-1.48);
 for(let side of [-1,1]){box(.085,1.1,.09,black,g,side*.63,1.40,.95);box(.09,1.1,.09,black,g,side*.63,1.40,-1.06);box(.045,.48,.30,yellow,g,side*.70,1.03,.53);
  cyl(.29,.22,mats.rubber,g,side*.63,.31,-.91,true);cyl(.15,.24,mats.metal,g,side*.63,.31,-.91,true);
  box(.15,.13,.045,mats.tail,g,side*.47,.80,-1.47);
  box(.16,.22,.12,mats.glass,g,side*.82,1.63,.84);
 }
 cyl(.29,.20,mats.rubber,g,0,.31,1.19,true);cyl(.16,.22,trim,g,0,.31,1.19,true);
 box(.40,.16,.12,mats.light,g,0,1.03,1.25);box(.52,.16,.05,new THREE.MeshBasicMaterial({map:textureText('AUTO')}),g,0,1.90,-1.26);
 return g;
}
function makeElephant(){
 const g=new THREE.Group(),skin=mat('#777c73',{roughness:1}),ear=mat('#8d8d81'),dark=mat('#373a37');
 const ell=(x,y,z,sx,sy,sz,material=skin)=>{let o=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);g.add(o);return o};
 ell(0,1.85,-.1,.92,1.04,1.6);ell(0,2.07,1.26,.63,.67,.70);ell(0,2.25,1.48,.31,.37,.36);
 for(let side of [-1,1]){let a=ell(side*.67,2.08,1.13,.13,.55,.64,ear);a.rotation.y=side*.2;ell(side*.48,2.31,1.70,.033,.04,.035,dark);
  for(let z of [-.97,.78]){ell(side*.54,.67,z,.23,.74,.24);ell(side*.54,.15,z,.28,.14,.29)}
 }
 const points=[new V(0,1.94,1.66),new V(0,1.22,1.99),new V(0,.68,2.20),new V(0,.48,2.49)];
 const tube=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),12,.15,10,false),skin);g.add(tube);
 const tail=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V(0,1.9,-1.6),new V(.13,1.35,-1.81),new V(.19,.91,-1.9)]),8,.055,6,false),skin);g.add(tail);g.visible=false;return g;
}
function wildlifeReset(){
 const ghat=meta.scenarios.find(x=>x.id==='ghat');const at=Math.max(state.scenario.start+85,ghat.start+275);
 Object.assign(wildlife,{at:realWorld.isGhat(at)&&at<state.scenario.end-40?at:null,started:false,done:false,t:0,lat:-5.8,warned:false});
 if(elephant)elephant.visible=false;
}
function wildlifeUpdate(dt){
 if(wildlife.at===null||wildlife.done||state.mode!=='play')return;
 const dist=wildlife.at-state.d;
 if(!wildlife.started&&dist<48&&dist>0){wildlife.started=true;notify('Wildlife crossing ahead · slow down and stop',3.5)}
 if(!wildlife.started)return;
 // Cross only when the player has yielded or the vehicle remains well back.
 if(dist>9||Math.abs(state.v)<.9||wildlife.lat>4.9){wildlife.t+=dt;wildlife.lat=Math.min(5.8,-5.8+wildlife.t*1.05)}
 if(dist>0&&dist<12&&wildlife.lat<4.9&&Math.abs(state.lat-wildlife.lat)<3&&state.v>1.4){
   state.v=Math.min(state.v,1.4);state.cruise=false;$('cruise').classList.remove('active');$('cruise').textContent=tr('CRUISE OFF');
   if(!wildlife.warned){wildlife.warned=true;state.score=Math.max(0,state.score-20);notify('Stop and let the elephant cross',2.6)}
 }
 if(wildlife.lat>=5.8||dist<-10){wildlife.done=true;if(elephant)elephant.visible=false;if(dist>=-10){state.score+=25;notify('Wildlife safely crossed · +25',2)}return}
 if(elephant){const q=sample(wildlife.at);elephant.position.set(q.x+q.nx*wildlife.lat,q.y+.1+Math.sin(wildlife.t*7)*.035,q.z+q.nz*wildlife.lat);elephant.rotation.y=q.yaw+PI*.5;elephant.visible=true}
}
function makeCar(col='#e5dcc8',truck=false){
 const g=new THREE.Group(),body=mat(col),glass=mats.glass;
 if(truck){box(2.35,1.10,5.8,body,g,0,.97,0);box(2.28,1.28,2.20,mats.cream,g,0,2.07,1.65);box(2.27,.55,.055,glass,g,0,2.34,2.76);box(2.34,1.65,3.10,body,g,0,1.94,-1.45)}
 else{box(1.84,.60,4.3,body,g,0,.56,0);box(1.60,.59,2.38,glass,g,0,1.11,-.12);box(1.61,.12,2.4,body,g,0,1.45,-.12)}
 let width=truck?1.11:.86,rad=truck?.48:.33;for(let s of [-1,1])for(let z of [truck?-1.9:-1.28,truck?1.85:1.30]){cyl(rad,.28,mats.rubber,g,s*width,rad,z,true);cyl(rad*.56,.29,mats.metal,g,s*width,rad,z,true)}
 for(let s of [-1,1]){box(.30,.17,.05,mats.light,g,s*(width-.17),.67,truck?2.93:2.16);box(.25,.15,.05,mats.tail,g,s*(width-.17),.63,truck?-2.93:-2.16)}
 return g;
}
function createSky(){
 const geom=new THREE.SphereGeometry(6000,24,16);
 const sm=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:{value:new THREE.Color('#7ab6dc')},bottom:{value:new THREE.Color('#d2e1d2')},sun:{value:new V(.48,.57,-.55).normalize()},sunColor:{value:new THREE.Color('#fff4c5')}},vertexShader:'varying vec3 vP; void main(){vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec3 vP; uniform vec3 top; uniform vec3 bottom; uniform vec3 sun; uniform vec3 sunColor; void main(){vec3 n=normalize(vP);float a=pow(max(n.y,0.0),.7);vec3 c=mix(bottom,top,a);float s=pow(max(dot(n,sun),0.0),240.0);gl_FragColor=vec4(c+sunColor*s*.9,1.0);}'});
 const sph=new THREE.Mesh(geom,sm);sph.frustumCulled=false;scene.add(sph);return sph;
}
function setWeather(w){
 state.weather=w;if(fallback)return;
 const cfg=WEATHER[w]||WEATHER.day;
 sky.material.uniforms.top.value.set(cfg.top);sky.material.uniforms.bottom.value.set(cfg.bottom);sky.material.uniforms.sunColor.value.set(cfg.sun);sky.material.uniforms.sun.value.set(.48,w==='dawn'?.14:.57,-.55).normalize();
 scene.fog.color.set(cfg.fog);scene.fog.near=cfg.near;scene.fog.far=cfg.far;sun.intensity=cfg.sunPower;sun.color.set(cfg.sun);worldLight.intensity=cfg.ambient;
 mats.road.roughness=cfg.rough;mats.ghatRoad.roughness=cfg.rough;
 mats.potWet.color.set(w==='rain'?'#556d71':'#383e3d');mats.potWet.roughness=w==='rain'?.17:.92;mats.road.metalness=w==='rain'?.25:0;mats.ghatRoad.metalness=w==='rain'?.25:0;
 for(let l of headlights)l.visible=w==='night'||w==='mist'||w==='rain';
 if(rainMesh)rainMesh.visible=w==='rain';
}
let rainMesh,rainArray,rainDrops=[];
function makeRain(){
 rainArray=new Float32Array(800*6);const rnd=seedRand(4321);rainDrops=Array.from({length:800},()=>({x:(rnd()-.5)*80,y:rnd()*38,z:(rnd()-.5)*80}));
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(rainArray,3));rainMesh=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#cddfdf',transparent:true,opacity:.35}));rainMesh.frustumCulled=false;scene.add(rainMesh);rainMesh.visible=false;
}
function rainUpdate(){
 if(fallback||!rainMesh.visible)return;
 for(let i=0;i<800;i++){let j=i*6,r=rainDrops[i];r.y-=frameDelta*18;if(r.y<0)r.y+=38;let x=r.x+bus.position.x,z=r.z+bus.position.z,y=bus.position.y+r.y;rainArray.set([x,y,z,x+.3,y-1.7,z+.22],j)}rainMesh.geometry.attributes.position.needsUpdate=true;
}
function landTile(ix,iz,lod){
 const step=lod===0?1:3,tile=32,x0=ix*tile,z0=iz*tile,xmax=Math.min(meta.nx-1,x0+tile),zmax=Math.min(meta.nz-1,z0+tile),xs=[],zs=[];
 for(let i=x0;i<xmax;i+=step)xs.push(i);xs.push(xmax);for(let i=z0;i<zmax;i+=step)zs.push(i);zs.push(zmax);
 const positions=[],colors=[],uvs=[],indices=[],ncol=xs.length;
 for(let zi of zs)for(let xi of xs){let wx=meta.x0+xi*meta.spacing,wz=meta.z0+zi*meta.spacing,y=terrain[zi*meta.nx+xi]/2;
  positions.push(wx,y,wz);uvs.push(wx/48,wz/48);const n=Math.sin(xi*.87+zi*1.3)*.16+Math.sin(xi*.23-zi*.37)*.12;
  const col=realWorld.landColor(wx,wz,y,n);colors.push(col.r,col.g,col.b)}
 for(let z=0;z<zs.length-1;z++)for(let x=0;x<xs.length-1;x++){let a=z*ncol+x,b=a+1,c=a+ncol,d=c+1;indices.push(a,c,b,b,c,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();const mesh=new THREE.Mesh(g,mats.land);mesh.name='Terrain';return mesh;
}
function refreshLand(q,force=false){
 if(fallback)return;
 const tile=meta.spacing*32,ix=Math.floor((q.x-meta.x0)/tile),iz=Math.floor((q.z-meta.z0)/tile),maxX=Math.floor((meta.nx-2)/32),maxZ=Math.floor((meta.nz-2)/32);
 const wanted=new Set(),radius=3,missing=[],wantedByTile=new Map();
 for(let z=Math.max(0,iz-radius);z<=Math.min(maxZ,iz+radius);z++)for(let x=Math.max(0,ix-radius);x<=Math.min(maxX,ix+radius);x++){
  let lod=Math.max(Math.abs(x-ix),Math.abs(z-iz))>1?1:0,key=x+','+z+','+lod;wanted.add(key);wantedByTile.set(x+','+z,key);
  if(!landChunks.has(key))missing.push({x,z,lod,key,dist:Math.hypot(x-ix,z-iz)})
 }
 missing.sort((a,b)=>a.dist-b.dist);for(const t of (force?missing:missing.slice(0,2))){let mesh=landTile(t.x,t.z,t.lod);scene.add(mesh);landChunks.set(t.key,mesh)}
 for(const [key,m] of landChunks)if(!wanted.has(key)){let replacement=wantedByTile.get(key.split(',').slice(0,2).join(','));if(replacement&&!landChunks.has(replacement))continue;scene.remove(m);m.geometry.dispose();landChunks.delete(key)}
}
function ribbon(ds,offsets,colors,heights=null){
 const pos=[],cols=[],uv=[],ix=[],c=new THREE.Color(),N=offsets.length;
 for(let i=0;i<ds.length;i++){
  const p=sample(ds[i]),w=realWorld.halfWidth(ds[i]);
  for(let j=0;j<N;j++){let off=offsets[j];off=Math.sign(off)*(Math.abs(off)<=3.6?Math.abs(off)*w/3.5:Math.abs(off)+w-3.5);
   let x=p.x+p.nx*off,z=p.z+p.nz*off,y=p.y;if(heights)y=heights(j,p,x,z,off,ds[i]);
   pos.push(x,y,z);uv.push(off/7,ds[i]/7);if(Math.abs(offsets[j])>=9)c.set(realWorld.landHex(x,z));else c.set(colors[j]);cols.push(c.r,c.g,c.b)}
 }
 for(let i=0;i<ds.length-1;i++)for(let j=0;j<N-1;j++){let a=i*N+j,b=a+1,k=a+N,l=k+1;ix.push(a,b,k,b,l,k)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();return new THREE.Mesh(geo,realWorld.isGhat(ds[Math.floor(ds.length/2)])?mats.ghatRoad:mats.road);
}
function roadStrip(ds){
 let offs=[-24,-10,-4.6,-3.55,-3.45,0,3.45,3.55,4.6,10,24];
 let col=['#557044','#69764c','#8d795f','#555655','#555655','#555655','#555655','#555655','#8d795f','#69764c','#557044'];
 return ribbon(ds,offs,col,(j,p,x,z,off,d)=>{
  if(Math.abs(offs[j])<=3.55)return p.y+.09;if(Math.abs(offs[j])<=4.6)return p.y-.09;
  if(realWorld.isBridge(d))return heightAt(x,z)+.04;
  if(Math.abs(offs[j])<=10)return lerp(p.y-.13,heightAt(x,z)+.06,.62);
  return heightAt(x,z)+.05});
}
function markings(ds){
 // One dashed centre line plus road edges, tessellated independently.
 const pos=[],ix=[];function quad(d0,d1,lat,w){
  const a=sample(d0),b=sample(d1),start=pos.length/3;
  for(const [p,o,dd] of [[a,lat-w,d0],[a,lat+w,d0],[b,lat-w,d1],[b,lat+w,d1]]){let off=o;if(Math.abs(lat)>2)off=o*realWorld.halfWidth(dd)/3.50;pos.push(p.x+p.nx*off,p.y+.125,p.z+p.nz*off);}
  ix.push(start,start+1,start+2,start+1,start+3,start+2);
 }
 let start=ds[0],end=ds.at(-1);
 for(let d=Math.ceil(start/10)*10;d+4<end;d+=10)if(realWorld.marksAt(d))quad(d,d+4,0,.064);
 for(let i=0;i<ds.length-1;i++){if(!realWorld.marksAt(ds[i]))continue;quad(ds[i],ds[i+1],-3.2,.045);quad(ds[i],ds[i+1],3.2,.045)}
 let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:'#eee8d0',side:THREE.DoubleSide,roughness:1}));
}
function instanced(geometry,material,items){
 if(!items.length)return null;
 const m=new THREE.InstancedMesh(geometry,material,items.length),o=new THREE.Object3D();
 items.forEach((q,i)=>{o.position.set(q.x,q.y,q.z);o.rotation.set(0,q.yaw||0,0);o.scale.set(q.sx??1,q.sy??1,q.sz??1);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(q.color)m.setColorAt(i,new THREE.Color(q.color))});m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();return m;
}
function sceneryChunk(start,end,g,idx){
 const rnd=seedRand(idx+1200),trunks=[],leaves=[],leaf2=[],posts=[],rails=[];
 // Sparse procedural roadside vegetation grounded against actual terrain, denser in the Churam.
 const ghat=start>meta.scenarios[0].start-900&&start<meta.scenarios[0].end;
 let spacing=ghat?13:25;
 for(let d=start+5;d<end;d+=spacing){let p=sample(d);for(let side of [-1,1]){
  let dist=9+rnd()*40;let x=p.x+p.nx*side*dist,z=p.z+p.nz*side*dist,y=heightAt(x,z);let scale=.65+rnd()*.75;
  if(Math.abs(y-p.y)>38)continue;
  trunks.push({x,y:y+1.8*scale,z,sx:scale,sy:scale,sz:scale});
  let leaf={x,y:y+4.4*scale,z,sx:scale*(1.3+rnd()*.55),sy:scale*(1.1+rnd()*.50),sz:scale*(1.1+rnd()*.55),color:rnd()>.42?'#4c7d40':'#305a34'};
  (rnd()>.4?leaves:leaf2).push(leaf);
  if(ghat&&rnd()>.30){let dist2=dist+15+rnd()*40,x2=p.x+p.nx*side*dist2,z2=p.z+p.nz*side*dist2,y2=heightAt(x2,z2),s2=.8+rnd()*.55;
   trunks.push({x:x2,y:y2+1.8*s2,z:z2,sx:s2,sy:s2,sz:s2});leaf2.push({x:x2,y:y2+4.4*s2,z:z2,sx:s2*1.2,sy:s2*1.25,sz:s2*1.3,color:'#3a6a39'})}
 }}
 // Guardrails on bends, simple reflector posts elsewhere; all scenery is illustrative.
 for(let d=start+4;d<end-3;d+=10){
  let p=sample(d),curv=Math.abs(curvature(d));if(ghat||curv>.012){let side=curvature(d)>0?1:-1,off=4.2*side,px=p.x+p.nx*off,pz=p.z+p.nz*off;
   posts.push({x:px,y:p.y+.32,z:pz,sx:.9,sy:1,sz:1,yaw:p.yaw});
   if(curv>.005){rails.push({x:px,y:p.y+.67,z:pz,sx:.9,sy:1,sz:10,yaw:p.yaw})}
  }}
 const add=m=>{if(m)g.add(m)};
 add(instanced(new THREE.CylinderGeometry(.20,.29,3.7,6),mats.trunk,trunks));
 add(instanced(new THREE.IcosahedronGeometry(2.45,1),mats.leaf,leaves));
 add(instanced(new THREE.IcosahedronGeometry(2.7,1),mats.leaf2,leaf2));
 add(instanced(new THREE.BoxGeometry(.16,.88,.16),mats.post,posts));
 add(instanced(new THREE.BoxGeometry(.12,.18,1),mats.rail,rails));
}
function potholeMesh(defects){
 const group=new THREE.Group(),positions=[[],[],[]];
 for(let p of defects){
  const pt=(angle,size,y)=>{let d=p.d+Math.cos(angle)*p.long*size,offset=p.lat+Math.sin(angle)*p.wide*size,q=sample(d);return [q.x+q.nx*offset,q.y+y,q.z+q.nz*offset]};
  const center=(height)=>{let q=sample(p.d);return [q.x+q.nx*p.lat,q.y+height,q.z+q.nz*p.lat]};
  for(let i=0;i<10;i++){let j=(i+1)%10,a=i*PI/5,b=j*PI/5;
   let e1=pt(a,p.shape[i],.137),e2=pt(b,p.shape[j],.137),n1=pt(a,p.shape[i]*.79,.141),n2=pt(b,p.shape[j]*.79,.141);
   positions[0].push(...e1,...e2,...n2,...e1,...n2,...n1);
   positions[1].push(...n1,...n2,...center(.145));
   if(i%2===0)positions[2].push(...pt(a,p.shape[i]*.58,.151),...pt(b,p.shape[j]*.58,.151),...center(.151))
  }
 }
 for(let i=0;i<3;i++){if(!positions[i].length)continue;let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions[i],3));geo.computeVertexNormals();let m=new THREE.Mesh(geo,[mats.potEdge,mats.potDark,mats.potWet][i]);if(i===2)m.name='wet pothole';group.add(m)}
 return group;
}
function roughPatchMesh(start,end){
 const group=new THREE.Group(),pts=[[],[]];
 for(const patch of roughPatches(start,end,realWorld.isGhat)){
  const vertices=[];
  for(let i=0;i<=5;i++){
   const d=patch.d+(i/5-.5)*patch.length*2,q=sample(d),edge=realWorld.halfWidth(d),jag=.62+.38*Math.sin(i*2.5+patch.variation*7),off=patch.side*(edge-.02);
   for(let off2 of [off,off-patch.side*patch.width*jag])vertices.push([q.x+q.nx*off2,q.y+.126,q.z+q.nz*off2]);
  }
  for(let i=0;i<5;i++){const n=i*2;pts[0].push(...vertices[n],...vertices[n+1],...vertices[n+2],...vertices[n+1],...vertices[n+3],...vertices[n+2])}
  if(patch.shade){
   const q=sample(patch.d),at=(along,off)=>[q.x+q.tx*along+q.nx*off,q.y+.128,q.z+q.tz*along+q.nz*off];
   let a=at(-patch.length*.52,patch.side*.30),b=at(-patch.length*.32,patch.side*2.35),c=at(patch.length*.48,patch.side*2.15),d=at(patch.length*.37,patch.side*.45);
   pts[1].push(...a,...b,...c,...a,...c,...d);
  }
 }
 for(let i=0;i<2;i++){if(!pts[i].length)continue;let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pts[i],3));geo.computeVertexNormals();group.add(new THREE.Mesh(geo,i?mats.tarmacRepair:mats.gravelPatch))}
 return group;
}
function buildRoadChunk(idx){
 const start=idx*360,end=Math.min(meta.distance,start+360);let ds=[];
 for(let d=start;d<end;d+=5)ds.push(d);ds.push(end);
 const g=new THREE.Group();realWorld.renderChunk(idx,g,mats);g.add(roadStrip(ds));g.add(roughPatchMesh(start,end));g.add(potholeMesh(defectsIn(start,end,realWorld.isGhat)));scene.add(g);return g
}
function removeGroup(g){scene.remove(g);g.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
function refreshRoad(d,force=false){
 if(fallback)return;
 const idx=Math.floor(d/360),wanted=new Set(),missing=[];
 for(let i=Math.max(0,idx-8);i<=Math.min(Math.floor(meta.distance/360),idx+10);i++){
  if(i*360>=meta.distance)continue;wanted.add(i);if(!roadChunks.has(i))missing.push(i);
 }
 missing.sort((a,b)=>Math.abs(a-idx)-Math.abs(b-idx));for(const i of (force?missing:missing.slice(0,2)))roadChunks.set(i,buildRoadChunk(i));
 for(const [i,g] of roadChunks)if(!wanted.has(i)){removeGroup(g);roadChunks.delete(i)}
}
function makeShelter(stop,index){
 const grp=new THREE.Group(),p=sample(stop.d);grp.position.set(p.x+p.nx*7,p.y-.1,p.z+p.nz*7);grp.rotation.y=p.yaw;
 box(3,.17,4,mats.concrete,grp,0,.06,0);
 for(let x of [-1.25,1.25])for(let z of [-1.55,1.55])box(.13,2.25,.13,mats.metal,grp,x,1.24,z);
 box(3.35,.18,4.25,mats.roof,grp,0,2.50,0);
 box(.18,.43,3.15,mats.stop,grp,-.78,.57,0);
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(3.2,.70),new THREE.MeshBasicMaterial({map:textureText(stop.name.toUpperCase()),side:THREE.DoubleSide}));sign.position.set(0,2.85,1.95);grp.add(sign);
 const st=CORRIDOR_STOPS.find(z=>z.id===stop.id)||resolveStop(stop.name);
 if(st){
  const signGroup=new THREE.Group();signGroup.position.set(-.25,0,3.45);grp.add(signGroup);
  box(.15,2.4,.15,mats.dark,signGroup,-1.41,1.16,0);box(.15,2.4,.15,mats.dark,signGroup,1.41,1.16,0);
  const board=stationBoard(st,timetableDb,getLanguage(),timetableError),tex=new THREE.CanvasTexture(board);tex.colorSpace=THREE.SRGBColorSpace;
  const panel=new THREE.MeshBasicMaterial({map:tex,side:THREE.FrontSide,toneMapped:false});
  for(const angle of [-PI/4,3*PI/4]){
   const sign=new THREE.Mesh(new THREE.PlaneGeometry(3.45,2.24),panel);
   sign.position.set(Math.sin(angle)*.09,2.07,Math.cos(angle)*.09);sign.rotation.y=angle;signGroup.add(sign)
  }
  worldSigns.push({st,tex});
 }
 // small waiting figures, procedural silhouettes
 let rnd=seedRand(index+677);for(let k=0;k<2+(index%3);k++){let x=.35+rnd()*.7,z=-1.2+rnd()*2.4;const material=mat(['#b9a970','#667b86','#844e43','#688961'][k%4]);cyl(.20,1.05,material,grp,x,.92,z);const head=new THREE.Mesh(new THREE.SphereGeometry(.19,8,6),mat('#b58f72'));head.position.set(x,1.64,z);grp.add(head);box(.12,.62,.13,mats.dark,grp,x-.10,.37,z);box(.12,.62,.13,mats.dark,grp,x+.10,.37,z)}
 scene.add(grp);return grp;
}
function makeVillage(stop,index){
 const g=new THREE.Group(),rnd=seedRand(900+index),origin=sample(stop.d);
 // Stylized Kerala roadside house silhouettes near village hubs.
 for(let k=0;k<9;k++){let along=stop.d+(rnd()-.5)*165,side=rnd()<.5?1:-1,q=sample(clamp(along,2,meta.distance-2)),dist=19+rnd()*28,x=q.x+q.nx*dist*side,z=q.z+q.nz*dist*side,y=heightAt(x,z);let h=2.5+rnd()*.8,w=5+rnd()*2,l=5+rnd()*5;
  const house=new THREE.Group();house.position.set(x,y,z);house.rotation.y=q.yaw+PI/2;
  box(w,h,l,mats.stop,house,0,h/2,0);let roof=new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w,l)*.62,1.3,4),mats.roof);roof.rotation.y=PI/4;roof.position.y=h+.65;house.add(roof);
  box(1.1,1.8,.09,mats.dark,house,0,.9,l/2+.04);box(1,.75,.1,mats.glass,house,-w*.27,1.45,l/2+.05);box(1,.75,.1,mats.glass,house,w*.27,1.45,l/2+.05);
  g.add(house)
 }
 scene.add(g);return g;
}
function makeTraffic(){
 const cols=['#cfdbcb','#346479','#d0a851','#c0c3aa','#a65e44','#6e8978'];
 traffic=cols.map((c,i)=>{const mesh=fallback?{position:new V(),rotation:new THREE.Euler(),visible:true}:makeCar(c,i===3);if(!fallback)scene.add(mesh);return {mesh,d:0,speed:(28+i*3)/3.6,direction:i%4===3?1:-1,lane:i%4===3?1.75:-1.75}});
}
function resetTraffic(){
 for(let i=0;i<traffic.length;i++){let t=traffic[i];t.d=clamp(state.d+220+i*135,0,meta.distance);if(i===3)t.d=clamp(state.d+120,0,meta.distance)}
}
function updateTraffic(dt){
 for(let i=0;i<traffic.length;i++){
  let t=traffic[i];t.d+=t.direction*t.speed*dt;
  if(Math.abs(t.d-state.d)>1250||t.d<0||t.d>meta.distance){t.d=clamp(state.d+450+i*90,0,meta.distance);if(t.direction>0)t.d=clamp(state.d+180,0,meta.distance)}
  t.lane=t.direction*laneCenterAt(t.d);const q=sample(t.d);t.mesh.position.set(q.x+q.nx*t.lane,q.y+.1,q.z+q.nz*t.lane);t.mesh.rotation.y=q.yaw+(t.direction===-1?PI:0);
  t.mesh.visible=Math.abs(t.d-state.d)<1050;
  if(state.mode==='play'&&!state.walking&&state.collision<=0&&Math.abs(t.d-state.d)<(t.direction===1?7.5:7.1)&&Math.abs(t.lane-state.lat*(state.dir||1))<2.0&&Math.abs(state.v)>1){
   state.condition=Math.max(10,state.condition-10);state.comfort=Math.max(0,state.comfort-13);state.score=Math.max(0,state.score-35);state.v*=.3;state.lat=laneCenterAt(state.d);state.collision=2.7;notify('⚠ Traffic contact · drive safely');playBeep(150)
  }
 }
}
function laneCenterAt(d){return realWorld.halfWidth(d)*.5;}
let timetableDb=null,timetableUpdated=0,timetableError=false,timetableReturn='menu',scheduledPositions=[],scheduledMeshes=new Map(),operatorModels=new Map(),lastScheduleSample=0,lastScheduleUI=0;
const msName=(en,ml)=>getLanguage()==='ml'?(ml||tr(en)):en;
const scheduleText=(en,ml)=>getLanguage()==='ml'?ml:en;
async function fetchTimetable(){
 try{let r=await fetch('/api/busroutes',{cache:'no-store',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('schedule');let records=await r.json();if(!Array.isArray(records))throw Error('schedule');
  timetableDb=compileTimetable(records);timetableUpdated=Date.now();timetableError=false;updateScheduleStatus();renderTransitPreview();refreshWorldBoards(0,true);if(!$('timetable').classList.contains('hidden'))renderTimetable();
 }catch(e){timetableError=true;updateScheduleStatus();renderTransitPreview();refreshWorldBoards(0,true);if(!$('timetable').classList.contains('hidden'))renderTimetable()}
}
function updateScheduleStatus(){const el=$('scheduleStatus');if(!el)return;
 el.textContent=timetableDb?scheduleText(timetableDb.mappedTrips+' corridor services · '+(timetableError?'last saved feed':'live timetable'),timetableDb.mappedTrips+' സർവീസുകൾ · '+(timetableError?'അവസാനം ലഭിച്ച ടൈംടേബിൾ':'ലൈവ് ടൈംടേബിൾ')):timetableError?scheduleText('Timetable unavailable','ടൈംടേബിൾ ലഭ്യമല്ല'):scheduleText('Connecting to Bus Timings…','ബസ് ടൈമിംഗ്‌സ് ലോഡ് ചെയ്യുന്നു…');
}
function stationLabel(s){return getLanguage()==='ml'?s.ml:s.name}
function refreshWorldBoards(now,force=false){
 if(!force&&now-lastWorldBoard<15000)return;lastWorldBoard=now;
 for(let o of worldSigns){o.tex.image=stationBoard(o.st,timetableDb,getLanguage(),timetableError);o.tex.needsUpdate=true}
}
function fillWalkStations(){
 const select=$('walkStation');let before=select.value;
 select.replaceChildren(...CORRIDOR_STOPS.map(st=>{let opt=document.createElement('option');opt.value=st.id;opt.textContent=stationLabel(st);return opt}));select.value=before||'MANNARKKAD';
}
function walkGround(q,lat){const raw=heightAt(q.x+q.nx*lat,q.z+q.nz*lat),w=realWorld.halfWidth(state.d);return Math.abs(lat)<=w+.7?q.y:lerp(q.y,raw,clamp((Math.abs(lat)-w-.7)/6,0,1))}
function ptzValues(){return ptz?.p||{pan:0,tilt:0,zoom:1}}
function applyZoom(){if(fallback||!camera)return;const z=ptzValues().zoom;if(Math.abs(camera.zoom-z)>.001){camera.zoom=z;camera.updateProjectionMatrix()}}
function tiltTarget(desired,target,tilt){
 if(Math.abs(tilt)<.00001)return;const v=target.clone().sub(desired),flat=Math.hypot(v.x,v.z);if(flat<.0001)return;
 const pitch=clamp(Math.atan2(v.y,flat)+tilt,-1.35,1.35);target.y=desired.y+flat*Math.tan(pitch);
}
function orbitCamera(desired,target,center,pan){
 if(Math.abs(pan)<.00001)return;const yAxis=new V(0,1,0);
 for(const v of [desired,target]){v.sub(center);v.applyAxisAngle(yAxis,pan);v.add(center)}
}
function walkPose(q,instant=false){
 if(fallback){if(instant)fallbackYaw=q.yaw+walkAngle;show('cockpit',false);return}
 const p=parked||{d:state.d,lat:0,dir:1},qb=playerSample(p.d,p.dir||1),bp=new V(qb.x+qb.nx*p.lat,qb.y+.11,qb.z+qb.nz*p.lat);bus.visible=!state.passenger&&!state.walkOnly;busShadow.visible=!state.passenger&&!state.walkOnly;bus.position.copy(bp);bus.rotation.set(-Math.atan(qb.slope)*.6,qb.yaw,0);busShadow.position.set(bp.x,qb.y+.145,bp.z);busShadow.rotation.y=qb.yaw;busShadow.scale.set(VEHICLES[state.vehicle].width/2.6,VEHICLES[state.vehicle].length/10.5,1);
 const angle=q.yaw+walkAngle,third=walkThird&&!state.passengerRiding,foot=new V(q.x+q.nx*state.lat,walkGround(q,state.lat),q.z+q.nz*state.lat),dir=new V(Math.sin(angle),0,Math.cos(angle));
 if(walker){walker.group.visible=third;if(third){walker.group.position.copy(foot);walker.group.position.y+=walker.update(walkPhase,walkSpeed,frameDelta);const yaw=q.yaw+walkFacing;walker.group.rotation.y+=Math.atan2(Math.sin(yaw-walker.group.rotation.y),Math.cos(yaw-walker.group.rotation.y))*(1-Math.exp(-frameDelta*14))}}
 let desired=third?foot.clone().addScaledVector(dir,-5.2).add(new V(0,2.85,0)):foot.clone().add(new V(0,state.passengerRiding?2.65:1.73,0));
 let target=third?foot.clone().addScaledVector(dir,6).add(new V(0,1.25,0)):desired.clone().addScaledVector(dir,28).add(new V(0,-.6,0));tiltTarget(desired,target,ptzValues().tilt);
 if(instant){camPosition.copy(desired);camTarget.copy(target)}else{camPosition.lerp(desired,1-Math.exp(-frameDelta*12));camTarget.lerp(target,1-Math.exp(-frameDelta*12))}
 camera.position.copy(camPosition);camera.lookAt(camTarget);applyZoom();sky.position.copy(camera.position);sun.position.set(q.x-100,q.y+140,q.z-60);sun.target.position.set(q.x,q.y,q.z);show('cockpit',false)
}
function setWalkUI(on){
 document.body.classList.toggle('walking',on);show('walkControls',on);show('walkInfo',on);
 $('walkToggle').textContent=on?tr(hasExpandedVehicle(state.vehicle)?'RETURN TO VEHICLE':'RETURN TO BUS'):tr('WALK');$('walkToggle').setAttribute('aria-label',on?tr('Return to parked vehicle'):tr('Leave vehicle and walk'));
}
function startWalk(st=null){
 if(state.mode!=='play')return;
 if(state.walking)return;
 if(!st&&(Math.abs(state.v)>1.4||state.boarding>0)){notify(tr('Stop the vehicle before walking'),2);return}
 state.v=state.latV=state.steer=0;state.cruise=false;clearControls();
 if(st){state.d=clamp(st.d-10,0,meta.distance);state.lat=laneCenterAt(state.d);state.next=Math.max(0,state.stops.findIndex(x=>x.d>=st.d));}
 parked={d:state.d,lat:state.lat,camera:state.camera,dir:state.dir||1};
 ptz?.reset();ptz?.clear();state.dir=1;state.walking=true;walkThird=true;walkFacing=0;walkSpeed=0;walkPhase=0;walkJoystick?.reset();state.lat=st?6.1:realWorld.halfWidth(state.d)+1.2;walkAngle=0;state.camera=0;
 if(st){state.d=clamp(st.d-.5,0,meta.distance);walkAngle=.12}
 $('walkViewToggle').classList.remove('first-person');$('walkViewToggle').setAttribute('aria-label',tWorld('Switch to first-person view','ഫസ്റ്റ് പേഴ്സൺ കാഴ്ച'));setWalkUI(true);if(fallback&&qualityMode!=='performance'){renderScale=Math.max(.86,renderScale);resize()}show('stopPrompt',false);refreshRoad(state.d,true);refreshLand(sample(state.d),true);walkPose(sample(state.d),true);updateWalkHUD();eventTimer=0;$('notification').classList.remove('show');
}
function stopWalk(){
 if(!state.walking||!parked||state.passenger)return;clearControls();Object.assign(state,{d:parked.d,lat:parked.lat,camera:parked.camera,dir:parked.dir||1,v:0,latV:0,steer:0,walking:false});parked=null;ptz?.reset();ptz?.clear();setWalkUI(false);refreshRoad(state.d,true);refreshLand(sample(state.d),true);setBusPose(playerSample(state.d),true);updateHUD();notify(tr('Back in vehicle'),1.6);
}
function startStationWalk(override=null){
 const st=override?.d!==undefined?override:CORRIDOR_STOPS.find(x=>x.id===$('walkStation').value)||CORRIDOR_STOPS[0];selected='full';startScenario();startWalk(st);if(selection.mode==='walk'){state.walkOnly=true;document.body.classList.add('pure-walk');}
}
function walkStep(dt){
 if(state.passengerRiding){walkSpeed=0;return}
 const turn=(controls.left?1:0)-(controls.right?1:0);walkAngle+=turn*dt*1.55;
 let move=(controls.accel?1:0)-(controls.brake?1:0)+(walkJoystick?.value.forward||0),strafe=(controls.strafeLeft?1:0)-(controls.strafeRight?1:0)+(walkJoystick?.value.strafe||0);
 const mag=Math.hypot(move,strafe),speed=2.35/Math.max(1,mag);
 if(mag>.04){walkFacing=walkAngle+Math.atan2(strafe,move);walkSpeed=Math.min(1,mag);walkPhase+=dt*(5+walkSpeed*5)}else walkSpeed=0;
 state.d=clamp(state.d+(Math.cos(walkAngle)*move-Math.sin(walkAngle)*strafe)*dt*speed,0,meta.distance);
 state.lat=clamp(state.lat+(Math.sin(walkAngle)*move+Math.cos(walkAngle)*strafe)*dt*speed,-realWorld.halfWidth(state.d)-6,realWorld.halfWidth(state.d)+6);
}
function updateWalkHUD(){
 const nearest=CORRIDOR_STOPS.reduce((a,b)=>Math.abs(a.d-state.d)<=Math.abs(b.d-state.d)?a:b);
 $('walkPlace').textContent=stationLabel(nearest);$('walkDistance').textContent=Math.round(Math.abs(nearest.d-state.d))+' m · '+clockIST()+' IST';
 $('walkReturnDistance').textContent=walkWaypoint?tWorld('Waypoint','ലക്ഷ്യം')+' · '+placeLabel(walkWaypoint,getLanguage())+' · '+distanceLabel(walkWaypoint.d-state.d):state.walkOnly?tWorld('Roadside exploration','റോഡരികിലൂടെ നടത്തം'):tr('Parked vehicle')+' · '+Math.round(Math.hypot((parked?.d??state.d)-state.d,(parked?.lat??state.lat)-state.lat))+' m';
 }

const tWorld=(en,ml)=>getLanguage()==='ml'?ml:en;
const stopById=id=>CORRIDOR_STOPS.find(s=>s.id===id);
function modeDefaults(mode){return {walk:'places',drive:'challenge',transit:'free'}[mode]}
function setMode(mode,action=null){
 selection={mode,action:action||modeDefaults(mode)};
 if(!['walk','drive','transit'].includes(mode))selection={mode:'drive',action:'challenge'};
 if(selection.action==='map')selection.action=modeDefaults(mode);
 syncModeUI();
}
function fillStops(id,def){const select=$(id),value=select.value||def;
 select.replaceChildren(...CORRIDOR_STOPS.map(s=>{let opt=document.createElement('option');opt.value=s.id;opt.textContent=stationLabel(s);return opt}));select.value=stopById(value)?value:def;
}
function refreshCustom(){
 const a=stopById($('customFrom').value),b=stopById($('customTo').value);customScenario=customRoute(a,b,getLanguage());
 $('customInfo').textContent=customScenario?((customScenario.end-customScenario.start)/1000).toFixed(1)+' km · '+customScenario.route:tWorld('Choose different stops.','വ്യത്യസ്ത സ്റ്റോപ്പുകൾ തിരഞ്ഞെടുക്കുക.');
 if(selection.mode==='drive'&&selection.action==='custom')$('start').disabled=!customScenario;
}
function syncModeUI(){
 const {mode,action}=selection;document.body.dataset.worldMode=mode;
 document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.mode===mode);b.setAttribute('aria-pressed',String(b.dataset.mode===mode))});
 document.querySelectorAll('[data-action]').forEach(b=>b.classList.toggle('active',b.dataset.action===action));
 $('modeTitle').textContent=mode==='walk'?tWorld('Explore on foot','നടന്നറിയാം അട്ടപ്പാടി'):mode==='transit'?tWorld('Take the bus','ബസിൽ യാത്ര ചെയ്യാം'):tWorld('Drive Attappadi','അട്ടപ്പാടിയിലൂടെ ഡ്രൈവ്');
 $('modeDescription').textContent=mode==='walk'?tWorld('Find nearby mapped places, shops and roadside stops.','കടകളും സ്ഥലങ്ങളും ബസ് സ്റ്റോപ്പുകളും നടന്നുകാണാം.'):mode==='transit'?tWorld('Choose your stops, wait and board a scheduled bus.','സ്റ്റോപ്പുകൾ തിരഞ്ഞെടുത്ത് ബസ് കാത്ത് കയറാം.'):tWorld('Choose a vehicle, challenge or your own journey.','വാഹനവും യാത്രയും തിരഞ്ഞെടുക്കുക.');
 $('actionFree').textContent=mode==='walk'?tWorld('Just walk','നടക്കാം'):mode==='drive'?tWorld('Free drive','ഫ്രീ ഡ്രൈവ്'):tWorld('Walk and wait','നടന്ന് കാത്തിരിക്കാം');
 show('actionPlaces',mode==='walk');show('actionFree',mode!=='transit');show('actionChallenge',mode==='drive');show('actionCustom',mode==='drive');
 show('walkChooser',mode==='walk');show('transitChooser',mode==='transit');show('customChooser',mode==='drive'&&(action==='custom'||action==='free'));
 show('routeHeading',mode==='drive'&&action==='challenge');show('routeOptions',mode==='drive'&&action==='challenge');show('start',mode==='drive');
 $('start').textContent=action==='custom'?tWorld('Start custom trip ▶','യാത്ര തുടങ്ങാം ▶'):action==='free'?tWorld('Start free drive ▶','ഫ്രീ ഡ്രൈവ് തുടങ്ങാം ▶'):tWorld('Start challenge ▶','ചലഞ്ച് തുടങ്ങാം ▶');
 $('start').disabled=false;if(mode==='drive'&&action!=='challenge')refreshCustom();
 if(mode==='walk')renderNearbyMenu();if(mode==='transit')renderTransitPreview();
}
function placeRow(p,d,onclick){const cat=category(p.type,getLanguage()),b=document.createElement('button');b.type='button';b.className='place-row';let i=document.createElement('i');i.textContent=cat.icon;let div=document.createElement('div'),name=document.createElement('b'),sub=document.createElement('small'),dist=document.createElement('em');name.textContent=placeLabel(p,getLanguage());sub.textContent=cat.name;dist.textContent=distanceLabel(placeDistance(p,d));div.append(name,sub);b.append(i,div,dist);b.onclick=onclick;return b}
function renderNearbyMenu(){
 const station=stopById($('walkStation').value)||CORRIDOR_STOPS[0],box=$('nearbyMenu');box.replaceChildren();
 if(selection.action==='free'){show('nearbyMenu',false);return}show('nearbyMenu',true);
 const list=nearby(allPlaces,station.d,3500);if(!list.length){box.textContent=tWorld('No named places mapped nearby.','അടുത്തുള്ള സ്ഥലങ്ങൾ മാപ്പിൽ ലഭ്യമല്ല.');return}
 for(let p of list)box.append(placeRow(p,station.d,()=>startPlaceWalk(p)));
}
function startPlaceWalk(p){
 const st={name:p.name,ml:p.ml,d:clamp(p.d,0,meta.distance),id:p.id};
 startStationWalk(st);walkWaypoint=p;notify(tWorld('Nearby roadside point: ','റോഡരികിലെ സ്ഥലം: ')+placeLabel(p,getLanguage()),2.2);
}
function openHudInfo(){
 hudInfoReturn=state.mode;if(state.mode==='play'){state.mode='paused';clearControls();simAccumulator=0}
 $('hudInfoRoute').textContent=$('scenarioRoute').textContent;
 const list=$('hudInfoRows');list.replaceChildren();
 const entries=[[tWorld('Distance','ദൂരം'),$('tripProgress').textContent],[tWorld('Journey time','യാത്രാസമയം'),$('tripClock').textContent],[tWorld('Condition','വാഹനത്തിന്റെ നില'),$('condition').textContent],[tWorld('Comfort','കംഫർട്ട്'),$('comfort').textContent],[tWorld('Rough-road bumps','റോഡിലെ കുഴികൾ'),$('bumps').textContent],[tWorld('Score','സ്കോർ'),$('score').textContent],[tWorld('Passengers','യാത്രക്കാർ'),$('pax').textContent],[tWorld('Game fare','കളിയിലെ വരുമാനം'),$('fare').textContent],[tWorld('Nearby bus services','സമീപമുള്ള ബസുകൾ'),$('scheduledNearby').textContent||'—']];
 for(const [key,value] of entries){const a=document.createElement('div'),b=document.createElement('span'),c=document.createElement('b');b.textContent=key;c.textContent=value;a.append(b,c);list.append(a)}
 show('hudInfo',true);
}
function closeHudInfo(){show('hudInfo',false);if(hudInfoReturn==='play'){state.mode='play';simAccumulator=0}}
function openExploreMap(full=false){
 mapReturn=state.mode;if(state.mode==='play'){state.mode='paused';clearControls();simAccumulator=0}
 mapFull=full;mapZoomed=false;mapSelected=walkWaypoint;show('exploreMap',true);renderExploreMap();
}
function closeExploreMap(){show('exploreMap',false);if(mapReturn==='play'){state.mode='play';simAccumulator=0}}
function renderExploreMap(){
 let station=mapReturn==='menu'?(selection.mode==='walk'?stopById($('walkStation').value):selection.mode==='transit'?stopById($('transitFrom').value):stopById($('customFrom').value)):null;
 const d=station?.d??state.d,lat=mapReturn==='menu'?0:state.lat*(state.walking?1:(state.dir||1)),extent=mapFull?meta.distance:mapZoomed?950:3500;
 $('mapLocal').classList.toggle('active',!mapFull);$('mapFull').classList.toggle('active',mapFull);$('mapZoom').classList.toggle('active',mapZoomed&&!mapFull);$('mapZoom').textContent=mapZoomed?tWorld('Zoom out','സൂം ഔട്ട്'):tWorld('Zoom in','സൂം ഇൻ');
 drawExploreMap($('placesMap'),{sample,places:allPlaces,d,lat,extent,total:meta.distance,full:mapFull,lang:getLanguage(),selected:mapSelected?.id,onSelect:p=>{mapSelected=p;renderExploreMap()}});
 const l=$('placesList');l.replaceChildren();
 const list=mapFull?allPlaces.filter(p=>p.station):nearby(allPlaces,d,extent);
 for(let p of list)l.append(placeRow(p,d,()=>{mapSelected=p;renderExploreMap()}));
 const selectedBox=$('mapSelected');selectedBox.replaceChildren();show('mapSelected',!!mapSelected);
 if(mapSelected){const p=mapSelected,desc=document.createElement('span'),action=document.createElement('button');desc.textContent=placeLabel(p,getLanguage())+' · '+distanceLabel(placeDistance(p,d));action.className='secondary';action.textContent=mapReturn==='menu'?tWorld('Explore here','ഇവിടെ നടക്കാം'):tWorld('Set waypoint','ലക്ഷ്യം തിരഞ്ഞെടുക്കുക');action.onclick=()=>{closeExploreMap();if(mapReturn==='menu'){setMode('walk','places');startPlaceWalk(p)}else{walkWaypoint=p;notify(tWorld('Waypoint: ','ലക്ഷ്യം: ')+placeLabel(p,getLanguage()),2)}};selectedBox.append(desc,action)}
}
function renderTransitPreview(){
 if(!$('transitFrom').value||!$('transitTo').value)return;
 const a=$('transitFrom').value,b=$('transitTo').value,box=$('transitPreview');box.replaceChildren();$('transitStart').disabled=true;
 if(a===b){box.textContent=tWorld('Choose a different destination.','മറ്റൊരു ലക്ഷ്യസ്ഥാനം തിരഞ്ഞെടുക്കുക.');return}
 if(!timetableDb){box.textContent=timetableError?tWorld('Timetable unavailable.','ടൈംടേബിൾ ലഭ്യമല്ല.'):tWorld('Loading real timetable…','ടൈംടേബിൾ ലോഡ് ചെയ്യുന്നു…');return}
 const trips=nextJourneys(timetableDb,a,b,minutesIST());
 if(!trips.length){box.textContent=tWorld('No direct mapped scheduled service between these stops.','ഈ സ്റ്റോപ്പുകൾക്കിടയിൽ നേരിട്ടുള്ള സർവീസ് ലഭ്യമല്ല.');return}
 const next=trips[0],head=document.createElement('b');head.textContent=tWorld('Next scheduled service','അടുത്ത ബസ്')+' · '+fmt(Math.floor(next.departure%1440/60))+':'+fmt(next.departure%60)+' IST';let sub=document.createElement('div');sub.textContent=next.name+' · '+next.type+' · '+Math.ceil(next.wait)+' '+tWorld('min','മിനിറ്റ്');box.append(head,sub);$('transitStart').disabled=false;
}
function startPassenger(){
 const from=stopById($('transitFrom').value),to=stopById($('transitTo').value);if(!from||!to||!nextJourneys(timetableDb,from.id,to.id,minutesIST()).length)return;
 selected='full';startScenario();startWalk(from);state.passenger=true;$('scenarioName').textContent=tWorld('PUBLIC TRANSPORT','പൊതുഗതാഗതം');$('scenarioRoute').textContent=stationLabel(from)+' → '+stationLabel(to);state.challenge=false;state.passengerRiding=false;document.body.classList.add('transit-active');document.body.classList.remove('transit-riding');show('transitHUD',true);
 // Start just off the boarding marker, so approaching the physical stop is meaningful.
 state.d=clamp(from.d-42,0,meta.distance);state.lat=realWorld.halfWidth(state.d)+1.3;walkAngle=0;parked={d:state.d,lat:state.lat,dir:1};
 refreshRoad(state.d,true);refreshLand(sample(state.d),true);walkPose(sample(state.d),true);
 $('autoBoardGame').checked=$('autoBoardMenu').checked;lastTransitEvent='';passengerState=passengerController.choose(timetableDb,from.id,to.id);updatePassenger(true);
}
function transitMessage(phase){return ({walking:tWorld('Walk to the bus stop','ബസ് സ്റ്റോപ്പിലേക്ക് നടക്കുക'),waiting:tWorld('Waiting at the boarding area','ബസ് സ്റ്റോപ്പിൽ കാത്തിരിക്കുന്നു'),approaching:tWorld('Your bus is approaching','നിങ്ങളുടെ ബസ് എത്തുന്നു'),boarding:tWorld('Bus is at the stop · board now','ബസ് എത്തി · ഇപ്പോൾ കയറാം'),riding:tWorld('Travelling on the scheduled bus','ബസിൽ യാത്ര ചെയ്യുന്നു'),arrived:tWorld('Destination reached · alight here','ലക്ഷ്യത്തിലെത്തി · ഇറങ്ങാം'),completed:tWorld('You have alighted. Explore on foot.','ബസിൽ നിന്ന് ഇറങ്ങി. നടന്നുകാണാം.'),unavailable:tWorld('Service is unavailable','സർവീസ് ലഭ്യമല്ല')})[phase]||''}
function transitCountdown(seconds){
 seconds=Math.max(0,Math.ceil(seconds||0));const mins=Math.floor(seconds/60),ss=seconds%60;
 return seconds<120?mins+':'+String(ss).padStart(2,'0')+' '+tWorld('left','ബാക്കി'):Math.ceil(seconds/60)+' '+tWorld('min','മിനിറ്റ്');
}
function updatePassenger(force=false,allowAuto=true){
 if(!state.passenger)return;
 const current=passengerController.getState(),origin=stopById(current.from),dest=stopById(current.to),nowIST=minutesIST();
 const pos={d:state.d,stationDistanceM:origin?Math.hypot(state.d-origin.d,state.lat-6.1):Infinity};
 const positions=positionsAt(timetableDb,nowIST);
 passengerState=passengerController.update({db:timetableDb,now:nowIST,position:pos,positions});
 const p=passengerState,changed=current.phase!==p.phase;state.passengerRiding=['riding','arrived'].includes(p.phase);document.body.classList.toggle('transit-riding',state.passengerRiding);
 if(state.passengerRiding&&p.pose){state.d=p.pose.d;state.dir=1;state.lat=p.pose.direction*lerp(laneCenterAt(state.d),realWorld.halfWidth(state.d)-.8,p.pose.pull||0);state.v=0;passengerService=p.journey?.id||null}
 const j=p.boardingJourney||p.approach?.journey||p.next;
 if((p.phase==='boarding'||p.phase==='approaching')&&j){
   const event=p.phase+':'+j.id+':'+j.departure;
   if(lastTransitEvent!==event){lastTransitEvent=event;notify((p.phase==='boarding'?tWorld('BUS ARRIVED · BOARD NOW','ബസ് എത്തി · ഇപ്പോൾ കയറാം'):tWorld('Your bus is approaching','നിങ്ങളുടെ ബസ് എത്തുന്നു'))+' · '+j.name,4);playBeep(p.phase==='boarding'?510:390,.18)}
 }else if(changed&&p.phase==='arrived'){notify(tWorld('Destination reached · Alight','ലക്ഷ്യത്തിലെത്തി · ഇറങ്ങാം'),4);playBeep(510,.15)}
 if(allowAuto&&p.phase==='boarding'&&$('autoBoardGame').checked&&state.mode==='play'){enterPassengerRide();return}
 if(!force&&!changed&&performance.now()-lastPassengerUI<250)return;
 lastPassengerUI=performance.now();$('transitPhase').textContent=transitMessage(p.phase);
 $('transitRoute').textContent=(origin?stationLabel(origin):'')+' → '+(dest?stationLabel(dest):'');
 $('transitMessage').textContent=p.phase==='walking'&&origin?tWorld('Move closer to the stop · ','സ്റ്റോപ്പിലേക്ക് കുറച്ചുകൂടി നടക്കുക · ')+distanceLabel(Math.max(0,pos.stationDistanceM-p.zoneRadius)):p.phase==='riding'&&dest?distanceLabel(dest.d-state.d)+' '+tWorld('to destination','ലക്ഷ്യത്തിലേക്ക്'):p.phase==='waiting'?tWorld('You are inside the boarding area.','നിങ്ങൾ ബസ് കയറാനുള്ള സ്ഥലത്താണ്.'):p.phase==='approaching'?tWorld('Stay near the stop for boarding.','സ്റ്റോപ്പിന് സമീപം കാത്തിരിക്കൂ.'):p.phase==='boarding'?tWorld('Tap BOARD BUS before departure.','പുറപ്പെടുന്നതിന് മുമ്പ് ബസിൽ കയറൂ.'): '';
 let n=p.journey||p.boardingJourney||p.next,tm=p.journey?n?.arrival:n?.departure;
 $('transitNext').textContent=n?n.name+' · '+(n.type||'')+' · '+(p.journey?tWorld('ETA ','എത്തുന്ന സമയം '):'')+fmt(Math.floor(tm%1440/60))+':'+fmt(tm%60)+' IST'+(!p.journey?' · '+transitCountdown(p.secondsToDeparture):''):'';
 let alert='',level='';if(p.phase==='boarding'){alert=tWorld('YOUR BUS IS HERE','നിങ്ങളുടെ ബസ് എത്തി')+' · '+(p.boardingJourney?.name||'');level='board'}else if(p.phase==='approaching'){alert=tWorld('BUS APPROACHING','ബസ് എത്തുന്നു')+' · '+transitCountdown(p.approach?.seconds);level='near'}else if(p.missed&&p.phase==='waiting'){alert=tWorld('Previous bus departed. Waiting for the next service.','കഴിഞ്ഞ ബസ് പുറപ്പെട്ടു. അടുത്ത ബസിനായി കാത്തിരിക്കൂ.');level='missed'}else if(p.passingBus&&['walking','waiting'].includes(p.phase)){alert=tWorld('Another bus nearby (not ready for your selected trip): ','സമീപത്ത് മറ്റൊരു ബസ്: ')+p.passingBus.name;level='passing'}
 $('transitAlert').textContent=alert;$('transitAlert').dataset.level=level;show('transitAlert',!!alert);
 show('transitBoard',p.phase==='boarding');show('transitAlight',p.phase==='arrived');show('transitBell',p.phase==='riding');show('bellStatus',p.phase==='riding'&&bellRequested);show('autoBoardRow',['walking','waiting','approaching','boarding'].includes(p.phase));
 $('transitHUD').classList.toggle('boarding-ready',p.phase==='boarding');$('transitBoard').textContent=tWorld('BOARD BUS NOW','ഇപ്പോൾ ബസിൽ കയറൂ');
 $('transitCancel').textContent=p.phase==='completed'?tWorld('Change trip','യാത്ര മാറ്റുക'):tWorld('Leave trip','യാത്ര ഒഴിവാക്കുക');
}
function enterPassengerRide(){
 const p=passengerController.board();if(p.phase!=='riding')return false;
 resetBell();state.passengerRiding=true;audioInit().catch(()=>{});walkAngle=p.pose?.direction<0?PI:0;ptz?.reset();clearControls();updatePassenger(true,false);walkPose(sample(state.d),true);notify(tWorld('Boarded · enjoy the journey','ബസിൽ കയറി · യാത്ര ആസ്വദിക്കൂ'),2);return true;
}
function boardPassenger(){updatePassenger(true,false);enterPassengerRide()}
function alightPassenger(){const p=passengerController.alight();if(p.phase!=='completed')return;state.passengerRiding=false;passengerService=null;state.lat=realWorld.halfWidth(state.d)+1.3;walkAngle=0;ptz?.reset();updatePassenger(true);walkPose(sample(state.d),true)}
function resetPassenger(){resetBell();lastTransitEvent='';passengerController.reset();passengerState=null;passengerService=null;state.passenger=false;state.passengerRiding=false;document.body.classList.remove('transit-active','transit-riding');show('transitHUD',false)}
function openTimetable(station){
 timetableReturn=state.mode;if(state.mode==='play'){state.mode='paused';clearControls();simAccumulator=0}
 const select=$('stationSelect'),prior=station||select.value||CORRIDOR_STOPS[0].id;
 select.replaceChildren(...CORRIDOR_STOPS.map(s=>{let o=document.createElement('option');o.value=s.id;o.textContent=stationLabel(s);return o}));select.value=CORRIDOR_STOPS.some(s=>s.id===prior)?prior:CORRIDOR_STOPS[0].id;
 $('scheduleHeading').textContent=scheduleText('Bus Timings','ബസ് ടൈമിംഗ്‌സ്');$('stationLabel').textContent=scheduleText('Select station','സ്റ്റേഷൻ തിരഞ്ഞെടുക്കുക');$('closeTimetable').textContent=scheduleText('Close','അടയ്ക്കുക');
 $('scheduleNote').textContent=scheduleText('Published schedule · ≈ estimated time · bus positions are simulated, not GPS.','പ്രസിദ്ധീകരിച്ച ടൈംടേബിൾ · ≈ ഏകദേശ സമയം · ബസിന്റെ സ്ഥാനം സിമുലേഷൻ ആണ്, GPS അല്ല.');
 show('timetable',true);renderTimetable();
}
function closeTimetable(){show('timetable',false);if(timetableReturn==='play'){state.mode='play';simAccumulator=0}else if(timetableReturn==='menu')state.mode='menu'}
function renderTimetable(){
 $('scheduleClock').textContent=clockIST()+' IST'+(timetableError?' · '+scheduleText('last available','അവസാനം ലഭിച്ചത്'):'');
 const rows=$('timetableRows');rows.replaceChildren();
 if(!timetableDb){rows.textContent=timetableError?scheduleText('Timetable feed is not available right now.','ടൈംടേബിൾ ഇപ്പോൾ ലഭ്യമല്ല.'):scheduleText('Loading station departures…','സർവീസ് സമയം ലോഡ് ചെയ്യുന്നു…');return}
 const data=departuresAt(timetableDb,$('stationSelect').value,minutesIST(),12);
 if(!data.length){rows.textContent=scheduleText('No listed departures','ലിസ്റ്റ് ചെയ്ത സർവീസുകൾ ഇല്ല');return}
 for(let bus of data){
  const row=document.createElement('div');row.className='timetable-row';let time=document.createElement('time');time.textContent=bus.time;let until=document.createElement('small');until.textContent=bus.wait<60?Math.ceil(bus.wait)+' '+scheduleText('min','മിനിറ്റ്'):Math.floor(bus.wait/60)+'h '+Math.floor(bus.wait%60)+'m';time.append(until);
  let desc=document.createElement('div'),b=document.createElement('b');b.textContent=bus.name+' · '+msName(bus.type,bus.typeMl);let dest=document.createElement('span');dest.textContent=msName(bus.dest,bus.destMl);desc.append(b,dest);
  let flag=document.createElement('em');flag.textContent=bus.status==='active'?scheduleText('Listed','ലിസ്റ്റഡ്'):scheduleText('Confirm','സ്ഥിരീകരിക്കുക');row.append(time,desc,flag);rows.append(row)
 }
}
function scheduleModel(operator){
 if(operatorModels.has(operator))return operatorModels.get(operator);
 const g=batchStaticModel(makeBus({operator})),colors=operator==='TNSTC'?['#286c45','#dedfbb']:operator==='PRIVATE'?['#266477','#e2dcc8']:['#a72e24','#eae0bf'];
 const a=mats.paint.clone(),b=mats.cream.clone();a.color.set(colors[0]);b.color.set(colors[1]);
 g.traverse(x=>{if(x.material===mats.paint)x.material=a;if(x.material===mats.cream)x.material=b});
 operatorModels.set(operator,g);return g;
}
function scheduleLabel(bus){const seg=bus.segs?.find(s=>s.from===bus.from&&s.to===bus.to);let mm=seg?Math.floor(seg.m1%1440):null;return cleanScheduleLabel(bus.name+' · '+bus.type+(mm===null?'':' · '+fmt(Math.floor(mm/60))+':'+fmt(mm%60)))}
function cleanScheduleLabel(x){return String(x).slice(0,54)}
function updateScheduled(now){
 if(!timetableDb||state.mode!=='play')return;
 // Use actual IST with sub-minute interpolation, and render only nearby mapped services.
 scheduledPositions=positionsAt(timetableDb,minutesIST()).sort((a,b)=>Math.abs(a.d-state.d)-Math.abs(b.d-state.d));
 let near=scheduledPositions.filter(x=>Math.abs(x.d-state.d)<800).slice(0,8);
 if(now-lastScheduleUI>1500){$('scheduledNearby').textContent=scheduleText(near.length+' nearby bus'+(near.length===1?'':'es'),near.length+' ബസ് സമീപം');lastScheduleUI=now}
 if(fallback)return;
 let wanted=new Set();for(let s of near){
  wanted.add(s.id);let o=scheduledMeshes.get(s.id);
  if(!o){let mesh=scheduleModel(s.operator).clone(),tex=textureText(scheduleLabel(s),'', '#1d362a','#fff4cf'),label=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthWrite:false}));label.position.set(0,5,0);label.scale.set(5.3,1.3,1);mesh.add(label);scene.add(mesh);o={mesh,label,tex,labelText:scheduleLabel(s)};scheduledMeshes.set(s.id,o)}
  if(o.labelText!==scheduleLabel(s)){o.tex.dispose();o.tex=textureText(scheduleLabel(s),'','#1d362a','#fff4cf');o.label.material.map=o.tex;o.label.material.needsUpdate=true;o.labelText=scheduleLabel(s)}
  let p=sample(s.d),lane=s.direction*lerp(laneCenterAt(s.d),realWorld.halfWidth(s.d)-.8,s.pull||0);o.mesh.position.set(p.x+p.nx*lane,p.y+.1,p.z+p.nz*lane);o.mesh.rotation.set(-Math.atan(p.slope)*.6,p.yaw+(s.direction<0?PI:0),0);o.mesh.visible=!(state.passengerRiding&&s.id===passengerService);
 }
 for(let [id,o] of scheduledMeshes)if(!wanted.has(id)){scene.remove(o.mesh);o.label.material.dispose();o.tex.dispose();scheduledMeshes.delete(id)}
}
function clearScheduled(){for(let o of scheduledMeshes.values()){scene.remove(o.mesh);o.label.material.dispose();o.tex.dispose()}scheduledMeshes.clear();scheduledPositions=[]}
function roadLimit(d){const k=Math.max(Math.abs(curvature(d)),Math.abs(curvature(d+22)));return k>.025?20:k>.014?30:k>.006?40:55;}
let camPosition=new V(),camTarget=new V(),frameDelta=1/60,fallbackYaw=null;
function setBusPose(q,instant=false){
 if(state.walking){walkPose(q,instant);return}if(walker)walker.group.visible=false;
 if(fallback){show('cockpit',state.camera===1&&Math.abs(ptzValues().pan)<.9&&Math.abs(ptzValues().tilt)<.42);if(instant)fallbackYaw=q.yaw+ptzValues().pan;return}
 const vehicle=VEHICLES[state.vehicle],vc=vehicleCamera(state.vehicle),bounce=Math.sin(state.elapsed*18)*state.bump*.11;const pos=new V(q.x+q.nx*state.lat,q.y+.11+bounce,q.z+q.nz*state.lat);bus.position.copy(pos);busModel.visible=state.vehicle==='bus';autoModel.visible=state.vehicle==='auto';carModel.visible=state.vehicle==='car';truckModel.visible=state.vehicle==='truck';
 bus.rotation.set(0,q.yaw+clamp(state.latV*.05,-.19,.19),0);bus.rotation.x=-Math.atan(q.slope)*.6;bus.rotation.z=-clamp(state.steer*.04,-.04,.04);
 busShadow.visible=true;busShadow.position.set(pos.x,q.y+.145,pos.z);busShadow.rotation.y=q.yaw;busShadow.scale.set(VEHICLES[state.vehicle].width/2.6,VEHICLES[state.vehicle].length/10.5,1);
 const front=new V(q.tx,0,q.tz),side=new V(q.nx,0,q.nz);
 let desired,target;
 if(state.camera===3){desired=pos.clone().addScaledVector(front,-vc.overBack).add(new V(0,vc.overUp,0));target=pos.clone().addScaledVector(front,4);bus.visible=true;show('cockpit',false)}
 else if(state.camera===1){desired=pos.clone().addScaledVector(front,vc.driverZ).add(new V(0,vc.driverY,0));target=desired.clone().addScaledVector(front,110).add(new V(0,q.slope*20,0));bus.visible=false;show('cockpit',true)}
 else if(state.camera===2){desired=pos.clone().addScaledVector(front,-vc.scenicBack).addScaledVector(side,-vc.scenicSide).add(new V(0,vc.scenicUp,0));target=pos.clone().addScaledVector(front,vc.scenicLook).add(new V(0,2,0));bus.visible=true;show('cockpit',false)}
 else{
  // Portrait screens need extra room behind the bus: keep the rear wheels and roof in frame.
  const portrait=(canvas.clientWidth||innerWidth)<(canvas.clientHeight||innerHeight);
  const back=portrait?vc.portraitBack:vc.back,up=portrait?vc.portraitUp:vc.up,look=portrait?5:8;
  desired=pos.clone().addScaledVector(front,-back).addScaledVector(side,portrait?-.6:-1.2).add(new V(0,up,0));
  target=pos.clone().addScaledVector(front,look).add(new V(0,1.4,0));bus.visible=true;show('cockpit',false)
 }
 const pv=ptzValues();
 if(state.camera===1){const direction=target.clone().sub(desired);direction.applyAxisAngle(new V(0,1,0),pv.pan);target.copy(desired).add(direction);show('cockpit',Math.abs(pv.pan)<.9&&Math.abs(pv.tilt)<.42)}
 else orbitCamera(desired,target,pos,pv.pan);
 tiltTarget(desired,target,pv.tilt);
 if(instant||!camPosition.length()){camPosition.copy(desired);camTarget.copy(target)}
 else{camPosition.lerp(desired,1-Math.exp(-frameDelta*5.5));camTarget.lerp(target,1-Math.exp(-frameDelta*6.5))}
 camera.position.copy(camPosition);camera.lookAt(camTarget);applyZoom();
 sky.position.copy(camera.position);sun.position.set(pos.x-100,pos.y+(state.weather==='dawn'?42:140),pos.z-60);for(let i=0;i<headlights.length;i++){let l=headlights[i],offset=(i===0?-1:1)*(vehicle.width*.34);l.position.copy(pos).addScaledVector(front,vehicle.length*.49).addScaledVector(side,offset);l.position.y+=state.vehicle==='car'?.82:state.vehicle==='truck'?1.43:1.2;l.target.position.copy(l.position).addScaledVector(front,31);l.target.position.y-=1.05;}sun.target.position.copy(pos);
}
function boardable(){
 const s=state.stops[state.next];return state.challenge&&['bus','auto'].includes(state.vehicle)&&!!s && Math.abs(s.d-state.d)<30 && Math.abs(state.v)<.8 && state.lat>-.1 && state.boarding===0;
}
function startBoard(){
 if(state.mode!=='play'||!boardable())return;
 state.boarding=2.7;state.v=0;state.cruise=false;$('cruise').textContent=tr('CRUISE OFF');$('cruise').classList.remove('active');$('board').disabled=true;notify('Doors open · boarding passengers',2.6);playBeep(380)
}
function finishBoard(){
 const s=state.stops[state.next];if(!s)return;
 const final=state.next===state.stops.length-1,max=VEHICLES[state.vehicle].capacity;let off=final?state.pax:Math.min(state.pax,1+(state.next%3)),on=final?0:Math.min(max-state.pax+off,3+(state.next*2)%8);
 state.pax=clamp(state.pax+on-off,0,max);state.score+=100+on*4;state.fare+=gameFare(state.vehicle,on);state.comfort=Math.min(100,state.comfort+3);state.served++;state.next++;$('board').disabled=false;show('stopPrompt',false);notify(final?'Destination reached!':on+' boarded · ₹'+gameFare(state.vehicle,on)+' game fare',2.5);playBeep(520);
 if(final&&state.d>=state.scenario.end-35)finish();
}
function physics(dt){
 if(state.mode!=='play')return;
 if(state.walking){walkStep(dt);return}
 state.elapsed+=dt;state.bump=Math.max(0,state.bump-dt*2.2);state.collision=Math.max(0,state.collision-dt);
 if(state.boarding>0){state.boarding-=dt;state.v=0;if(state.boarding<=0){state.boarding=0;finishBoard()}return}
 const q=playerSample(state.d),limit=roadLimit(state.d),speed=Math.abs(state.v)*3.6;
 const throttle=(controls.accel||state.cruise)?1:0,braking=controls.brake?1:0;const clutch=state.manual&&controls.clutch;
 const vehicle=VEHICLES[state.vehicle],gear=state.gear,friction=state.weather==='rain'?.72:1,maxSpeed=gear===-1?5:vehicle.max;
 let accel=(state.manual?driveForce(state.vehicle,state.stage,speed,throttle,clutch):gear*throttle*(vehicle.accel*Math.max(.18,1-Math.abs(state.v)/maxSpeed)))-q.slope*4.1;
 if(gear===0||clutch)accel=-q.slope*3.0;
 if(state.cruise&&speed>limit-4)accel-=1.2;
 if(braking){accel-=Math.sign(state.v||gear||1)*vehicle.brake*friction;if(state.cruise){state.cruise=false;$('cruise').classList.remove('active');$('cruise').textContent=tr('CRUISE OFF')}}
 state.comfort=jerkComfort(state.comfort,accel,state.steer,speed,dt);const prev=state.v;let drag=(.12+.016*Math.abs(state.v))*Math.sign(state.v);
 state.v=clamp(state.v+(accel-drag)*dt,-5,vehicle.max);
 if((!throttle||braking)&&prev*state.v<0)state.v=0;
 if(gear>0&&state.v<-.3)state.v=-.3;if(gear<0&&state.v>.3)state.v=.3;
 if(Math.abs(state.v)<.055&&!throttle)state.v=0;if(state.manual&&state.stage===0&&Math.abs(prev)<.08&&!throttle)state.v=0;if(gear===1&&!throttle&&Math.abs(prev)<.02&&!clutch)state.v=0;
 let digital=(controls.left?1:0)-(controls.right?1:0);
 let input=wheelPointer!==null?wheelTarget:digital;
 state.steer=ease(state.steer,input,dt,wheelPointer!==null?15:7.5);
 let k=curvature(state.d)*(state.dir||1);
 // Assisted or manual lateral lane dynamics, based on curve and speed; steering remains under player control.
 const targetSteer=state.steer*Math.abs(state.v)*vehicle.steer*(state.gear===-1?-1:1);
 let curveDrift=clamp(k*state.v*state.v*.032,-1.5,1.5);
 const laneCenter=laneCenterAt(state.d);const center=state.assist&&Math.abs(input)<.018?(laneCenter-state.lat)*.70:0;
 state.latV=ease(state.latV,targetSteer - curveDrift*(state.assist?.38:1)+center,dt,4.8);
 if(Math.abs(state.v)>.3)state.lat+=state.latV*dt;
 // soft guardrail / shoulder contact, no teleporting across the route
 if(Math.abs(state.lat)>realWorld.halfWidth(state.d)-.35){state.v*=Math.pow(.82,dt*6);if(state.collision<=0&&Math.abs(state.v)>2){state.condition=Math.max(10,state.condition-4);state.comfort=Math.max(0,state.comfort-5);state.score=Math.max(0,state.score-8);state.collision=1.6;notify('Road edge · slow and steer back')}}
 state.lat=clamp(state.lat,-realWorld.halfWidth(state.d)-.55,realWorld.halfWidth(state.d)+.55);
 const before=state.d;state.d=clamp(state.d+state.v*(state.dir||1)*dt,Math.max(0,state.scenario.start-40),Math.min(meta.distance,state.scenario.end+38));
 if(Math.abs(state.v)>1.5){const hit=hitDefect(before,state.d,state.lat*(state.dir||1),state.vehicle,realWorld.isGhat,state.lastDefect);if(hit){state.lastDefect=hit.id;state.bumps++;state.comfort=Math.max(0,state.comfort-(speed>22?4:1));state.bump=clamp(speed/25,.25,1);if(speed>22){state.v*=.88;state.condition=Math.max(10,state.condition-1);state.score=Math.max(0,state.score-3);notify('Rough road · ease off the accelerator',1.35);playBeep(110,.10)}}}
 if(speed>limit+6){state.overspeed+=dt;if(state.overspeed>=1.9){state.score=Math.max(0,state.score-2);state.overspeed=0;notify('Slow down · '+limit+' km/h limit',1.0)}}else{state.overspeed=Math.max(0,state.overspeed-dt)}
 let s=state.stops[state.next];if(s&&(state.d-s.d)*(state.dir||1)>36){
  // Once a stop is overshot, count the miss and continue.
  state.missed++;state.comfort=Math.max(0,state.comfort-5);state.score=Math.max(0,state.score-45);state.next++;notify('Missed stop: '+s.name+' · −45');
 }
 if(!state.free&&((state.d-(state.scenario.toD??state.scenario.end))*(state.dir||1)>=-2)){finish()}
}
function routeCanvas(canvas,full=false){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);c.fillStyle='#112e25';c.fillRect(0,0,w,h);
 // Frame route extent of current journey; show full corridor on menu.
 let start=full?0:state.scenario.start,end=full?meta.distance:state.scenario.end,pts=[];
 let n=full?350:160;for(let i=0;i<=n;i++)pts.push(sample(lerp(start,end,i/n)));
 let xmin=Math.min(...pts.map(p=>p.x)),xmax=Math.max(...pts.map(p=>p.x)),zmin=Math.min(...pts.map(p=>p.z)),zmax=Math.max(...pts.map(p=>p.z));
 const pad=full?30:20,scale=Math.min((w-2*pad)/Math.max(1,xmax-xmin),(h-2*pad)/Math.max(1,zmax-zmin));let ox=(w-(xmax-xmin)*scale)/2,oy=(h-(zmax-zmin)*scale)/2;
 const m=p=>[ox+(p.x-xmin)*scale,oy+(p.z-zmin)*scale];
 for(let i=0;i<w;i+=35){c.strokeStyle='#30514380';c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.stroke()}for(let i=0;i<h;i+=35){c.strokeStyle='#30514380';c.beginPath();c.moveTo(0,i);c.lineTo(w,i);c.stroke()}
 function line(arr,stroke,width){c.beginPath();arr.forEach((p,i)=>{const [x,y]=m(p);i?c.lineTo(x,y):c.moveTo(x,y)});c.strokeStyle=stroke;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke()}
 line(pts,'#4b6b54',full?5:4);
 if(full)line(pts,'#b8e969',3);else{let dd=clamp(state.d,start,end);let inpts=[];for(let i=0;i<=80;i++)inpts.push(sample(lerp(state.scenario.fromD??start,dd,i/80)));line(inpts,'#b9ea60',4)}
 const shown=meta.stops.filter(s=>s.d>=start-30&&s.d<=end+30);
 c.font=full?'bold 12px Anek':'bold 10px Anek';c.textBaseline='middle';
 for(let j=0;j<shown.length;j++){const s=shown[j],pt=m(sample(s.d));c.beginPath();c.arc(pt[0],pt[1],full?5:3.5,0,PI*2);c.fillStyle='#f4cd69';c.fill();
  const text=tr(s.name);const tw=c.measureText(text).width;const x=clamp(pt[0]+7,3,w-tw-3),y=clamp(pt[1]+(j%2===0?-11:11),8,h-8);c.lineWidth=3;c.strokeStyle='#112e25';c.strokeText(text,x,y);c.fillStyle='#e8efde';c.fillText(text,x,y)}
 if(!full){const q=m(sample(clamp(state.d,start,end)));c.beginPath();c.arc(q[0],q[1],6,0,PI*2);c.fillStyle='#fff';c.fill();c.beginPath();c.arc(q[0],q[1],3.5,0,PI*2);c.fillStyle='#6da748';c.fill()}
}
let lastMapTime=-1;
function updateHUD(){
 const kmh=Math.abs(state.v)*3.6,limit=roadLimit(state.d),q=playerSample(state.d);
 $('speed').textContent=Math.round(kmh);$('limit').textContent=limit;
 $('speedArc').style.strokeDashoffset=180*(1-clamp(kmh/85,0,1));$('speedArc').style.stroke=kmh>limit+5?'#f18c66':'#b9ea60';
 $('pax').textContent=state.pax+'/'+VEHICLES[state.vehicle].capacity;$('fare').textContent='₹'+state.fare;$('comfort').textContent=Math.round(state.comfort)+'%';$('bumps').textContent=state.bumps;$('comfort').style.color=state.comfort<65?'#ffb188':'#d8edaa';$('score').textContent=String(Math.floor(state.score)).padStart(3,'0');$('condition').textContent=Math.round(state.condition)+'%';
 $('condition').style.color=state.condition<60?'#ff9a82':'#fff';
 const gg=state.manual?(state.stage<0?'R':state.stage===0?'N':String(state.stage)):state.gear===1?'D'+Math.max(1,Math.min(gearLimits[state.vehicle].length-1,Math.floor(kmh/12)+1)):state.gear===0?'N':'R';$('gear').textContent=gg;$('manualGear').textContent=gg;$('grade').textContent=tr((q.slope>0?'+':'')+Math.round(q.slope*100)+'% grade');
 $('altitude').textContent=Math.round(q.y)+' m';$('locationName').textContent=tr(realWorld.descriptor(state.d));
 const origin=state.scenario.fromD??state.scenario.start,goal=state.scenario.toD??state.scenario.end,tot=Math.max(1,Math.abs(goal-origin)),dist=clamp((state.d-origin)*(state.dir||1),0,tot); $('progress').style.width=(dist/tot*100)+'%';
 $('tripProgress').textContent=(dist/1000).toFixed(2)+' / '+(tot/1000).toFixed(2)+' km';$('tripClock').textContent=fmt(Math.floor(state.elapsed/60))+':'+fmt(Math.floor(state.elapsed%60));$('compactJourney').textContent=(dist/1000).toFixed(1)+' / '+(tot/1000).toFixed(1)+' km · '+$('tripClock').textContent;
 const s=state.stops[state.next];$('nextStop').textContent=tr(s?s.name:(state.scenario.destination||'Destination'));let rem=((s?s.d:(state.scenario.toD??state.scenario.end))-state.d)*(state.dir||1);$('nextDistance').textContent=tr(rem>1000?(rem/1000).toFixed(1)+' km ahead':Math.abs(Math.round(rem))+' m '+(rem<0?'behind':'ahead'));
 const target=targetSeconds(state.scenario.start,state.scenario.start+Math.abs((s?s.d:(state.scenario.toD??state.scenario.end))-(state.scenario.fromD??state.scenario.start)),state.next),remaining=target-state.elapsed;
 $('stopTarget').textContent=tr(remaining>=0?'Target in '+formatClock(remaining):'Late by '+formatClock(-remaining));
 $('stopTarget').classList.toggle('late',remaining<0);
 $('missionHint').textContent=tr(state.boarding>0?'Passengers boarding…':kmh>limit+5?'Speed limit '+limit+' km/h':rem<140&&rem>=-30?'Prepare to stop':'Keep left · slow for bends');
 if(state.challenge&&state.boarding>0){show('stopPrompt',true);$('boardTimer').textContent=tr('Boarding… '+Math.ceil(state.boarding)+'s')}
 else if(boardable()){show('stopPrompt',true);$('boardName').textContent=tr(s.name);$('boardTimer').textContent=tr('Press E or tap to board');$('board').disabled=false}
 else show('stopPrompt',false);
 if(state.elapsed-lastMapTime>.45||state.elapsed<.02){routeCanvas($('minimap'));lastMapTime=state.elapsed}
}
let effects=new VehicleSounds(),bellRequested=false;
try{state.sound=localStorage.getItem('attappadi.game.sfx')!=='off'}catch{}
effects.mute(!state.sound);
function audioInit(){return effects.unlock()}
function soundUpdate(){
 const riding=state.passengerRiding,pose=passengerState?.pose,j=passengerState?.journey;
 const seg=j?.segs?.find(s=>state.d>=Math.min(s.d0,s.d1)&&state.d<=Math.max(s.d0,s.d1));
 const passengerSpeed=riding&&!pose?.stopped&&seg?Math.abs(seg.d1-seg.d0)/Math.max(1,(seg.m1-seg.m0)*60):0;
 const moving=riding?passengerSpeed:Math.abs(state.v),gear=state.manual?state.stage:state.gear===0?0:Math.max(1,Math.floor(moving*3.6/12)+1);
 effects.update({active:state.mode==='play'&&(!state.walking||riding),vehicle:riding?'bus':state.vehicle,speed:moving,throttle:riding?(pose?.stopped?0:.26):controls.accel||state.cruise?1:0,gear,manual:state.manual&&!riding,riding,weather:state.weather});
}
function playBeep(freq=340,d=.13){effects.tone(freq,d)}
function horn(){if(state.mode!=='play'||state.walking)return;effects.horn(state.vehicle).catch(()=>{});const b=$('horn');b.classList.add('horn-playing');setTimeout(()=>b.classList.remove('horn-playing'),350)}
function passengerBell(){
 if(state.mode!=='play'||!state.passengerRiding||passengerState?.phase!=='riding')return;
 bellRequested=true;effects.bell().catch(()=>{});$('transitBell').classList.add('bell-rung');$('bellLabel').textContent=tr('RING AGAIN');$('bellStatus').textContent=tr('Bell rung · destination stop requested');show('bellStatus',true);
 notify('Bell rung · destination stop requested',2.5);
}
function resetBell(){bellRequested=false;$('transitBell').classList.remove('bell-rung');$('bellLabel').textContent=tr('RING BELL');show('transitBell',false);show('bellStatus',false)}
function saveBest(){
 try{const records=JSON.parse(localStorage.getItem('attappadi.bus.records.v1')||'{}'),s=state.scenario.id;
 const prev=records[s]||0;records[s]=Math.max(prev,Math.floor(state.score));localStorage.setItem('attappadi.bus.records.v1',JSON.stringify(records));return records[s]}catch{return Math.floor(state.score)}
}
function startScenario(){clearScheduled();ptz?.reset();ptz?.clear();
 resetPassenger();walkWaypoint=null;state.walking=false;state.walkOnly=false;document.body.classList.remove('pure-walk');parked=null;setWalkUI(false);
 const isCustom=selection.mode==='drive'&&['custom','free'].includes(selection.action),base=meta.scenarios.find(s=>s.id===selected)||meta.scenarios[0];
 state.scenario=isCustom&&customScenario?{...customScenario}:base;state.challenge=selection.mode==='drive'&&selection.action==='challenge';state.free=selection.mode!=='drive'||selection.action==='free';state.dir=state.scenario.dir||1;document.body.classList.toggle('non-challenge',!state.challenge);$('missionTitle').textContent=state.challenge?tWorld('NEXT STOP','അടുത്ത സ്റ്റോപ്പ്'):tWorld('DESTINATION','ലക്ഷ്യസ്ഥാനം');
 if(state.free&&isCustom)state.scenario={...state.scenario,start:0,end:meta.distance};state.vehicle=$('vehicle').value;document.body.dataset.vehicle=state.vehicle;state.manual=$('transmission').value==='manual';
 Object.assign(state,{d:state.scenario.fromD??state.scenario.start,v:0,lat:laneCenterAt(state.scenario.fromD??state.scenario.start),latV:0,steer:0,gear:state.manual?0:1,stage:0,fare:0,comfort:100,bumps:0,elapsed:0,score:0,condition:100,pax:VEHICLES[state.vehicle].startPassengers,bump:0,lastDefect:null,served:0,missed:0,next:0,boarding:0,collision:0,overspeed:0,camera:0,cruise:false,assist:$('assist').value==='on',mode:'play'});
 simAccumulator=0;lastMapTime=-1;avgFrame=1/60;frameSamples=0;state.stops=state.challenge&&['bus','auto'].includes(state.vehicle)?meta.stops.filter(s=>s.d>state.scenario.start+60&&s.d<=state.scenario.end+30):[];
 state.stops.sort((a,b)=>a.d-b.d);if(state.challenge&&['bus','auto'].includes(state.vehicle)&&(!state.stops.length||Math.abs(state.stops.at(-1).d-state.scenario.end)>60))state.stops.push({name:state.scenario.id==='photo'?'Churam forest bend':'Destination',ml:state.scenario.id==='photo'?'ചുരം':'അവസാന സ്റ്റോപ്പ്',d:state.scenario.end});
 setWeather($('weather').value);document.body.dataset.layout=$('controlLayout').value;show('clutch',state.manual);show('manualShifter',state.manual);show('cruise',!state.manual);$('board').textContent=tr('BOARD / EXIT');$('scenarioName').textContent=getLanguage()==='ml'?tr(state.scenario.name):state.scenario.name.toUpperCase();$('scenarioRoute').textContent=tr(state.scenario.route);clearControls();
 $('reset').setAttribute('aria-label',tr('Recover '+state.vehicle));const q=playerSample(state.d);refreshLand(q,true);refreshRoad(state.d,true);setBusPose(q,true);resetTraffic();wildlifeReset();updateTraffic(0);updateHUD();
 show('menu',false);show('paused',false);show('finished',false);show('hud',true);updateCameraLabel();$('cruise').textContent=tr('CRUISE OFF');$('cruise').classList.remove('active');$('board').disabled=false;notify(state.manual?'Hold clutch · select 1st gear':'Journey started · keep left',2.7);audioInit().catch(()=>{});
}
function setPause(){if(state.mode==='play'){$('resume').textContent=state.walking?tr('Resume exploring')+' ▶':tr('Resume driving')+' ▶';state.mode='paused';simAccumulator=0;clearControls();const p=sample(state.d),lat=11.08-p.z/111195,lon=76.60+p.x/(111195*Math.cos(11.08*Math.PI/180)),heading=(Math.atan2(p.tx,-p.tz)*180/Math.PI+360)%360;$('streetLink').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+lat.toFixed(6)+','+lon.toFixed(6)+'&heading='+Math.round(heading);$('pauseLocation').textContent=tr(realWorld.descriptor(state.d));show('paused',true)}else if(state.mode==='paused'){state.mode='play';simAccumulator=0;audioInit().catch(()=>{});show('paused',false)}}
const cameraNames=['Chase camera','Driver view','Scenic camera','Overhead camera'];
function changeCamera(){if(state.walking)return;ptz?.reset();state.camera=(state.camera+1)%cameraNames.length;setBusPose(playerSample(state.d),true);updateCameraLabel();notify(cameraNames[state.camera],1.3)}
function updateCameraLabel(){const name=cameraNames[state.camera];$('camera').setAttribute('aria-label',tr('Change camera · '+name));$('camera').title=tr('Change camera · '+name)}
function recover(){if(state.mode!=='play')return;state.lat=laneCenterAt(state.d);state.v=0;state.latV=0;state.steer=0;state.cruise=false;clearControls();$('cruise').textContent=tr('CRUISE OFF');$('cruise').classList.remove('active');state.condition=Math.max(10,state.condition-1);state.score=Math.max(0,state.score-15);setBusPose(playerSample(state.d),true);notify('Vehicle recovered · −15 score',2)}
function shiftGear(delta){
 if(state.mode!=='play')return;
 if(!state.manual){cycleGear();return}
 const r=nextGear(state.stage,delta,state.vehicle,Math.abs(state.v)*3.6,controls.clutch);
 if(r.reason){notify(r.reason,1.2);return}
 state.stage=r.gear;state.gear=Math.sign(state.stage);state.cruise=false;updateHUD();playBeep(230);
}
function cycleGear(){if(state.manual){shiftGear(1);return}if(state.mode!=='play'||Math.abs(state.v)>1.2){notify('Stop before changing gear',1.3);return}state.gear=state.gear===1?0:state.gear===0?-1:1;state.cruise=false;playBeep(250)}
function finish(){
 if(state.mode!=='play')return;state.mode='finished';state.v=0;clearControls();state.score+=Math.round(state.condition*2);const best=saveBest();
 $('resultRoute').textContent=tr(state.scenario.route);
 const res=[['Game fare','₹'+state.fare],['Passenger comfort',Math.round(state.comfort)+'%'],['Rough-road bumps',state.bumps],['Score',Math.floor(state.score)],['Passengers served',state.served+' stops'],['Missed stops',state.missed],['Bus condition',state.condition+'%'],['Journey time',fmt(state.elapsed/60)+':'+fmt(state.elapsed%60)],['Personal best',best]];
 $('resultStats').innerHTML=res.map(([key,value])=>'<div class="result"><span>'+tr(key)+'</span><b>'+value+'</b></div>').join('');show('finished',true);show('stopPrompt',false);playBeep(520,.3)
}
function menu(){
 sharedDrive?.leave();ptz?.reset();ptz?.clear();resetPassenger();walkWaypoint=null;state.dir=1;state.walking=false;state.walkOnly=false;document.body.classList.remove('pure-walk');parked=null;setWalkUI(false);clearScheduled();simAccumulator=0;state.mode='menu';state.steer=0;clearControls();show('hud',false);show('paused',false);show('finished',false);show('menu',true);state.v=0;state.camera=0;
 const s=meta.scenarios.find(s=>s.id===selected)||meta.scenarios[0];state.scenario=s;state.d=s.start+(['photo','town','anamooly'].includes(s.id)?16:100);state.lat=laneCenterAt(state.d);if(elephant)elephant.visible=false;wildlife.done=true;refreshRoad(state.d,true);refreshLand(sample(state.d),true);setBusPose(playerSample(state.d),true);resetTraffic();routeCanvas($('overview'),true)
}
function releaseWheel(){const wheel=$('steeringWheel'),id=wheelPointer;wheelPointer=null;wheelPos=null;wheelRaw=0;wheelTarget=0;wheel.classList.remove('grabbed');if(id!==null&&wheel.hasPointerCapture(id))wheel.releasePointerCapture(id)}
function clearControls(){ptz?.clear();walkJoystick?.reset();for(let k in controls)controls[k]=false;pointerMap.clear();releaseWheel();document.querySelectorAll('.drive.active').forEach(b=>b.classList.remove('active'))}
function drawWheel(){let angle=wheelAngle(state.steer);$('wheelRotor').style.transform='rotate('+angle.toFixed(2)+'deg)';let value=Math.abs(state.steer)<.025?0:Math.round(-state.steer*100),label=value===0?'CENTER':value<0?'LEFT '+Math.abs(value)+'%':'RIGHT '+value+'%';if(label!==lastWheelReading){lastWheelReading=label;$('wheelReading').textContent=tr(label);$('steeringWheel').setAttribute('aria-valuenow',String(value));$('steeringWheel').setAttribute('aria-valuetext',tr(label))}}
function bindWheel(){
 const el=$('steeringWheel');
 function point(e){const b=el.getBoundingClientRect();return{x:e.clientX-b.left-b.width*.5,y:e.clientY-b.top-b.height*.5,w:b.width}}
 el.addEventListener('pointerdown',e=>{if(state.mode!=='play'||wheelPointer!==null||e.button>0)return;e.preventDefault();wheelPointer=e.pointerId;wheelPos=point(e);wheelRaw=-state.steer*Math.PI*.78;wheelTarget=wheelInput(wheelRaw);el.setPointerCapture(e.pointerId);el.classList.add('grabbed')});
 el.addEventListener('pointermove',e=>{if(wheelPointer!==e.pointerId||!wheelPos)return;const p=point(e);wheelRaw=wheelGesture(wheelPos,p,p.w,wheelRaw);wheelTarget=wheelInput(wheelRaw);wheelPos=p;e.preventDefault()});
 for(let event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,e=>{if(e.pointerId===wheelPointer)releaseWheel()});
 el.addEventListener('keydown',e=>{if(e.key==='Home'){e.preventDefault();releaseWheel();controls.left=controls.right=false;state.steer=0}})
}
function buildRouteOptions(){
 $('routeOptions').innerHTML=[...meta.scenarios.filter(s=>s.id==='town'||s.id==='anamooly'),...meta.scenarios.filter(s=>s.id!=='town'&&s.id!=='anamooly')].map((s,i)=>`<button class="route-card" data-route="${s.id}" role="radio" aria-checked="${s.id===selected}"><span class="route-icon">${({town:'▤',anamooly:'▤',ghat:'◭',valley:'▰',border:'◎',full:'▣',photo:'◉'})[s.id]||'▣'}</span><b>${tr(s.name)}</b><small>${tr(s.route)}</small><span class="route-length">${((s.end-s.start)/1000).toFixed(1)} km${getLanguage()==='ml'?'':' · '+s.ml}</span></button>`).join('');
 for(let b of document.querySelectorAll('.route-card'))b.addEventListener('click',()=>{selected=b.dataset.route;for(let v of document.querySelectorAll('.route-card'))v.setAttribute('aria-checked',v===b);menu()});
}
function bind(){bindWheel();document.body.dataset.layout=$('controlLayout').value;$('controlLayout').addEventListener('change',()=>document.body.dataset.layout=$('controlLayout').value);$('quality').addEventListener('change',()=>{qualityMode=$('quality').value;renderScale=chooseQuality(1,avgFrame,qualityMode);resize()});

 $('language').value=getLanguage();$('language').addEventListener('change',()=>{setLanguage($('language').value);applyStatic();buildRouteOptions();updateScheduleStatus();fillWalkStations();for(let id of ['customFrom','customTo','transitFrom','transitTo'])fillStops(id,$(id).value);syncModeUI();resetStationBoards();refreshWorldBoards(0,true);lastWheelReading=null;routeCanvas($('overview'),true);});buildRouteOptions();
 fillWalkStations();
 for(const [id,def] of [['customFrom','MANNARKKAD'],['customTo','ANAIKKATTY'],['transitFrom','MANNARKKAD'],['transitTo','AGALI']]){fillStops(id,def)}
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
 document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>setMode(selection.mode,b.dataset.action));
 $('walkStation').onchange=renderNearbyMenu;$('customFrom').onchange=$('customTo').onchange=refreshCustom;
 $('transitFrom').onchange=$('transitTo').onchange=renderTransitPreview;
 $('transitStart').onclick=startPassenger;$('transitBoard').onclick=boardPassenger;$('autoBoardGame').onchange=()=>{$('autoBoardMenu').checked=$('autoBoardGame').checked;if(state.passenger)updatePassenger(true)};$('transitAlight').onclick=alightPassenger;$('transitBell').onclick=passengerBell;$('transitCancel').onclick=menu;
 $('menuMapOpen').onclick=()=>openExploreMap(true);$('gameMapOpen').onclick=()=>openExploreMap(false);$('hudInfoOpen').onclick=openHudInfo;$('hudInfoClose').onclick=closeHudInfo;$('hudInfoMap').onclick=()=>{closeHudInfo();openExploreMap(false)};
 const fullscreen=$('fullscreenToggle'),fullscreenSupported=typeof document.documentElement.requestFullscreen==='function';show('fullscreenToggle',fullscreenSupported);
 fullscreen.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify(tWorld('Fullscreen is unavailable in this browser.','ഈ ബ്രൗസറിൽ ഫുൾസ്ക്രീൻ ലഭ്യമല്ല.'),2)}};
 document.addEventListener('fullscreenchange',()=>{const on=!!document.fullscreenElement;fullscreen.textContent=on?'⤡':'⛶';fullscreen.setAttribute('aria-label',tWorld(on?'Exit fullscreen':'Fullscreen',on?'ഫുൾസ്ക്രീൻ അവസാനിപ്പിക്കുക':'ഫുൾസ്ക്രീൻ'));resize()});$('closeExploreMap').onclick=closeExploreMap;$('mapLocal').onclick=()=>{mapFull=false;mapZoomed=false;renderExploreMap()};$('mapZoom').onclick=()=>{mapFull=false;mapZoomed=!mapZoomed;renderExploreMap()};$('mapFull').onclick=()=>{mapFull=true;renderExploreMap()};
 $('gameTimingsOpen').onclick=()=>openTimetable(CORRIDOR_STOPS.reduce((a,b)=>Math.abs(a.d-state.d)<Math.abs(b.d-state.d)?a:b).id);
 $('startWalk').onclick=()=>startStationWalk();$('walkToggle').onclick=()=>state.walking?stopWalk():startWalk();
 walkJoystick=bindWalkingJoystick($('walkingJoystick'),$('walkingKnob'),()=>state.mode==='play'&&state.walking&&!state.passengerRiding);
 $('walkViewToggle').onclick=()=>{if(!state.walking||state.passengerRiding)return;walkThird=!walkThird;walkPose(sample(state.d),true);$('walkViewToggle').classList.toggle('first-person',!walkThird);$('walkViewToggle').setAttribute('aria-label',tWorld(walkThird?'Switch to first-person view':'Switch to person view',walkThird?'ഫസ്റ്റ് പേഴ്സൺ കാഴ്ച':'പേഴ്സൺ കാഴ്ച'))};
 ptz=makePTZ({canvas,active:()=>state.mode==='play',isWalking:()=>!!state.walking,onWalkPan:n=>{walkAngle+=n;return walkAngle},resetWalk:()=>{walkAngle=0},readout:$('ptzReadout'),toggle:$('ptzToggle'),panel:$('ptzPanel')});
 $('menuTimetable').onclick=()=>openTimetable();$('stopTimetable').onclick=()=>openTimetable(state.stops[state.next]?.id||resolveStop(state.stops[state.next]?.name)?.id);$('stationSelect').onchange=renderTimetable;$('closeTimetable').onclick=closeTimetable;
 $('start').addEventListener('click',startScenario);$('resume').onclick=setPause;$('pause').onclick=setPause;$('restart').onclick=startScenario;$('backMenu').onclick=menu;$('again').onclick=startScenario;$('otherRoute').onclick=menu;
 $('camera').onclick=changeCamera;$('horn').onclick=horn;$('reset').onclick=recover;$('board').onclick=startBoard;$('gear').onclick=cycleGear;$('gearUp').onclick=()=>shiftGear(1);$('gearDown').onclick=()=>shiftGear(-1);$('reload').onclick=()=>location.reload();
 $('weather').addEventListener('change',()=>setWeather($('weather').value));$('vehicle').addEventListener('change',()=>{state.vehicle=$('vehicle').value;if(!fallback)setBusPose(playerSample(state.d),true)});
 function updateSoundButton(){$('sound').classList.toggle('active',state.sound);$('sound').setAttribute('aria-pressed',String(state.sound));$('sound').title=tr(state.sound?'Sound on':'Sound muted')}
 $('sound').onclick=()=>{state.sound=!state.sound;effects.mute(!state.sound);try{localStorage.setItem('attappadi.game.sfx',state.sound?'on':'off')}catch{}updateSoundButton();notify(state.sound?'Sound on':'Sound muted',1.3);if(state.sound)audioInit().catch(()=>{})};updateSoundButton();
 $('cruise').onclick=()=>{state.cruise=!state.cruise;$('cruise').textContent=tr('CRUISE '+(state.cruise?'ON':'OFF'));$('cruise').classList.toggle('active',state.cruise);notify(state.cruise?'Cruise assist on · steer and brake':'Cruise assist off',1.3)};
 document.querySelectorAll('[data-control]').forEach(b=>{
  const k=b.dataset.control;function off(e){if(pointerMap.get(e.pointerId)===k){pointerMap.delete(e.pointerId);controls[k]=[...pointerMap.values()].includes(k);if(!controls[k])b.classList.remove('active')}}
  b.addEventListener('pointerdown',e=>{if(state.mode!=='play')return;e.preventDefault();b.setPointerCapture(e.pointerId);pointerMap.set(e.pointerId,k);controls[k]=true;b.classList.add('active');audioInit().catch(()=>{})});
  b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)
 });
 window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(state.passengerRiding&&k!=='escape'){if(!e.repeat&&k==='b'&&state.mode==='play'){e.preventDefault();passengerBell()}return;}if(state.walking&&state.mode==='play'&&(k==='q'||k==='z')){e.preventDefault();controls[k==='q'?'strafeLeft':'strafeRight']=true;return}if(keyMap[k]&&state.mode==='play'){e.preventDefault();controls[keyMap[k]]=true;document.querySelector('[data-control="'+keyMap[k]+'"]')?.classList.add('active');return}
  if(e.repeat)return;if(k==='escape'){e.preventDefault();if(!$('hudInfo').classList.contains('hidden')){closeHudInfo();return}if(!$('exploreMap').classList.contains('hidden')){closeExploreMap();return}if(!$('worldSocial').classList.contains('hidden')){$('closeWorldSocial').click();return}if(!$('timetable').classList.contains('hidden')){closeTimetable();return}setPause()}if(state.mode!=='play')return;
  if(k==='f'){if(!state.passenger&&!state.walkOnly){state.walking?stopWalk():startWalk()}return}if(state.walking)return;if(k==='e')startBoard();if(k==='c')changeCamera();if(k==='h')horn();if(k==='r')recover();if(k==='g')cycleGear();if(k==='q')shiftGear(1);if(k==='z')shiftGear(-1);
 });
 window.addEventListener('keyup',e=>{const key=e.key.toLowerCase();if(key==='q'||key==='z')controls[key==='q'?'strafeLeft':'strafeRight']=false;const k=keyMap[key];if(k){controls[k]=false;document.querySelector('[data-control="'+k+'"]')?.classList.remove('active')}});
 window.addEventListener('blur',()=>{clearControls();if(state.mode==='play')setPause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.mode==='play')setPause()});
 window.addEventListener('resize',resize);
}
function resize(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;if(fallback){const p=Math.min(devicePixelRatio,1.0)*renderScale;canvas.width=Math.max(2,Math.round(w*p));canvas.height=Math.max(2,Math.round(h*p));return}renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<750?1.20:1.45)*renderScale);renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?67:61;camera.updateProjectionMatrix()}
function loop(now){
 requestAnimationFrame(loop);const elapsed=lastFrame?clamp((now-lastFrame)/1000,0,.18):1/60;lastFrame=now;frameDelta=elapsed;
 if(state.mode==='loading'||state.mode==='error')return;sharedDrive?.frame();if(state.mode==='paused'&&state.passenger)updatePassenger(false,false);
 // A fixed simulation timestep prevents speed/steering from depending on refresh rate.
 // Bound catch-up after tab inactivity; visibilitychange pauses the game outright.
 if(state.mode==='play'){
  ptz?.update(elapsed);avgFrame=ease(avgFrame,elapsed,Math.min(elapsed,.1),3);frameSamples++;
  if(qualityMode==='auto'&&now-lastQualityCheck>2100&&frameSamples>35){let next=chooseQuality(renderScale,avgFrame,'auto',fallback?(state.walking?.82:.56):.64);if(Math.abs(next-renderScale)>.035){renderScale=next;resize()}lastQualityCheck=now;frameSamples=0}
  simAccumulator=Math.min(.18,simAccumulator+elapsed);const step=1/60;let n=0;
  while(simAccumulator>=step&&n<11){physics(step);updateTraffic(step);if(!state.walking)wildlifeUpdate(step);simAccumulator-=step;n++}
  if(state.passenger)updatePassenger();const q=playerSample(state.d+state.v*(state.dir||1)*simAccumulator);setBusPose(q);
  if(now-lastEnv>380){refreshLand(q);refreshRoad(state.d);lastEnv=now}rainUpdate();
  updateScheduled(now);refreshWorldBoards(now);if(!state.walking)drawWheel();if(now-lastHUD>(state.walking?500:145)){if(state.walking)updateWalkHUD();else updateHUD();if(!$('ptzPanel').classList.contains('hidden'))ptz?.refresh();lastHUD=now}
 }else if(state.mode==='menu'){const q=sample(state.d);setBusPose(q);updateTraffic(elapsed*.5)}
 if(now-lastScheduleSample>1000&&!$('timetable').classList.contains('hidden')){renderTimetable();lastScheduleSample=now}
 if(eventTimer>0){eventTimer-=elapsed;if(eventTimer<=0)$('notification').classList.remove('show')}
 soundUpdate();
 if(state.mode==='paused'||state.mode==='finished')return;
 if(state.mode==='menu'&&now-renderedFrame<50)return;renderedFrame=now;if(fallback)drawFallback();else renderer.render(scene,camera)
}
// Canvas compatibility renderer. It uses the same real route samples, elevation, vehicles and driving state.
function drawFallback(){
 const c=canvasCtx,W=canvas.width,H=canvas.height;
 if(!state.scenario||!W||!H)return;
 const w=state.weather,night=w==='night',rain=w==='rain',mist=w==='mist',dawn=w==='dawn',wx=WEATHER[w]||WEATHER.day,isAuto=state.vehicle==='auto',expanded=hasExpandedVehicle(state.vehicle),vc=vehicleCamera(state.vehicle);
 const walking=state.walking,walkAvatar=walking&&walkThird&&!state.passengerRiding,driver=!walking&&state.camera===1,scenic=!walking&&state.camera===2,overhead=!walking&&state.camera===3,portrait=W<H,q=playerSample(state.d+state.v*(state.dir||1)*simAccumulator),pv=ptzValues(),pan=walking?walkAngle:pv.pan,back=walking?(walkAvatar?5.2:0):expanded?(overhead?vc.overBack:driver?-vc.driverZ:scenic?vc.scenicBack:portrait?vc.portraitBack:vc.back):overhead?(isAuto?8:15):driver?-.5:scenic?22:isAuto?(portrait?12:10):portrait?22:19,orbitYaw=q.yaw+(driver?0:pan),cx=q.x+q.nx*state.lat-Math.sin(orbitYaw)*back,cz=q.z+q.nz*state.lat-Math.cos(orbitYaw)*back;
 const cy=walking?walkGround(q,state.lat)+(walkAvatar?2.85:state.passengerRiding?2.65:1.73):q.y+(expanded?(overhead?vc.overUp:driver?vc.driverY:scenic?vc.scenicUp:portrait?vc.portraitUp:vc.up):overhead?(isAuto?16:27):driver?(isAuto?1.6:2.5):scenic?21:isAuto?7.5:portrait?13.2:12)+Math.sin(state.elapsed*16)*state.bump*.16;
 const focal=Math.min(W*.94,H*.93)*(scenic?.92:1)*pv.zoom,horizon=clamp(H*(walking?(walkAvatar?.37:.47):overhead?.18:driver?.39:scenic?.31:.30)+Math.tan(pv.tilt)*focal,-H*.8,H*1.6);
 const intendedYaw=q.yaw+pan+(walking?0:clamp(state.latV*.016,-.06,.06));if(fallbackYaw===null)fallbackYaw=intendedYaw;fallbackYaw+=Math.atan2(Math.sin(intendedYaw-fallbackYaw),Math.cos(intendedYaw-fallbackYaw))*(1-Math.exp(-frameDelta*7));const camYaw=fallbackYaw,tx=Math.sin(camYaw),tz=Math.cos(camYaw),nx=tz,nz=-tx;
 function pr(x,y,z){
  const dx=x-cx,dz=z-cz,depth=dx*tx+dz*tz;
  if(depth<.8)return null;
  let k=focal/depth;return {x:W*.5-(dx*nx+dz*nz)*k,y:horizon+(cy-y)*k,depth,k}
 }
 function pathPoly(points,col){if(points.some(p=>!p))return;c.beginPath();c.moveTo(points[0].x,points[0].y);for(let j=1;j<points.length;j++)c.lineTo(points[j].x,points[j].y);c.closePath();c.fillStyle=col;c.fill()}
 const forestPattern=realWorld.surfaceImages.foliage.naturalWidth?c.createPattern(realWorld.surfaceImages.foliage,'repeat'):null;
 const sky=c.createLinearGradient(0,0,0,Math.max(1,horizon+H*.15));sky.addColorStop(0,wx.top);sky.addColorStop(1,wx.bottom);c.fillStyle=sky;c.fillRect(0,0,W,H);
 if(!night&&clouds.complete&&clouds.naturalWidth){c.save();c.globalAlpha=rain?.42:mist?.25:dawn?.33:.77;c.drawImage(clouds,0,0,W,H*.48);c.restore()}
 if(!rain&&!night&&!mist){let sy=dawn?H*.31:H*.16;let sun=c.createRadialGradient(W*.76,sy,1,W*.76,sy,H*.24);sun.addColorStop(0,'#fff9d5e0');sun.addColorStop(.26,'#fff7d16b');sun.addColorStop(1,'#fff7d100');c.fillStyle=sun;c.fillRect(0,0,W,horizon+H*.17)}
 // Hills are projected from real elevation across increasing distance bands, with atmospheric perspective.
 for(let layer=4;layer>=0;layer--){
  const dist=500+layer*590;
  c.beginPath();c.moveTo(0,H);
  for(let x=0;x<=W+18;x+=Math.max(10,W/100)){
   const off=(W/2-x)/focal*dist;const wx=cx+tx*dist+nx*off,wz=cz+tz*dist+nz*off,ht=heightAt(wx,wz);
   const yy=clamp(horizon+(cy-ht)*focal/dist,0,H);
   c.lineTo(x,yy);
  }
  c.lineTo(W,H);c.closePath();c.fillStyle=(night?['#1e3932','#233f3b','#284747','#344f55','#405d66']:rain?['#42604d','#58745f','#6c8476','#8b9e92','#a2b2a8']:['#4c6944','#627d59','#758b6c','#91a399','#b1bdb0'])[layer];c.fill();if(groundDetail.complete&&groundDetail.naturalWidth){c.save();c.clip();c.globalCompositeOperation='multiply';const local=realWorld.isGhat(state.d)&&realWorld.surfaceImages.foliage.complete&&realWorld.surfaceImages.foliage.naturalWidth,pat=c.createPattern(local?realWorld.surfaceImages.foliage:groundDetail,'repeat');if(local)pat.setTransform(new DOMMatrix().scale(.16+layer*.045));c.globalAlpha=local?.42-layer*.064:(4-layer)*.045+.08;c.fillStyle=pat;c.fillRect(0,0,W,H);c.restore()}
 }
 // Shaded terrain mesh sampled from real relief, shaded by the mapped land-cover class.
 for(let dist=1400;dist>=145;dist*=renderScale<.72?.59:.68){
  let back=dist*1.38,rows=[dist,back],step=W/(renderScale<.72?16:23);
  for(let px=-step;px<W+step;px+=step){
   let ps=[];for(let i of [0,1])for(let j of [0,1]){let dd=rows[i],sx=px+j*step,off=(W/2-sx)/focal*dd;let x=cx+tx*dd+nx*off,z=cz+tz*dd+nz*off,ht=heightAt(x,z);ps.push({x:sx,y:clamp(horizon+(cy-ht)*focal/dd,0,H),wx:x,wz:z,ht})}
   let cc=realWorld.landHex(ps[0].wx,ps[0].wz),shade=(ps[0].ht-ps[3].ht)*.0028;
   let fog=clamp(dist/2600,0,.6),color=new THREE.Color(cc);color.multiplyScalar(clamp(.98+shade,.73,1.21));color.lerp(new THREE.Color(night?'#344958':rain?'#a2aaa1':'#9aafa1'),fog+(night?.26:rain?.12:0));if(night)color.multiplyScalar(.52);
   const poly=[ps[0],ps[1],ps[3],ps[2]];pathPoly(poly,'#'+color.getHexString());if(realWorld.isGhat(state.d)&&!night&&realWorld.coverAt(ps[0].wx,ps[0].wz)===10&&forestPattern&&renderScale>.74){c.save();const t=forestPattern;t.setTransform(new DOMMatrix().scale(clamp(80/dist,.20,.56)));c.globalAlpha=.35;c.globalCompositeOperation='multiply';pathPoly(poly,t);c.restore()}
  }
 }
 // Project nearest-to-farthest actual route samples in world coordinates.
 let drawStart=Math.max(0,state.d-((walking||Math.abs(pan)>.55)?650:driver?6:back+26)),drawEnd=Math.min(meta.distance,state.d+850);
 let samples=[];for(let d=drawStart;d<drawEnd;){samples.push(d);let delta=d-state.d;d+=delta<70?4:delta<180?8:delta<400?14:23}samples.push(drawEnd);
 function point(p,off,mode){const x=p.x+p.nx*off,z=p.z+p.nz*off;let y=mode==='road'?p.y:mode==='edge'?p.y-.18:heightAt(x,z);
  // the corridor blends into the open terrain and is not a navigation reference.
  if(mode==='ground'&&Math.abs(off)<20)y=lerp(p.y-.65,y,.60);return pr(x,y,z)}
 const segments=[];
 const textures={};
 for(let [n,img] of Object.entries(realWorld.surfaceImages))if(img.complete&&img.naturalWidth)textures[n]=c.createPattern(img,'repeat');
 function texturePoly(points,name,scale,phase,alpha){
  const pattern=textures[name];if(!pattern||points.some(p=>!p))return;
  c.save();pattern.setTransform(new DOMMatrix().translate(0,phase).scale(scale));c.globalCompositeOperation='multiply';c.globalAlpha=alpha;pathPoly(points,pattern);c.restore()
 }
 for(let i=0;i<samples.length-1;i++){
  const a=sample(samples[i]),b=sample(samples[i+1]);const center=pr((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);if(!center)continue;
  segments.push({a,b,d:samples[i],d2:samples[i+1],depth:center.depth});
 }
 segments.sort((a,b)=>b.depth-a.depth);
 const pal=night?{soil:['#3c4c3b','#374b37'],grass:['#203c2e','#253f2e'],road:['#384149','#414850'],edge:'#c1bda2',dash:'#a8a68d'}:rain?{soil:['#777a5b','#6b7659'],grass:['#526f45','#57774b'],road:['#485053','#4e575a'],edge:'#d2d1b5',dash:'#e5dfbd'}:{soil:['#958c59','#a29566'],grass:['#6d9852','#759e54'],road:['#53585b','#555b5e'],edge:'#e9e4c7',dash:'#eee6be'};
 // Mapped side roads and river lines follow actual OSM geometry; widths are approximate.
 function mappedLines(kind){let items=realWorld.near(kind,state.d,850);for(let item of items){
  const [d,typ,pts]=item;if(Math.abs(d-state.d)>1100)continue;let nodes=lineCache.get(item);
  if(!nodes){nodes=[];const half=realWorld.lineWidth(typ,kind==='waters');for(let i=0;i<pts.length;i++){const a=pts[i],u=pts[Math.max(0,i-1)],v=pts[Math.min(pts.length-1,i+1)],dx=v[0]-u[0],dz=v[1]-u[1],n=Math.hypot(dx,dz)||1,nx=dz/n,nz=-dx/n,yy=realWorld.surfaceY(d,a[0],a[1],kind==='waters');nodes.push([[a[0]+nx*half,yy,a[1]+nz*half],[a[0]-nx*half,yy,a[1]-nz*half]])}lineCache.set(item,nodes)}
  let col=kind==='waters'?(night?'#304e57':'#719c9c'):typ===2?'#927e64':night?'#3e4945':'#676a62';
  for(let i=0;i<nodes.length-1;i++){let a=nodes[i],b=nodes[i+1],pts2=[pr(...a[0]),pr(...a[1]),pr(...b[1]),pr(...b[0])];if(pts2.every(q=>q)&&pts2.some(p=>p.x>-W*.5&&p.x<W*1.5))pathPoly(pts2,col)}
 }}
 // Draw the countryside and road from far to near, with true route bends and grade.
 for(let {a,b,d,d2,depth} of segments){
  const stripe=Math.floor(d/12)%2,soil=night?pal.soil[stripe]:rain?'#696955':realWorld.isGhat(d)?'#746e51':'#91775b'; const terrainShade=side=>night?'#203d30':rain?'#526e4f':realWorld.landHex(a.x+a.nx*side*22,a.z+a.nz*side*22);const hw=realWorld.halfWidth(d);
  const q=(o1,o2,mode,col)=>pathPoly([point(a,o1,mode),point(a,o2,mode),point(b,o2,mode),point(b,o1,mode)],col);
  q(-100,-9,'ground',terrainShade(-1));q(9,100,'ground',terrainShade(1));
  // Roadside apron blends the measured height map into the roadbed. Fine material detail is
  // restricted to nearby visible quads; no new terrain or road coordinates are introduced.
  for(const sd of [-1,1]){
   const o1=sd*(hw+1.25),o2=sd*9,pts=[point(a,o1,'ground'),point(a,o2,'ground'),point(b,o2,'ground'),point(b,o1,'ground')];
   pathPoly(pts,terrainShade(sd));
   const far=[point(a,sd*9,'ground'),point(a,sd*100,'ground'),point(b,sd*100,'ground'),point(b,sd*9,'ground')];
   const cls=realWorld.coverAt(a.x+a.nx*sd*18,a.z+a.nz*sd*18),type=cls===50||cls===60?'soil':'grass';
   groundTexture(c,pts,type,depth,d+sd*9,w,renderScale);groundTexture(c,far,type,depth,d+sd*45,w,renderScale)
  }
 }
 mappedLines('waters');mappedLines('roads');
 for(let {a,b,d,d2,depth} of segments){const stripe=Math.floor(d/12)%2,soil=night?pal.soil[stripe]:rain?'#696955':realWorld.isGhat(d)?'#746e51':'#91775b',hw=realWorld.halfWidth(d);const q=(o1,o2,mode,col)=>pathPoly([point(a,o1,mode),point(a,o2,mode),point(b,o2,mode),point(b,o1,mode)],col);
  q(-hw-1.25,-hw-.05,'edge',soil);q(hw+.05,hw+1.25,'edge',soil);q(-hw-.2,hw+.2,'edge',soil);
  if(realWorld.isGhat(d)){q(-hw-1.55,-hw-1.04,'edge','#486340');q(hw+1.04,hw+1.55,'edge','#486340')}
  q(-hw,hw,'road',night?pal.road[stripe]:rain?pal.road[stripe]:stripe===0?'#626666':'#686967');
  const roadPoints=[point(a,-hw,'road'),point(a,hw,'road'),point(b,hw,'road'),point(b,-hw,'road')];
  groundTexture(c,roadPoints,'asphalt',depth,d,w,renderScale);
  for(let sd of [-1,1]){const lip=[point(a,sd*hw,'edge'),point(a,sd*(hw+.48),'edge'),point(b,sd*(hw+.48),'edge'),point(b,sd*hw,'edge')];pathPoly(lip,night?'#17241f66':'#4843315b')}
  if(!night&&rain&&depth<60){c.save();c.globalAlpha=.12;pathPoly(roadPoints,'#bac9c7');c.restore()}

  if(realWorld.isGhat(d)&&depth<210){const sc=clamp(28/depth,.14,1.4);texturePoly([point(a,-hw,'road'),point(a,hw,'road'),point(b,hw,'road'),point(b,-hw,'road')],'asphalt',sc,((d%512)*sc)%512,.68)}

 }
 // Jagged shoulder repairs, dark resurfacing patches and asphalt cracks.
 for(let patch of roughPatches(Math.max(0,state.d-40),Math.min(meta.distance,state.d+235),realWorld.isGhat)){
  let a=[],b=[];
  for(let i=0;i<=5;i++){let d=patch.d+(i/5-.5)*patch.length*2,q=sample(d),edge=realWorld.halfWidth(d),jag=.62+.38*Math.sin(i*2.5+patch.variation*7),off=patch.side*(edge-.02);a.push(point(q,off,'road'));b.push(point(q,off-patch.side*patch.width*jag,'road'))}
  pathPoly([...a,...b.reverse()],night?'#575549':rain?'#877964':'#9b8167');
  if(patch.shade){let q=sample(patch.d),at=(l,o)=>pr(q.x+q.tx*l+q.nx*o,q.y+.13,q.z+q.tz*l+q.nz*o);pathPoly([at(-patch.length*.52,patch.side*.3),at(-patch.length*.32,patch.side*2.35),at(patch.length*.48,patch.side*2.15),at(patch.length*.37,patch.side*.45)],night?'#272f35':'#434a4b');let x=at(-patch.length*.42,patch.side*1.45),y=at(patch.length*.5,patch.side*.9);if(x&&y){c.strokeStyle='#161f2470';c.lineWidth=Math.max(1,Math.min(2,x.k*.04));c.beginPath();c.moveTo(x.x,x.y);c.lineTo((x.x+y.x)/2+3,(x.y+y.y)/2);c.lineTo(y.x,y.y);c.stroke()}}
 }
 // Headlight footprint follows the road instead of a fixed screen-space glow.
 if(night||mist){c.save();c.globalCompositeOperation='screen';for(let d=state.d+(isAuto?2:5.5);d<Math.min(meta.distance,state.d+62);d+=3){
  const a=sample(d),b=sample(Math.min(meta.distance,d+3)),gap=d-state.d,fade=Math.max(0,1-gap/63),width=Math.min(realWorld.halfWidth(d),.8+gap*.085),off=state.lat*(1-gap/74);
  c.globalAlpha=fade*(night?.33:.12);pathPoly([point(a,off-width,'road'),point(a,off+width,'road'),point(b,off+width,'road'),point(b,off-width,'road')],'#f8e3aa')
 }c.restore()}
 // Irregular simulated road damage, projected on the mapped road surface.
 for(let defect of defectsIn(Math.max(0,state.d-45),Math.min(meta.distance,state.d+240),realWorld.isGhat)){
  function ring(scale){return defect.shape.map((n,i)=>{let a=i*PI/5,q=sample(defect.d+Math.cos(a)*defect.long*n*scale),off=defect.lat+Math.sin(a)*defect.wide*n*scale;return pr(q.x+q.nx*off,q.y+.14,q.z+q.nz*off)})}
  pathPoly(ring(1.03),'#6f6254');pathPoly(ring(.83),night?'#192a31':'#303637');if(rain)pathPoly(ring(.60),'#70898c');let a=ring(1.04),b=ring(1.45);for(let i of [0,3,6,8]){if(a[i]&&b[i]){c.beginPath();c.moveTo(a[i].x,a[i].y);c.lineTo(b[i].x,b[i].y);c.lineWidth=Math.max(.5,Math.min(2,a[i].k*.055));c.strokeStyle='#2a302e99';c.stroke()}}
 }
 // Ground-classified tropical vegetation and actual building footprints.
 const sprites=[];
 const roadOccluders=segments.filter(s=>s.depth<(renderScale<.72?190:320)).map(s=>{const w=realWorld.halfWidth(s.d);return {depth:s.depth,p:[point(s.a,-w,'road'),point(s.a,w,'road'),point(s.b,w,'road'),point(s.b,-w,'road')]}}).filter(s=>s.p.every(Boolean));
 function roadCovers(p){for(let s of roadOccluders){if(s.depth>p.depth-5)continue;let inside=false;for(let i=0,j=s.p.length-1;i<s.p.length;j=i++){let a=s.p[i],b=s.p[j];if((a.y>p.y)!=(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside}if(inside)return true}return false}
 let start=Math.max(0,Math.floor((state.d-((walking||Math.abs(pan)>.55)?500:24))/9)*9),end=Math.min(meta.distance,state.d+620);
 for(let t of realWorld.trees(state.d,renderScale<.72?520:730)){let o=pr(t.x,t.y,t.z);if(o&&o.depth>3&&o.depth<780&&Math.abs(o.x-W*.5)<W*1.3&&!roadCovers(o))sprites.push({type:'tree',p:o,h:t.h,kind:t.kind,scale:t.scale})}
 for(let d=start;d<end;d+=9){let p=sample(d),w=realWorld.halfWidth(d);for(let side of [-1,1]){
  if(realWorld.isGhat(d)&&Math.abs(d-state.d)<150){const rnd=seedRand(Math.floor(d)*39+side+154),off=side*(w+1.7+rnd()*1.2),x=p.x+p.nx*off,z=p.z+p.nz*off,j=pr(x,p.y-.15,z);
   if(j&&j.depth>3&&!roadCovers(j)){sprites.push({type:'bush',p:j,seed:Math.floor(d)+side,h:.65+rnd()*.95})}
  }
  const ed=realWorld.edge(d,side),p4=pr(p.x+p.nx*(w+.6)*side,p.y,p.z+p.nz*(w+.6)*side);
  if(p4&&p4.depth>3&&ed.rail){let next=sample(Math.min(end,d+9)),n4=pr(next.x+next.nx*(realWorld.halfWidth(d+9)+.6)*side,next.y,next.z+next.nz*(realWorld.halfWidth(d+9)+.6)*side);sprites.push({type:'rail',p:p4,other:n4,bridge:ed.bridge})}
  if(p4&&p4.depth>3&&ed.cut){let next=sample(Math.min(end,d+9)),height=Math.min(realWorld.isGhat(d)?13:7,Math.max(1.2,ed.slope*.75,ed.photoHeight||0));let a=pr(p.x+p.nx*(w+1.35)*side,p.y,p.z+p.nz*(w+1.35)*side),b=pr(next.x+next.nx*(realWorld.halfWidth(d+9)+1.35)*side,next.y,next.z+next.nz*(realWorld.halfWidth(d+9)+1.35)*side),c1=pr(next.x+next.nx*(realWorld.halfWidth(d+9)+2.4)*side,next.y+height,next.z+next.nz*(realWorld.halfWidth(d+9)+2.4)*side),e=pr(p.x+p.nx*(w+2.4)*side,p.y+height,p.z+p.nz*(w+2.4)*side);if(a&&b&&c1&&e){let ghat=realWorld.isGhat(d),shade=Math.floor(d/27)%4===2; if(ghat){
      const w0=w+18,w1=realWorld.halfWidth(d+9)+18,x0=p.x+p.nx*w0*side,z0=p.z+p.nz*w0*side,x1=next.x+next.nx*w1*side,z1=next.z+next.nz*w1*side;
      const r0=pr(x0,heightAt(x0,z0)+.06,z0),r1=pr(x1,heightAt(x1,z1)+.06,z1);
      if(r0&&r1)sprites.push({type:'cliff',p:{...p4,depth:p4.depth+.01},vertices:[e,c1,r1,r0],shade:false,ghat:true});
     }sprites.push({type:'cliff',p:p4,vertices:[a,b,c1,e],shade,ghat})}}
 }}
 for(let v of cachedRoadside(realWorld,sample,heightAt,meta.stops,state.d,meta.distance,160)){
  let jp=pr(v.x,v.y,v.z);if(jp&&jp.depth>1.2&&jp.depth<160&&!roadCovers(jp))sprites.push({type:'roadsideDetail',p:jp,detail:v});
 }
 for(let f of realWorld.near('buildings',state.d,670)){
  if(Math.abs(f[0]-state.d)>900)continue;let p=pr(f[1],heightAt(f[1],f[2]),f[2]);if(p&&p.depth>4&&p.depth<820&&p.x>-W*.55&&p.x<W*1.55)sprites.push({type:'mappedBuilding',p,f})
 }
 for(let i=0;i<meta.stops.length;i++){
  let s=meta.stops[i];if(Math.abs(s.d-state.d)>600)continue;
  let p=sample(s.d),j=pr(p.x+p.nx*7,p.y,p.z+p.nz*7);if(j&&j.depth>1)sprites.push({type:'stop',p:j,name:tr(s.name)});
   const st=CORRIDOR_STOPS.find(z=>z.id===s.id)||resolveStop(s.name),bp=sample(s.d+3.5),boardP=pr(bp.x+bp.nx*6.8,bp.y+2.05,bp.z+bp.nz*6.8);if(st&&boardP&&boardP.depth>1.8&&boardP.depth<190)sprites.push({type:'stationSign',p:boardP,st});
 }
 for(let f of realWorld.near('poi',state.d,300)){if(Math.abs(f[0]-state.d)>330||['town','village','hamlet','bus_stop'].includes(f[4]))continue;let p=pr(f[1],heightAt(f[1],f[2])+4.8,f[2]);if(p&&p.depth>15&&p.depth<220&&p.x>W*.13&&p.x<W*.87)sprites.push({type:'poi',p,name:f[3]})}
 if(wildlife.started&&!wildlife.done&&wildlife.at!==null){let q=sample(wildlife.at),p=pr(q.x+q.nx*wildlife.lat,q.y,q.z+q.nz*wildlife.lat);if(p&&p.depth>2)sprites.push({type:'elephant',p})}
 for(let s of scheduledPositions){if(Math.abs(s.d-state.d)>800||(state.passengerRiding&&s.id===passengerService))continue;let q=sample(s.d),lane=s.direction*lerp(laneCenterAt(s.d),realWorld.halfWidth(s.d)-.8,s.pull||0),p=pr(q.x+q.nx*lane,q.y,q.z+q.nz*lane);if(p&&p.depth>4)sprites.push({type:'scheduledBus',p,bus:s})}
 if(walking&&parked&&!state.passenger&&!state.walkOnly){const bq=playerSample(parked.d,parked.dir||1),pp=pr(bq.x+bq.nx*parked.lat,bq.y,bq.z+bq.nz*parked.lat);if(pp&&pp.depth>1.5){if(hasExpandedVehicle(parked.vehicle||state.vehicle))sprites.push({type:'expandedVehicle',p:pp,kind:parked.vehicle||state.vehicle,pose:bq,lat:parked.lat});else sprites.push({type:'scheduledBus',p:pp,bus:{operator:'KSRTC',name:tr('Parked vehicle'),type:'',direction:1}})}}
 traffic.forEach((t,i)=>{if(Math.abs(t.d-state.d)>500)return;let q=sample(t.d),p=pr(q.x+q.nx*t.lane,q.y,q.z+q.nz*t.lane);if(p&&p.depth>2)sprites.push({type:'traffic',p,index:i,front:t.direction===-1})});
 sprites.sort((a,b)=>b.p.depth-a.p.depth);
 function rr(x,y,w,h,r,col){if(w<=0||h<=0)return;c.beginPath();c.roundRect(x,y,w,h,Math.max(0,Math.min(r,w/2,h/2)));c.fillStyle=col;c.fill()}
 function ellipse(x,y,rx,ry,col){if(rx<=0||ry<=0)return;c.beginPath();c.ellipse(x,y,rx,ry,0,0,PI*2);c.fillStyle=col;c.fill()}
 function carSprite(o){let p=o.p,k=clamp(p.k,0,W/9),ww=k*(o.index===3?2.4:1.8),hh=k*(o.index===3?2.8:1.65);if(ww<2)return;
  ellipse(p.x,p.y+hh*.02,ww*.58,hh*.11,'#15261c70');rr(p.x-ww*.49,p.y-hh*.32,ww*.98,hh*.35,ww*.12,'#242d2c');
  const cols=['#d5d2bd','#306a7a','#dfb343','#b3b6aa','#b55742','#80947a'];rr(p.x-ww*.50,p.y-hh*.76,ww,hh*.58,ww*.08,cols[o.index%cols.length]);rr(p.x-ww*.37,p.y-hh*.98,ww*.74,hh*.35,ww*.06,'#223b45');
  rr(p.x-ww*.40,p.y-hh*.29,ww*.21,hh*.14,ww*.03,o.front?'#f6e2a1':'#d44335');rr(p.x+ww*.19,p.y-hh*.29,ww*.21,hh*.14,ww*.03,o.front?'#f6e2a1':'#d44335');
 }
 for(let o of sprites){let p=o.p;if(p.x<-W*.6||p.x>W*1.6||p.y<-H*.5||p.y>H*1.6)continue;let k=clamp(p.k,.02,W/10);
  if(o.type==='tree'){let h=o.h*k,tw=h*.68*o.scale;if(h<3)continue;ellipse(p.x+h*.08,p.y,tw*.43,h*.055,'#182d2244');let img=(realWorld.isGhat(state.d)&&o.kind<2?realWorld.photoTrees[o.kind]:realWorld.treeImages[o.kind]);if(img.complete&&img.naturalWidth){c.save();c.globalAlpha=night?.61:rain?.89:1;c.drawImage(img,p.x-tw*.5,p.y-h,tw,h);c.restore()}else{rr(p.x-tw*.045,p.y-h*.5,tw*.09,h*.5,1,'#695a3e');ellipse(p.x,p.y-h*.70,tw*.5,h*.29,'#405f34')}
  }else if(o.type==='bush'){let hh=o.h*k,ww=hh*1.35,img=realWorld.photoTrees[0];if(hh>2&&img.complete&&img.naturalWidth){c.save();c.globalAlpha=night?.62:1;c.drawImage(img,0,0,img.naturalWidth,img.naturalHeight*.64,p.x-ww*.5,p.y-hh*.85,ww,hh*.88);c.restore()}}
  else if(o.type==='roadsideDetail'){drawRoadsideSprite(c,p,o.detail,w)}
  else if(o.type==='rail'){let h=clamp(k*.85,1,H*.16),a=o.p,b=o.other;if(b){c.strokeStyle=o.bridge?'#c6c6bd':'#a9aca0';c.lineWidth=clamp(Math.min(a.k,b.k)*.17,1,12);c.beginPath();c.moveTo(a.x,a.y-h*.86);c.lineTo(b.x,b.y-b.k*.72);c.stroke()}rr(p.x-h*.09,p.y-h,h*.18,h,1,night?'#8b8c7a':'#b9b8a4')
  }else if(o.type==='cliff'){pathPoly(o.vertices,o.ghat?'#acb2a0':o.shade?'#796b56':'#88765c');if(o.ghat)texturePoly(o.vertices,o.shade?'rock':'foliage',clamp(k*.065,.09,.65),Math.floor(p.depth*2)%512,night?.64:.82);}
  else if(o.type==='mappedBuilding'){
   let f=o.f,ring=f[9],photo=realWorld.facadeFor(f),height=photo?.h||f[6],yy=heightAt(f[1],f[2]),roof=ring.map(q=>pr(q[0],yy+height,q[1])),base=ring.map(q=>pr(q[0],heightAt(q[0],q[1])-.2,q[1]));let faces=[];
   if(roof.every(q=>q)&&base.every(q=>q)){for(let j=0;j<ring.length;j++){let n=(j+1)%ring.length;faces.push({j,n,d:(base[j].depth+base[n].depth)/2})}faces.sort((a,b)=>b.d-a.d);
    let variant=Math.round(Math.abs(f[1]+f[2]))%4;
    for(let {j,n} of faces){let col=(night?['#747c73','#818275','#777e6b','#878773']:['#c8bea7','#d5ccb3','#bfc7b4','#cdb6a8'])[(variant+j%2)%4];pathPoly([base[j],base[n],roof[n],roof[j]],col);
     if(photo&&photo.edge===j){const mx=(ring[j][0]+ring[n][0])/2,mz=(ring[j][1]+ring[n][1])/2;if((cx-mx)*(mx-f[1])+(cz-mz)*(mz-f[2])>0){let quad=facadeQuad(f,photo,heightAt);if(quad)drawFacade(c,realWorld.facadeImage,photo.tile,quad.map(v=>pr(v[0],v[1],v[2])),night?.60:rain?.86:1)}}
     let a=base[j],b=base[n],r=roof[j],t=roof[n];let width=Math.hypot(a.x-b.x,a.y-b.y),nwin=Math.min(6,Math.max(1,Math.floor(width/18)));
     if(!(photo&&photo.edge===j)){const edgeLen=Math.hypot(ring[n][0]-ring[j][0],ring[n][1]-ring[j][1]);detailedFacade(c,a,b,r,t,w,variant,height,edgeLen)}
    }
    pathPoly(roof,['#955c48','#865e4a','#95877a','#a8a69a'][variant]);roofFinish(c,roof,w,variant);
   }
  }
  else if(o.type==='poi'){let font=clamp(k*.75,10,14);c.font='600 '+font+'px Arial';c.textAlign='center';let name=o.name.length>34?o.name.slice(0,32)+'…':o.name,ww=Math.min(W*.30,c.measureText(name).width+16);rr(p.x-ww*.5,p.y-font*1.3,ww,font*1.75,4,'#1b332be6');c.fillStyle='#e8f2cd';c.fillText(name,p.x,p.y,ww-9);}
  else if(o.type==='stop'){let ww=clamp(k*3.6,2,W*.35),h=k*2.8;rr(p.x-ww*.5,p.y-h,ww,hhSafe(h*.1),ww*.03,'#90523c');rr(p.x-ww*.44,p.y-h*.9,ww*.05,h*.90,0,'#9cabb0');rr(p.x+ww*.39,p.y-h*.9,ww*.05,h*.90,0,'#9cabb0');rr(p.x-ww*.49,p.y-h*1.20,ww,h*.20,ww*.04,'#173d2b');if(ww>34){c.fillStyle='#fff6d7';c.font='bold '+Math.max(9,ww*.105)+'px Anek';c.textAlign='center';c.fillText(getLanguage()==='ml'?o.name:o.name.toUpperCase(),p.x,p.y-h*1.06,ww*.92)}}
  else if(o.type==='stationSign'){
     const ww=Math.min(p.k*3.45,W*Math.max(.88,pv.zoom*.88)),hh=ww*585/900;if(ww>6){
      const canvas=stationBoard(o.st,timetableDb,getLanguage(),timetableError),stem=Math.min(k*1.25,H*.4);
      rr(p.x-ww*.38,p.y+hh*.45,Math.max(1,ww*.035),stem,1,'#263a2d');rr(p.x+ww*.34,p.y+hh*.45,Math.max(1,ww*.035),stem,1,'#263a2d');
      rr(p.x-ww*.5-2,p.y-hh*.5-2,ww+4,hh+4,3,'#25372e');c.drawImage(canvas,p.x-ww*.5,p.y-hh*.5,ww,hh);
     }
   }else if(o.type==='house'){let ww=clamp(k*7,3,W*.7),h=k*3.3;rr(p.x-ww/2,p.y-h,ww,h,0,['#d3c6a0','#c8c8ad','#d6d2bd','#adbda6'][o.variant%4]);pathPoly([{x:p.x-ww*.6,y:p.y-h},{x:p.x,y:p.y-h*1.6},{x:p.x+ww*.6,y:p.y-h}],'#8f5c45');rr(p.x-ww*.32,p.y-h*.73,ww*.19,h*.3,1,'#416055');rr(p.x+ww*.13,p.y-h*.73,ww*.19,h*.3,1,'#416055');rr(p.x-ww*.08,p.y-h*.66,ww*.16,h*.66,1,'#4b5346')}
  else if(o.type==='expandedVehicle'){drawExpandedVehicle(c,o.kind,o.pose,o.lat,pr,{x:cx,y:cy,z:cz},w)}
  else if(o.type==='scheduledBus'){const v=o.bus,bw=k*2.55,bh=k*3.5;if(bw<2)continue;let x=p.x,y=p.y,col=v.operator==='TNSTC'?'#438450':v.operator==='PRIVATE'?'#397c8a':'#b74032';ellipse(x,y,bw*.59,bh*.10,'#16231d70');rr(x-bw*.5,y-bh,bw,bh,bw*.05,col);rr(x-bw*.46,y-bh*.95,bw*.92,bh*.48,bw*.045,'#e5dfbe');rr(x-bw*.40,y-bh*.88,bw*.80,bh*.32,2,'#244754');rr(x-bw*.46,y-bh*.28,bw*.92,bh*.08,0,'#c7d18f');for(let s of [-1,1]){rr(x+s*bw*.36-bw*.08,y-bh*.16,bw*.16,bh*.11,1,v.direction<0?'#fff1b8':'#e65744');rr(x+s*bw*.36-bw*.10,y-bh*.04,bw*.20,bh*.12,1,'#202721')}
    if(bw>19){const label=scheduleLabel(v);c.font='bold '+Math.min(13,Math.max(9,bw*.12))+'px Anek';const tw=Math.min(W*.65,c.measureText(label).width+10);rr(x-tw*.5,y-bh-17,tw,15,4,'#173d2bd9');c.fillStyle='#f8efd4';c.textAlign='center';c.fillText(label,x,y-bh-5,tw-6)}
  }else if(o.type==='elephant'){
   let h=3.0*k,w=4.8*k;ellipse(p.x,p.y,w*.48,h*.08,'#17201d55');
   ellipse(p.x-w*.12,p.y-h*.60,w*.34,h*.39,'#72776c');
   for(let i of [-1,1]){rr(p.x-w*.24+i*w*.08,p.y-h*.42,w*.075,h*.44,3,'#5a6259');rr(p.x+w*.13+i*w*.068,p.y-h*.40,w*.075,h*.42,3,'#646c62')}
   ellipse(p.x+w*.21,p.y-h*.69,w*.16,h*.23,'#777f73');
   ellipse(p.x+w*.10,p.y-h*.62,w*.105,h*.19,'#91948a');
   c.beginPath();c.moveTo(p.x+w*.34,p.y-h*.65);c.quadraticCurveTo(p.x+w*.33,p.y-h*.16,p.x+w*.45,p.y-h*.22);c.strokeStyle='#717b71';c.lineWidth=Math.max(2,k*.27);c.lineCap='round';c.stroke();
   ellipse(p.x+w*.28,p.y-h*.74,Math.max(1,k*.045),Math.max(1,k*.045),'#171c1b');
  }else carSprite(o);
 }
 function hhSafe(v){return Math.max(1,v)}
 // Detailed rear bus sprite in chase/scenic views; draw at world-projected position.
 if(!driver&&!walking&&expanded)drawExpandedVehicle(c,state.vehicle,q,state.lat,pr,{x:cx,y:cy,z:cz},w);
 if(!driver&&!walking&&!expanded){const center=pr(q.x+q.nx*state.lat,q.y,q.z+q.nz*state.lat);if(center){
  const maxWidth=Math.min(W*(portrait?.26:.23),H*.29)*clamp(pv.zoom,.65,2.6),minWidth=Math.min(maxWidth,W*(portrait?.20:.10)*clamp(pv.zoom,.65,2.6));
  const bw=clamp(center.k*(isAuto?1.62:3.05),minWidth*(isAuto?.74:1),maxWidth*(isAuto?.83:1)),bh=bw*(isAuto?1.49:1.25),px=center.x,py=clamp(center.y-Math.tan(pv.tilt)*focal,portrait?H*.58:H*.43,portrait?H*.69:H*.76)+Math.tan(pv.tilt)*focal;
  ellipse(px,py+bh*.04,bw*.68,bh*.12,'#11201990');
  if(isAuto){
   rr(px-bw*.5,py-bh,bw,bh*.76,bw*.12,'#252b28');
   rr(px-bw*.49,py-bh*.59,bw*.98,bh*.47,bw*.07,'#e4b92d');
   rr(px-bw*.43,py-bh*.87,bw*.86,bh*.33,bw*.06,'#544d3e');
   rr(px-bw*.32,py-bh*.80,bw*.64,bh*.21,bw*.04,'#263b42');
   rr(px-bw*.46,py-bh*.98,bw*.92,bh*.12,bw*.06,'#343733');
   rr(px-bw*.45,py-bh*.13,bw*.90,bh*.075,2,'#6e7873');
   for(let side of [-1,1]){rr(px+side*bw*.34-bw*.10,py-bh*.03,bw*.20,bh*.12,3,'#171e1d');rr(px+side*bw*.34-bw*.06,py-bh*.29,bw*.12,bh*.07,2,'#e54032')}
   c.fillStyle='#263329';c.textAlign='center';c.font='bold '+Math.max(8,bw*.10)+'px Arial';c.fillText('AUTO',px,py-bh*.34,bw*.83);
  }else if(Math.abs(pan)>.40){
    // Orbit-camera front and side depiction in the compatibility renderer, aligned with the bus.
    const ang=Math.abs(pan),front=ang>PI/2,sign=pan>0?1:-1,fw=bw*Math.max(.24,Math.abs(Math.cos(pan))),sw=bw*1.85*Math.abs(Math.sin(pan)),x=px-sign*sw*.28,y=py,top=y-bh*1.10;
    const edge=x+sign*fw*.5,far=edge+sign*sw,farY=y-bh*.11;
    pathPoly([{x:edge,y:top},{x:far,y:top-bh*.20},{x:far,y:farY},{x:edge,y:y}],night?'#993a34':'#b7382e');
    pathPoly([{x:edge,y:top+bh*.13},{x:far,y:top-bh*.03},{x:far,y:farY-bh*.32},{x:edge,y:y-bh*.35}],'#ece0c5');
    for(let j=0;j<7;j++){let a=(j+.09)/7,b=(j+.87)/7;pathPoly([{x:lerp(edge,far,a),y:lerp(top+bh*.20,top+bh*.01,a)},{x:lerp(edge,far,b),y:lerp(top+bh*.20,top+bh*.01,b)},{x:lerp(edge,far,b),y:lerp(y-bh*.59,farY-bh*.55,b)},{x:lerp(edge,far,a),y:lerp(y-bh*.59,farY-bh*.55,a)}],'#274c55')}
    pathPoly([{x:x-fw*.5,y:top},{x:x+fw*.5,y:top},{x:far,y:top-bh*.20},{x:far-sign*fw*.68,y:top-bh*.20}],'#e5decd');
    for(let j of [.19,.76]){let wx=lerp(edge,far,j),wy=lerp(y,farY,j);ellipse(wx,wy-bh*.015,bw*.115,bh*.13,'#18231f');ellipse(wx,wy-bh*.015,bw*.067,bh*.072,'#84918a')}
    rr(x-fw*.5,top,fw,bh*1.10,Math.min(8,fw*.06),'#bd4034');rr(x-fw*.46,top+bh*.08,fw*.92,bh*.57,2,'#e4d8bc');rr(x-fw*.40,top+bh*.17,fw*.80,bh*.37,2,'#213e49');rr(x-fw*.012,top+bh*.17,fw*.024,bh*.37,0,'#a8b8b1');rr(x-fw*.46,y-bh*.29,fw*.92,bh*.05,1,'#3b8b50');
    for(let a of [-1,1]){rr(x+a*fw*.34-fw*.08,y-bh*.20,fw*.16,bh*.10,2,front?'#fff5cc':'#f14c36');rr(x+a*fw*.37-fw*.08,y-bh*.035,fw*.16,bh*.10,2,'#1b2520')}
    rr(x-fw*.45,y-bh*.045,fw*.90,bh*.045,1,'#899692');
    if(fw>25){c.fillStyle='#fff7db';c.font='bold '+Math.max(8,fw*.12)+'px Anek';c.textAlign='center';c.fillText('ATTAPPADI',x,y-bh*.32,fw*.88)}
  }else{
  // slight perspective body side, bus roof, rear windows and original red/cream livery
  const lip=clamp(state.latV*.033,-.19,.19)*bw;
  const roofTop=py-bh*(overhead?1.64:1.50),roofNear=py-bh*.83;
  pathPoly([{x:px-bw*.50,y:roofNear},{x:px+bw*.50,y:roofNear},{x:px+bw*.30+lip,y:roofTop},{x:px-bw*.30+lip,y:roofTop}],night?'#8d978d':dawn?'#f4dfb0':'#e2dfc7');
  for(let i=0;i<5;i++){let n=i/6,yy=lerp(roofTop,roofNear,n),half=lerp(bw*.30,bw*.48,n);c.strokeStyle='#909b944d';c.lineWidth=Math.max(.7,bw*.012);c.beginPath();c.moveTo(px-half+lip*(1-n),yy);c.lineTo(px+half+lip*(1-n),yy);c.stroke();}
  pathPoly([{x:px+bw*.50,y:roofNear},{x:px+bw*.30+lip,y:roofTop},{x:px+bw*.30+lip,y:roofTop+bh*.54},{x:px+bw*.50,y:py-bh*.05}],'#9c302b');
  for(let i=0;i<4;i++){let n=i/5,x=lerp(px+bw*.31+lip,px+bw*.49,n),y=lerp(roofTop+bh*.11,roofNear+bh*.12,n);rr(x-bw*.018,y,bw*.045,bh*.24,1,'#254a54')}

  rr(px-bw*.51,py-bh*.83,bw*1.02,bh*.80,bw*.045,night?'#97463f':'#b73d34');
  rr(px-bw*.48,py-bh*.82,bw*.96,bh*.52,bw*.035,'#e2d8be');
  rr(px-bw*.42,py-bh*.76,bw*.84,bh*.34,bw*.035,'#264b54');
  rr(px-bw*.012,py-bh*.76,bw*.024,bh*.34,0,'#c7c5af');
  pathPoly([{x:px-bw*.42,y:py-bh*.76},{x:px+bw*.12,y:py-bh*.76},{x:px-bw*.20,y:py-bh*.42},{x:px-bw*.42,y:py-bh*.42}],'#97b7b833');
  rr(px-bw*.49,py-bh*.31,bw*.98,bh*.055,0,'#448a53');rr(px-bw*.49,py-bh*.25,bw*.98,bh*.035,0,'#e5c457');rr(px-bw*.47,py-bh*.05,bw*.94,bh*.065,2,'#8e9e95');
  for(let side of [-1,1]){rr(px+side*bw*.37-bw*.075,py-bh*.21,bw*.15,bh*.12,2,night?'#ff5841':'#ea6846');rr(px+side*bw*.35-bw*.115,py-bh*.02,bw*.23,bh*.11,2,'#242c2b')}
  rr(px-bw*.23,py-bh*.14,bw*.46,bh*.06,2,'#d99f46');
  c.fillStyle='#fff1cf';c.textAlign='center';c.font='bold '+Math.max(10,bw*.10)+'px Arial';c.fillText('ATTAPPADI',px,py-bh*.34,bw*.94);
  c.fillStyle='#263329';c.font='bold '+Math.max(6,bw*.045)+'px Arial';c.fillText('KL 50 · BUS 01',px,py-bh*.095,bw*.44);
  for(let i=0;i<4;i++)rr(px-bw*.22,py-bh*.21+i*bh*.018,bw*.44,bh*.008,1,'#4b302d');
  for(let i=0;i<5;i++){let yy=py-bh*(.99-.02*i);rr(px-bw*.36,yy,bw*.72,bh*.007,1,'#9aa6a3')}
  }
 }}
 else if(driver&&Math.abs(pan)<.9&&Math.abs(pv.tilt)<.42){const g=c.createLinearGradient(0,H*.82,0,H);g.addColorStop(0,'#2e3d38');g.addColorStop(1,'#101c18');c.fillStyle=g;c.beginPath();c.moveTo(0,H*.92);c.lineTo(W*.16,H*.80);c.lineTo(W*.84,H*.80);c.lineTo(W,H*.92);c.lineTo(W,H);c.lineTo(0,H);c.fill();}
 if(walkAvatar){const posX=q.x+q.nx*state.lat,posZ=q.z+q.nz*state.lat,y=walkGround(q,state.lat);drawWalker(c,pr(posX,y,posZ),pr(posX,y+1.72,posZ),walkPhase,walkSpeed,walkFacing-walkAngle)}
 if(mist||rain){let haze=c.createLinearGradient(0,H*.26,0,H*.84);haze.addColorStop(0,mist?'#e0ebe265':'#b7cbd720');haze.addColorStop(.45,mist?'#dce9df65':'#b7cbd744');haze.addColorStop(1,'#dce9df00');c.fillStyle=haze;c.fillRect(0,0,W,H)}
 if(rain){const rnd=seedRand(870);c.strokeStyle='#e3effe55';c.lineWidth=1.2;for(let i=0;i<(renderScale<.72?55:90);i++){let x=(rnd()*W+state.elapsed*24)%W,y=(rnd()*H+state.elapsed*H*.86)%H;c.beginPath();c.moveTo(x,y);c.lineTo(x+5,y+20+rnd()*15);c.stroke()}}
 if(night){let light=c.createRadialGradient(W*.5,H*.69,0,W*.5,H*.69,H*.46);light.addColorStop(0,'#fff8bf15');light.addColorStop(1,'#00000075');c.fillStyle=light;c.fillRect(0,0,W,H)}
 canvasGrade(c,W,H,w);sharedDrive?.drawFallback(c,pr);
}

async function loadPacked(names){
 const parts=await Promise.all(names.map(async n=>{const res=await fetch('./assets/'+n);if(!res.ok)throw new Error('Map data could not load: '+n);return res.arrayBuffer()}));
 const stream=new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'));
 return await new Response(stream).arrayBuffer();
}
function restoreTerrain(buf,meta){
 const h=new Int16Array(buf);
 for(let z=1;z<meta.nz;z++)for(let x=0;x<meta.nx;x++){const i=z*meta.nx+x;h[i]+=h[i-meta.nx]}
 for(let z=0;z<meta.nz;z++)for(let x=1;x<meta.nx;x++){const i=z*meta.nx+x;h[i]+=h[i-1]}
 return h;
}
async function init(){
 captureStatic();restoreLanguage();applyStatic();
 try{
  const [g,r,t,c,b,p]=await Promise.all([fetch('./assets/geo.json?v=10'),fetch('./assets/route.f32'),loadPacked(['terrain-part-0.bin','terrain-part-1.bin','terrain-part-2.bin','terrain-part-3.bin']),loadPacked(['cover.u8.gz']),loadPacked(['scene-part-0.bin','scene-part-1.bin','scene-part-2.bin']),fetch('./assets/mapillary-facades.json').then(r=>r.ok?r.json():[]).catch(()=>[])]);
  if(!g.ok||!r.ok)throw new Error('Map files could not load.');
  meta=await g.json();route=new Float32Array(await r.arrayBuffer());terrain=restoreTerrain(t,meta);landCover=new Uint8Array(c);realData=JSON.parse(new TextDecoder().decode(b));
  let extra=[];try{const response=await fetch('./assets/additional-poi.json?v=13');if(response.ok)extra=await response.json()}catch{}
  allPlaces=makePlaces([...realData.poi,...(Array.isArray(extra)?extra:[])].filter(p=>p[0]<=meta.distance),CORRIDOR_STOPS,sample);
  if(route.length!==meta.routeCount*4||terrain.length!==meta.nx*meta.nz||landCover.length!==terrain.length)throw new Error('Map data is incomplete.');
  realWorld=makeRealWorld({THREE,meta,cover:landCover,real:realData,sample,heightAt,curvature,seedRand,instanced,photos:p});$('loadText').textContent=tr('Preparing the mapped landmarks and scenery…');
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:innerWidth>700,powerPreference:'high-performance'});}catch(e){console.info('WebGL unavailable: enabling Canvas graphics mode');fallback=true;let replacement=document.createElement('canvas');replacement.id='view';replacement.setAttribute('aria-label','Driving environment, compatible graphics mode');canvas.replaceWith(replacement);canvas=replacement;canvasCtx=canvas.getContext('2d');if(!canvasCtx)throw new Error('Canvas graphics are unavailable.');}
  if(!fallback){
   renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.setClearColor('#9fc7d5');
   scene=new THREE.Scene();scene.fog=new THREE.Fog('#c8d9cc',150,3300);camera=new THREE.PerspectiveCamera(60,1,.2,7000);
   worldLight=new THREE.HemisphereLight('#deeff7','#506442',1.1);scene.add(worldLight);sun=new THREE.DirectionalLight('#fff0ce',1.55);scene.add(sun);scene.add(sun.target);
   makeMaterials();nativeMaterials(mats,renderer);sky=createSky();walker=makeWalker(THREE);walker.group.visible=false;scene.add(walker.group);bus=new THREE.Group();busModel=batchStaticModel(makeBus());autoModel=batchStaticModel(makeAuto());autoModel.visible=false;carModel=makeExpandedVehicle(THREE,'car');truckModel=makeExpandedVehicle(THREE,'truck');carModel.visible=truckModel.visible=false;bus.add(busModel,autoModel,carModel,truckModel);scene.add(bus);
   for(let i=0;i<2;i++){let light=new THREE.SpotLight('#ffefc0',170,82,.34,.65,1.1);light.visible=false;scene.add(light,light.target);headlights.push(light)}
   busShadow=new THREE.Mesh(new THREE.PlaneGeometry(3.1,11.4),mats.shadow);busShadow.rotation.x=-PI/2;scene.add(busShadow);
   meta.stops.forEach((s,i)=>{stopMeshes.push(makeShelter(s,i))});
   makeRain();elephant=batchStaticModel(makeElephant());scene.add(elephant);
  }else{document.querySelector('.version').textContent='COMPATIBLE · V15';document.querySelector('.game-credit').classList.add('compatible');}
  makeTraffic();setWeather('day');renderScale=fallback?.78:1;resize();bind();menu();
  sharedDrive=installGamePresence({THREE,scene,sample,getState:()=>state,getDistance:()=>meta.distance,getHeading:()=>state.walking?walkAngle:(state.dir<0?PI:0),isFallback:()=>fallback,tr,onOpen:()=>{socialReturn=state.mode;if(state.mode==='play'){state.mode='paused';clearControls();simAccumulator=0}show('worldSocial',true)},onClose:()=>{show('worldSocial',false);if(socialReturn==='play'){state.mode='play';simAccumulator=0}}});
  const requestedMap=selection.action==='map';if(requestedMap)selection.action=modeDefaults(selection.mode);syncModeUI();show('load',false);if(requestedMap)openExploreMap(true);requestAnimationFrame(loop);fetchTimetable();setInterval(fetchTimetable,120000);document.fonts?.ready?.then(()=>{resetStationBoards();refreshWorldBoards(0,true)});
  window.addEventListener('webglcontextlost',e=>{e.preventDefault();state.mode='error';show('error',true);$('errorText').textContent=tr('The 3D graphics context was lost. Reload to continue.')})
 }catch(e){console.error(e);state.mode='error';show('load',false);show('error',true);$('errorText').textContent='This browser needs WebGL and access to the game assets. '+e.message}
}
init();
