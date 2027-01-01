import * as THREE from './assets/three.module.min.js';
import {makeRealWorld} from './real-world.js?v=5';
import {facadeQuad,drawFacade} from './photo-landmarks.js?v=5';
import {wheelGesture,wheelInput,wheelAngle,ease,chooseQuality} from './steering-input.js';
let realWorld,realData,landCover; const lineCache=new WeakMap();const clouds=new Image(),groundDetail=new Image();clouds.src='./assets/clouds.webp';groundDetail.src='./assets/terrain-detail.jpg';
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t, fmt=v=>String(Math.round(v)).padStart(2,'0');
const V=THREE.Vector3, M=THREE.Matrix4; const PI=Math.PI;
let canvas=$('view'),fallback=false,canvasCtx=null;
const state={mode:'loading',scenario:null,d:0,v:0,lat:1.75,steer:0,latV:0,gear:1,elapsed:0,condition:100,score:0,pax:6,served:0,missed:0,next:0,boarding:0,collision:0,camera:0,weather:'day',assist:true,cruise:false,sound:true,stops:[],overspeed:0};
let meta,route,terrain,renderer,scene,camera,clock,bus,busShadow,sky,worldLight,sun,roadChunks=new Map(),landChunks=new Map(),traffic=[],stopMeshes=[],lastEnv=0,lastHUD=0,selected='town',eventTimer=0,lastFrame=0,ctx;
const controls={accel:false,brake:false,left:false,right:false};
const keyMap={w:'accel',arrowup:'accel',s:'brake',arrowdown:'brake',a:'left',arrowleft:'left',d:'right',arrowright:'right'};
let pointerMap=new Map(),wheelPointer=null,wheelPos=null,wheelRaw=0,wheelTarget=0,lastWheelReading=null;
let renderScale=1,qualityMode='auto',avgFrame=1/60,lastQualityCheck=0,simAccumulator=0,frameSamples=0,renderedFrame=0;
const routeColor='#b9ea60', seedRand=(seed)=>()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
function notify(msg,seconds=2.5){$('notification').textContent=msg;$('notification').classList.add('show');eventTimer=seconds}
function show(id,on=true){$(id).classList.toggle('hidden',!on)}
function sample(d){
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
 return {x,y,z,tx,tz,nx:tz,nz:-tx,yaw:Math.atan2(tx,tz),slope};
}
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
  paint:mat('#942d27'),cream:mat('#ddd6b6'),glass:mat('#193b47',{roughness:.27,metalness:.12}),glassFront:mat('#1e3b42',{roughness:.21}),rubber:mat('#171d1d'),metal:mat('#adb7aa',{metalness:.5}),dark:mat('#24322c'),yellow:mat('#f2c24d'),light:mat('#ffefc5',{emissive:'#ffdf8f',emissiveIntensity:.35}),tail:mat('#e5412d',{emissive:'#ba3419',emissiveIntensity:.4}),white:mat('#d7dfd6'),trunk:mat('#635440'),leaf:mat('#326b36'),leaf2:mat('#497d36'),rail:mat('#9eaea0',{metalness:.25}),post:mat('#b8c5b2'),stop:mat('#dccb9d'),roof:mat('#9b5440'),concrete:mat('#b4b5a2'),roadMark:mat('#efdfb7'),shadow:new THREE.MeshBasicMaterial({color:'#0e2018',transparent:true,opacity:.32,depthWrite:false})});
}
function textureText(txt,sub='',bg='#173727',fg='#fff6ce'){
 const c=document.createElement('canvas');c.width=512;c.height=sub?220:128;const d=c.getContext('2d');d.fillStyle=bg;d.fillRect(0,0,c.width,c.height);d.strokeStyle='#a6c790';d.lineWidth=6;d.strokeRect(5,5,c.width-10,c.height-10);d.textAlign='center';d.textBaseline='middle';d.fillStyle=fg;let size=62;do{d.font='bold '+size+'px Arial';if(d.measureText(txt).width<480)break;size-=2}while(size>22);d.fillText(txt,256,sub?83:64);if(sub){d.font='bold 42px Arial';d.fillText(sub,256,160)}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function makeBus(){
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
 const signMat=new THREE.MeshBasicMaterial({map:textureText('ATTAPPADI')});box(2.15,.27,.075,signMat,g,0,3.02,5.27);
 const rearMat=new THREE.MeshBasicMaterial({map:textureText('KSRTC-STYLE')});box(1.78,.24,.055,rearMat,g,0,3.01,-5.27);
 const plate=new THREE.MeshBasicMaterial({map:textureText('KL 50 · BUS 01','', '#dfa844','#18271a')});box(.86,.20,.05,plate,g,0,.81,-5.36);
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
 return g;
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
 const cfg={day:['#81b9de','#d7e7d5','#c8d9cc',1.55,1.1,3300],rain:['#77888d','#b3c5bb','#a4b6b2',.65,.85,1470],night:['#0c1a34','#263c48','#1d2936',.23,.44,1400]}[w];
 sky.material.uniforms.top.value.set(cfg[0]);sky.material.uniforms.bottom.value.set(cfg[1]);scene.fog.color.set(cfg[2]);scene.fog.near=160;scene.fog.far=cfg[5];sun.intensity=cfg[3];worldLight.intensity=cfg[4];if(rainMesh)rainMesh.visible=w==='rain';
}
let rainMesh,rainArray;
function makeRain(){
 rainArray=new Float32Array(800*6);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(rainArray,3));rainMesh=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#cddfdf',transparent:true,opacity:.35}));rainMesh.frustumCulled=false;scene.add(rainMesh);rainMesh.visible=false;
}
function rainUpdate(){
 if(fallback||!rainMesh.visible)return;
 for(let i=0;i<800;i++){let j=i*6,x=(Math.random()-.5)*100+bus.position.x,z=(Math.random()-.5)*100+bus.position.z,y=bus.position.y+Math.random()*45;
 rainArray.set([x,y,z,x+.3,y-1.7,z+.22],j)}rainMesh.geometry.attributes.position.needsUpdate=true;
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
 let col=['#557044','#69764c','#8d795f','#aa9577','#4a4c4a','#444746','#4a4c4a','#aa9577','#8d795f','#69764c','#557044'];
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
function buildRoadChunk(idx){
 const start=idx*360,end=Math.min(meta.distance,start+360);let ds=[];
 for(let d=start;d<end;d+=5)ds.push(d);ds.push(end);
 const g=new THREE.Group();realWorld.renderChunk(idx,g,mats);g.add(roadStrip(ds));g.add(markings(ds));scene.add(g);return g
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
  const q=sample(t.d);t.mesh.position.set(q.x+q.nx*t.lane,q.y+.1,q.z+q.nz*t.lane);t.mesh.rotation.y=q.yaw+(t.direction===-1?PI:0);
  t.mesh.visible=Math.abs(t.d-state.d)<1050;
  if(state.mode==='play'&&state.collision<=0&&Math.abs(t.d-state.d)<(t.direction===1?7.5:7.1)&&Math.abs(t.lane-state.lat)<2.0&&Math.abs(state.v)>1){
   state.condition=Math.max(10,state.condition-10);state.score=Math.max(0,state.score-35);state.v*=.3;state.lat=1.75;state.collision=2.7;notify('⚠ Traffic contact · drive safely');playBeep(150)
  }
 }
}
function roadLimit(d){const k=Math.max(Math.abs(curvature(d)),Math.abs(curvature(d+22)));return k>.025?20:k>.014?30:k>.006?40:55;}
let camPosition=new V(),camTarget=new V(),frameDelta=1/60;
function setBusPose(q,instant=false){
 if(fallback){show('cockpit',state.camera===1);return}
 const pos=new V(q.x+q.nx*state.lat,q.y+.11,q.z+q.nz*state.lat);bus.position.copy(pos);
 bus.rotation.set(0,q.yaw+clamp(state.latV*.05,-.19,.19),0);bus.rotation.x=-Math.atan(q.slope)*.6;bus.rotation.z=-clamp(state.steer*.04,-.04,.04);
 busShadow.position.set(pos.x,q.y+.145,pos.z);busShadow.rotation.y=q.yaw;
 const front=new V(q.tx,0,q.tz),side=new V(q.nx,0,q.nz);
 let desired,target;
 if(state.camera===1){desired=pos.clone().addScaledVector(front,4.95).add(new V(0,2.64,0));target=desired.clone().addScaledVector(front,110).add(new V(0,q.slope*20,0));bus.visible=false;show('cockpit',true)}
 else if(state.camera===2){desired=pos.clone().addScaledVector(front,-24).addScaledVector(side,-14).add(new V(0,26,0));target=pos.clone().addScaledVector(front,20).add(new V(0,2,0));bus.visible=true;show('cockpit',false)}
 else{
  // Portrait screens need extra room behind the bus: keep the rear wheels and roof in frame.
  const portrait=(canvas.clientWidth||innerWidth)<(canvas.clientHeight||innerHeight);
  const back=portrait?22:19,up=portrait?9:7.9,look=portrait?5:8;
  desired=pos.clone().addScaledVector(front,-back).addScaledVector(side,portrait?-.6:-1.2).add(new V(0,up,0));
  target=pos.clone().addScaledVector(front,look).add(new V(0,1.4,0));bus.visible=true;show('cockpit',false)
 }
 if(instant||!camPosition.length()){camPosition.copy(desired);camTarget.copy(target)}
 else{camPosition.lerp(desired,1-Math.exp(-frameDelta*9));camTarget.lerp(target,1-Math.exp(-frameDelta*8))}
 camera.position.copy(camPosition);camera.lookAt(camTarget);
 sky.position.copy(camera.position);sun.position.set(pos.x-100, pos.y+140,pos.z-60);sun.target.position.copy(pos);
}
function boardable(){
 const s=state.stops[state.next];return !!s && Math.abs(s.d-state.d)<30 && Math.abs(state.v)<.8 && state.lat>-.1 && state.boarding===0;
}
function startBoard(){
 if(state.mode!=='play'||!boardable())return;
 state.boarding=2.7;state.v=0;state.cruise=false;$('cruise').textContent='CRUISE OFF';$('cruise').classList.remove('active');$('board').disabled=true;notify('Doors open · boarding passengers',2.6);playBeep(380)
}
function finishBoard(){
 const s=state.stops[state.next];if(!s)return;
 const final=state.next===state.stops.length-1;let on=final?0:3+(state.next*2)%8,off=final?state.pax:Math.min(state.pax,1+(state.next%3));
 state.pax=clamp(state.pax+on-off,0,46);state.score+=100+on*4;state.served++;state.next++;$('board').disabled=false;show('stopPrompt',false);notify(final?'Destination reached!':on+' passengers boarded',2.5);playBeep(520);
 if(final&&state.d>=state.scenario.end-35)finish();
}
function physics(dt){
 if(state.mode!=='play')return;
 state.elapsed+=dt;state.collision=Math.max(0,state.collision-dt);
 if(state.boarding>0){state.boarding-=dt;state.v=0;if(state.boarding<=0){state.boarding=0;finishBoard()}return}
 const q=sample(state.d),limit=roadLimit(state.d),speed=Math.abs(state.v)*3.6;
 const throttle=(controls.accel||state.cruise)?1:0,braking=controls.brake?1:0;
 const gear=state.gear,friction=state.weather==='rain'?.72:1,maxSpeed=gear===-1?5:23;
 let accel=gear*throttle*(1.72*Math.max(.18,1-Math.abs(state.v)/maxSpeed))-q.slope*4.1;
 if(gear===0)accel=-q.slope*3.0;
 if(state.cruise&&speed>limit-4)accel-=1.2;
 if(braking){accel-=Math.sign(state.v||gear||1)*4.5*friction;if(state.cruise){state.cruise=false;$('cruise').classList.remove('active');$('cruise').textContent='CRUISE OFF'}}
 const prev=state.v;let drag=(.12+.016*Math.abs(state.v))*Math.sign(state.v);
 state.v=clamp(state.v+(accel-drag)*dt,-5,23);
 if((!throttle||braking)&&prev*state.v<0)state.v=0;
 if(gear>0&&state.v<-.3)state.v=-.3;if(gear<0&&state.v>.3)state.v=.3;
 if(Math.abs(state.v)<.055&&!throttle)state.v=0;if(gear===1&&!throttle&&Math.abs(prev)<.02)state.v=0;
 let digital=(controls.left?1:0)-(controls.right?1:0);
 let input=wheelPointer!==null?wheelTarget:digital;
 state.steer=ease(state.steer,input,dt,wheelPointer!==null?15:7.5);
 let k=curvature(state.d);
 // Assisted or manual lateral lane dynamics, based on curve and speed; steering remains under player control.
 const targetSteer=state.steer*Math.abs(state.v)*.22*(state.gear===-1?-1:1);
 let curveDrift=clamp(k*state.v*state.v*.032,-1.5,1.5);
 const laneCenter=Math.min(1.75,realWorld.halfWidth(state.d)*.5);const center=state.assist&&Math.abs(input)<.018?(laneCenter-state.lat)*.70:0;
 state.latV=ease(state.latV,targetSteer - curveDrift*(state.assist?.38:1)+center,dt,4.8);
 if(Math.abs(state.v)>.3)state.lat+=state.latV*dt;
 // soft guardrail / shoulder contact, no teleporting across the route
 if(Math.abs(state.lat)>realWorld.halfWidth(state.d)-.35){state.v*=Math.pow(.82,dt*6);if(state.collision<=0&&Math.abs(state.v)>2){state.condition=Math.max(10,state.condition-4);state.score=Math.max(0,state.score-8);state.collision=1.6;notify('Road edge · slow and steer back')}}
 state.lat=clamp(state.lat,-realWorld.halfWidth(state.d)-.55,realWorld.halfWidth(state.d)+.55);
 state.d=clamp(state.d+state.v*dt,Math.max(0,state.scenario.start-40),Math.min(meta.distance,state.scenario.end+38));
 if(speed>limit+6){state.overspeed+=dt;if(state.overspeed>=1.9){state.score=Math.max(0,state.score-2);state.overspeed=0;notify('Slow down · '+limit+' km/h limit',1.0)}}else{state.overspeed=Math.max(0,state.overspeed-dt)}
 let s=state.stops[state.next];if(s&&state.d>s.d+36){
  // Once a stop is overshot, count the miss and continue.
  state.missed++;state.score=Math.max(0,state.score-45);state.next++;notify('Missed stop: '+s.name+' · −45');
 }
 if(state.d>=state.scenario.end+25||state.d>=meta.distance-1||(state.next>=state.stops.length&&state.d>=state.scenario.end-2)){finish()}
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
 if(full)line(pts,'#b8e969',3);else{let dd=clamp(state.d,start,end);let inpts=[];for(let i=0;i<=80;i++)inpts.push(sample(lerp(start,dd,i/80)));line(inpts,'#b9ea60',4)}
 const shown=meta.stops.filter(s=>s.d>=start-30&&s.d<=end+30);
 c.font=full?'bold 12px Arial':'bold 9px Arial';c.textBaseline='middle';
 for(let j=0;j<shown.length;j++){const s=shown[j],pt=m(sample(s.d));c.beginPath();c.arc(pt[0],pt[1],full?5:3.5,0,PI*2);c.fillStyle='#f4cd69';c.fill();
  const text=full?s.name:s.name;const tw=c.measureText(text).width;const x=clamp(pt[0]+7,3,w-tw-3),y=clamp(pt[1]+(j%2===0?-11:11),8,h-8);c.lineWidth=3;c.strokeStyle='#112e25';c.strokeText(text,x,y);c.fillStyle='#e8efde';c.fillText(text,x,y)}
 if(!full){const q=m(sample(clamp(state.d,start,end)));c.beginPath();c.arc(q[0],q[1],6,0,PI*2);c.fillStyle='#fff';c.fill();c.beginPath();c.arc(q[0],q[1],3.5,0,PI*2);c.fillStyle='#6da748';c.fill()}
}
let lastMapTime=-1;
function updateHUD(){
 const kmh=Math.abs(state.v)*3.6,limit=roadLimit(state.d),q=sample(state.d);
 $('speed').textContent=Math.round(kmh);$('limit').textContent=limit;
 $('speedArc').style.strokeDashoffset=180*(1-clamp(kmh/85,0,1));$('speedArc').style.stroke=kmh>limit+5?'#f18c66':'#b9ea60';
 $('pax').textContent=fmt(state.pax);$('score').textContent=String(Math.floor(state.score)).padStart(3,'0');$('condition').textContent=Math.round(state.condition)+'%';
 $('condition').style.color=state.condition<60?'#ff9a82':'#fff';
 const gg=state.gear===1?'D':state.gear===0?'N':'R';$('gear').textContent=gg;$('grade').textContent=(q.slope>0?'+':'')+Math.round(q.slope*100)+'% grade';
 $('altitude').textContent=Math.round(q.y)+' m';$('locationName').textContent=realWorld.descriptor(state.d);
 const dist=clamp(state.d-state.scenario.start,0,state.scenario.end-state.scenario.start),tot=state.scenario.end-state.scenario.start; $('progress').style.width=(dist/tot*100)+'%';
 $('tripProgress').textContent=(dist/1000).toFixed(2)+' / '+(tot/1000).toFixed(2)+' km';$('tripClock').textContent=fmt(Math.floor(state.elapsed/60))+':'+fmt(state.elapsed%60);
 const s=state.stops[state.next];$('nextStop').textContent=s?s.name:'Destination';let rem=s?s.d-state.d:state.scenario.end-state.d;$('nextDistance').textContent=rem>1000?(rem/1000).toFixed(1)+' km ahead':Math.abs(Math.round(rem))+' m '+(rem<0?'behind':'ahead');
 $('missionHint').textContent=state.boarding>0?'Passengers boarding…':kmh>limit+5?'Speed limit '+limit+' km/h':rem<140&&rem>=-30?'Prepare to stop':'Keep left · slow for bends';
 if(state.boarding>0){show('stopPrompt',true);$('boardTimer').textContent='Boarding… '+Math.ceil(state.boarding)+'s'}
 else if(boardable()){show('stopPrompt',true);$('boardName').textContent=s.name;$('boardTimer').textContent='Press E or tap to board';$('board').disabled=false}
 else show('stopPrompt',false);
 if(state.elapsed-lastMapTime>.45||state.elapsed<.02){routeCanvas($('minimap'));lastMapTime=state.elapsed}
}
let audioCtx,eng1,eng2,engineGain,engineLP,noiseNode,noiseGain;
async function audioInit(){
 if(audioCtx){await audioCtx.resume();return}
 const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return;
 audioCtx=new AudioContext();await audioCtx.resume();
 engineGain=audioCtx.createGain();engineGain.gain.value=0;
 engineLP=audioCtx.createBiquadFilter();engineLP.type='lowpass';engineLP.frequency.value=145;engineLP.connect(engineGain);engineGain.connect(audioCtx.destination);
 eng1=audioCtx.createOscillator();eng1.type='triangle';eng1.frequency.value=46;eng1.connect(engineLP);eng1.start();
 eng2=audioCtx.createOscillator();eng2.type='sine';eng2.frequency.value=72;eng2.connect(engineLP);eng2.start();
 let b=audioCtx.createBuffer(1,audioCtx.sampleRate*2,audioCtx.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*.22;noiseNode=audioCtx.createBufferSource();noiseNode.buffer=b;noiseNode.loop=true;noiseGain=audioCtx.createGain();noiseGain.gain.value=0;noiseNode.connect(noiseGain);noiseGain.connect(audioCtx.destination);noiseNode.start()
}
function soundUpdate(){if(!audioCtx)return;const on=state.sound&&state.mode==='play',time=audioCtx.currentTime,spd=Math.abs(state.v);engineGain.gain.setTargetAtTime(on?.055+.04*(controls.accel||state.cruise):0,time,.13);eng1.frequency.setTargetAtTime(37+spd*4+(controls.accel?17:0),time,.07);eng2.frequency.setTargetAtTime(70+spd*6,time,.07);engineLP.frequency.setTargetAtTime(115+spd*11,time,.14);noiseGain.gain.setTargetAtTime(on?(spd/23)*.03+(state.weather==='rain'?.025:0):0,time,.16)}
function playBeep(freq=340,d=.13){
 if(!state.sound||!audioCtx)return;let osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),t=audioCtx.currentTime;osc.frequency.value=freq;osc.type='sine';gain.gain.setValueAtTime(.07,t);gain.gain.exponentialRampToValueAtTime(.001,t+d);osc.connect(gain).connect(audioCtx.destination);osc.start(t);osc.stop(t+d+.02)
}
function horn(){audioInit().catch(()=>{});if(!state.sound||!audioCtx)return;for(let freq of [180,230]){let o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime;o.type='triangle';o.frequency.value=freq;g.gain.setValueAtTime(.05,t);g.gain.setTargetAtTime(.001,t+.22,.025);o.connect(g).connect(audioCtx.destination);o.start(t);o.stop(t+.4)}}
function saveBest(){
 try{const records=JSON.parse(localStorage.getItem('attappadi.bus.records.v1')||'{}'),s=state.scenario.id;
 const prev=records[s]||0;records[s]=Math.max(prev,Math.floor(state.score));localStorage.setItem('attappadi.bus.records.v1',JSON.stringify(records));return records[s]}catch{return Math.floor(state.score)}
}
function startScenario(){
 state.scenario=meta.scenarios.find(s=>s.id===selected)||meta.scenarios[0];
 Object.assign(state,{d:state.scenario.start,v:0,lat:1.75,latV:0,steer:0,gear:1,elapsed:0,score:0,condition:100,pax:6,served:0,missed:0,next:0,boarding:0,collision:0,overspeed:0,camera:0,cruise:false,assist:$('assist').value==='on',mode:'play'});
 simAccumulator=0;lastMapTime=-1;avgFrame=1/60;frameSamples=0;state.stops=meta.stops.filter(s=>s.d>state.scenario.start+60&&s.d<=state.scenario.end+30);
 state.stops.sort((a,b)=>a.d-b.d);if(!state.stops.length||Math.abs(state.stops.at(-1).d-state.scenario.end)>60)state.stops.push({name:state.scenario.id==='photo'?'Churam forest bend':'Destination',ml:state.scenario.id==='photo'?'ചുരം':'അവസാന സ്റ്റോപ്പ്',d:state.scenario.end});
 setWeather($('weather').value);$('scenarioName').textContent=state.scenario.name.toUpperCase();$('scenarioRoute').textContent=state.scenario.route;clearControls();
 const q=sample(state.d);refreshLand(q,true);refreshRoad(state.d,true);setBusPose(q,true);resetTraffic();updateTraffic(0);updateHUD();
 show('menu',false);show('paused',false);show('finished',false);show('hud',true);updateCameraLabel();$('cruise').textContent='CRUISE OFF';$('cruise').classList.remove('active');$('board').disabled=false;notify('Journey started · keep left',2.7);audioInit().catch(()=>{});
}
function setPause(){if(state.mode==='play'){state.mode='paused';simAccumulator=0;clearControls();const p=sample(state.d),lat=11.08-p.z/111195,lon=76.60+p.x/(111195*Math.cos(11.08*Math.PI/180)),heading=(Math.atan2(p.tx,-p.tz)*180/Math.PI+360)%360;$('streetLink').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+lat.toFixed(6)+','+lon.toFixed(6)+'&heading='+Math.round(heading);$('pauseLocation').textContent=realWorld.descriptor(state.d);show('paused',true)}else if(state.mode==='paused'){state.mode='play';simAccumulator=0;show('paused',false)}}
function changeCamera(){state.camera=(state.camera+1)%3;setBusPose(sample(state.d),true);updateCameraLabel();notify(['Chase camera','Driver view','Scenic camera'][state.camera],1.3)}
function updateCameraLabel(){const name=['Chase camera','Driver view','Scenic camera'][state.camera];$('camera').setAttribute('aria-label','Change camera · '+name);$('camera').title='Change camera · '+name}
function recover(){if(state.mode!=='play')return;state.lat=1.75;state.v=0;state.latV=0;state.steer=0;state.cruise=false;clearControls();$('cruise').textContent='CRUISE OFF';$('cruise').classList.remove('active');state.condition=Math.max(10,state.condition-1);state.score=Math.max(0,state.score-15);setBusPose(sample(state.d),true);notify('Bus recovered · −15 score',2)}
function cycleGear(){if(state.mode!=='play'||Math.abs(state.v)>1.2){notify('Stop before changing gear',1.3);return}state.gear=state.gear===1?0:state.gear===0?-1:1;state.cruise=false;playBeep(250)}
function finish(){
 if(state.mode!=='play')return;state.mode='finished';state.v=0;clearControls();state.score+=Math.round(state.condition*2);const best=saveBest();
 $('resultRoute').textContent=state.scenario.route;
 const res=[['Score',Math.floor(state.score)],['Passengers served',state.served+' stops'],['Missed stops',state.missed],['Bus condition',state.condition+'%'],['Journey time',fmt(state.elapsed/60)+':'+fmt(state.elapsed%60)],['Personal best',best]];
 $('resultStats').innerHTML=res.map(([key,value])=>'<div class="result"><span>'+key+'</span><b>'+value+'</b></div>').join('');show('finished',true);show('stopPrompt',false);playBeep(520,.3)
}
function menu(){
 simAccumulator=0;state.mode='menu';state.steer=0;clearControls();show('hud',false);show('paused',false);show('finished',false);show('menu',true);state.v=0;state.camera=0;
 const s=meta.scenarios.find(s=>s.id===selected);state.scenario=s;state.d=s.start+(['photo','town','anamooly'].includes(s.id)?16:100);state.lat=1.75;refreshRoad(state.d,true);refreshLand(sample(state.d),true);setBusPose(sample(state.d),true);resetTraffic();routeCanvas($('overview'),true)
}
function releaseWheel(){const wheel=$('steeringWheel'),id=wheelPointer;wheelPointer=null;wheelPos=null;wheelRaw=0;wheelTarget=0;wheel.classList.remove('grabbed');if(id!==null&&wheel.hasPointerCapture(id))wheel.releasePointerCapture(id)}
function clearControls(){for(let k in controls)controls[k]=false;pointerMap.clear();releaseWheel();document.querySelectorAll('.drive.active').forEach(b=>b.classList.remove('active'))}
function drawWheel(){let angle=wheelAngle(state.steer);$('wheelRotor').style.transform='rotate('+angle.toFixed(2)+'deg)';let value=Math.abs(state.steer)<.025?0:Math.round(-state.steer*100),label=value===0?'CENTER':value<0?'LEFT '+Math.abs(value)+'%':'RIGHT '+value+'%';if(label!==lastWheelReading){lastWheelReading=label;$('wheelReading').textContent=label;$('steeringWheel').setAttribute('aria-valuenow',String(value));$('steeringWheel').setAttribute('aria-valuetext',label)}}
function bindWheel(){
 const el=$('steeringWheel');
 function point(e){const b=el.getBoundingClientRect();return{x:e.clientX-b.left-b.width*.5,y:e.clientY-b.top-b.height*.5,w:b.width}}
 el.addEventListener('pointerdown',e=>{if(state.mode!=='play'||wheelPointer!==null||e.button>0)return;e.preventDefault();wheelPointer=e.pointerId;wheelPos=point(e);wheelRaw=-state.steer*Math.PI*.78;wheelTarget=wheelInput(wheelRaw);el.setPointerCapture(e.pointerId);el.classList.add('grabbed')});
 el.addEventListener('pointermove',e=>{if(wheelPointer!==e.pointerId||!wheelPos)return;const p=point(e);wheelRaw=wheelGesture(wheelPos,p,p.w,wheelRaw);wheelTarget=wheelInput(wheelRaw);wheelPos=p;e.preventDefault()});
 for(let event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,e=>{if(e.pointerId===wheelPointer)releaseWheel()});
 el.addEventListener('keydown',e=>{if(e.key==='Home'){e.preventDefault();releaseWheel();controls.left=controls.right=false;state.steer=0}})
}
function bind(){
 bindWheel();$('quality').addEventListener('change',()=>{qualityMode=$('quality').value;renderScale=chooseQuality(1,avgFrame,qualityMode);resize()});
 $('routeOptions').innerHTML=[...meta.scenarios.filter(s=>s.id==='town'||s.id==='anamooly'),...meta.scenarios.filter(s=>s.id!=='town'&&s.id!=='anamooly')].map((s,i)=>`<button class="route-card" data-route="${s.id}" role="radio" aria-checked="${s.id===selected}"><span class="route-icon">${({town:'▤',anamooly:'▤',ghat:'◭',valley:'▰',border:'◎',full:'▣',photo:'◉'})[s.id]||'▣'}</span><b>${s.name}</b><small>${s.route}</small><span class="route-length">${((s.end-s.start)/1000).toFixed(1)} km · ${s.ml}</span></button>`).join('');
 for(let b of document.querySelectorAll('.route-card'))b.addEventListener('click',()=>{selected=b.dataset.route;for(let v of document.querySelectorAll('.route-card'))v.setAttribute('aria-checked',v===b);menu()});
 $('start').addEventListener('click',startScenario);$('resume').onclick=setPause;$('pause').onclick=setPause;$('restart').onclick=startScenario;$('backMenu').onclick=menu;$('again').onclick=startScenario;$('otherRoute').onclick=menu;
 $('camera').onclick=changeCamera;$('horn').onclick=horn;$('reset').onclick=recover;$('board').onclick=startBoard;$('gear').onclick=cycleGear;$('reload').onclick=()=>location.reload();
 $('weather').addEventListener('change',()=>setWeather($('weather').value));
 $('sound').onclick=()=>{state.sound=!state.sound;$('sound').classList.toggle('active',state.sound);notify(state.sound?'Sound on':'Sound muted',1.3);if(state.sound)audioInit().catch(()=>{})};$('sound').classList.add('active');
 $('cruise').onclick=()=>{state.cruise=!state.cruise;$('cruise').textContent='CRUISE '+(state.cruise?'ON':'OFF');$('cruise').classList.toggle('active',state.cruise);notify(state.cruise?'Cruise assist on · steer and brake':'Cruise assist off',1.3)};
 document.querySelectorAll('[data-control]').forEach(b=>{
  const k=b.dataset.control;function off(e){if(pointerMap.get(e.pointerId)===k){pointerMap.delete(e.pointerId);controls[k]=[...pointerMap.values()].includes(k);if(!controls[k])b.classList.remove('active')}}
  b.addEventListener('pointerdown',e=>{if(state.mode!=='play')return;e.preventDefault();b.setPointerCapture(e.pointerId);pointerMap.set(e.pointerId,k);controls[k]=true;b.classList.add('active');audioInit().catch(()=>{})});
  b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)
 });
 window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(keyMap[k]&&state.mode==='play'){e.preventDefault();controls[keyMap[k]]=true;document.querySelector('[data-control="'+keyMap[k]+'"]')?.classList.add('active');return}
  if(e.repeat)return;if(k==='escape'){e.preventDefault();setPause()}if(state.mode!=='play')return;
  if(k==='e')startBoard();if(k==='c')changeCamera();if(k==='h')horn();if(k==='r')recover();if(k==='g')cycleGear();
 });
 window.addEventListener('keyup',e=>{const k=keyMap[e.key.toLowerCase()];if(k){controls[k]=false;document.querySelector('[data-control="'+k+'"]')?.classList.remove('active')}});
 window.addEventListener('blur',()=>{clearControls();if(state.mode==='play')setPause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.mode==='play')setPause()});
 window.addEventListener('resize',resize);
}
function resize(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;if(fallback){const p=Math.min(devicePixelRatio,1.0)*renderScale;canvas.width=Math.max(2,Math.round(w*p));canvas.height=Math.max(2,Math.round(h*p));return}renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<750?1.20:1.45)*renderScale);renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?67:61;camera.updateProjectionMatrix()}
function loop(now){
 requestAnimationFrame(loop);const elapsed=lastFrame?clamp((now-lastFrame)/1000,0,.18):1/60;lastFrame=now;frameDelta=elapsed;
 if(state.mode==='loading'||state.mode==='error')return;
 // A fixed simulation timestep prevents speed/steering from depending on refresh rate.
 // Bound catch-up after tab inactivity; visibilitychange pauses the game outright.
 if(state.mode==='play'){
  avgFrame=ease(avgFrame,elapsed,Math.min(elapsed,.1),3);frameSamples++;
  if(qualityMode==='auto'&&now-lastQualityCheck>2100&&frameSamples>35){let next=chooseQuality(renderScale,avgFrame,'auto',fallback?.56:.64);if(Math.abs(next-renderScale)>.035){renderScale=next;resize()}lastQualityCheck=now;frameSamples=0}
  simAccumulator=Math.min(.18,simAccumulator+elapsed);const step=1/60;let n=0;
  while(simAccumulator>=step&&n<11){physics(step);updateTraffic(step);simAccumulator-=step;n++}
  const q=sample(state.d);setBusPose(q);
  if(now-lastEnv>550){refreshLand(q);refreshRoad(state.d);lastEnv=now}rainUpdate();
  drawWheel();if(now-lastHUD>145){updateHUD();lastHUD=now}
 }else if(state.mode==='menu'){const q=sample(state.d);setBusPose(q);updateTraffic(elapsed*.5)}
 if(eventTimer>0){eventTimer-=elapsed;if(eventTimer<=0)$('notification').classList.remove('show')}
 soundUpdate();
 if(state.mode==='paused'||state.mode==='finished')return;
 if(state.mode==='menu'&&now-renderedFrame<50)return;renderedFrame=now;if(fallback)drawFallback();else renderer.render(scene,camera)
}
// Canvas compatibility renderer. It uses the same real route samples, elevation, vehicles and driving state.
function drawFallback(){
 const c=canvasCtx,W=canvas.width,H=canvas.height;
 if(!state.scenario||!W||!H)return;
 const w=state.weather,night=w==='night',rain=w==='rain';
 const driver=state.camera===1,scenic=state.camera===2,portrait=W<H,q=sample(state.d),back=driver?-.5:scenic?22:portrait?22:19,cx=q.x+q.nx*state.lat-q.tx*back,cz=q.z+q.nz*state.lat-q.tz*back;
 const cy=q.y+(driver?2.5:scenic?21:portrait?9:7.9);
 const focal=Math.min(W*.94,H*.93)*(scenic?.92:1),horizon=H*(driver?.39:scenic?.34:.41);
 const camYaw=q.yaw+clamp(state.latV*.016,-.06,.06),tx=Math.sin(camYaw),tz=Math.cos(camYaw),nx=tz,nz=-tx;
 function pr(x,y,z){
  const dx=x-cx,dz=z-cz,depth=dx*tx+dz*tz;
  if(depth<.8)return null;
  let k=focal/depth;return {x:W*.5-(dx*nx+dz*nz)*k,y:horizon+(cy-y)*k,depth,k}
 }
 function pathPoly(points,col){if(points.some(p=>!p))return;c.beginPath();c.moveTo(points[0].x,points[0].y);for(let j=1;j<points.length;j++)c.lineTo(points[j].x,points[j].y);c.closePath();c.fillStyle=col;c.fill()}
 const forestPattern=realWorld.surfaceImages.foliage.naturalWidth?c.createPattern(realWorld.surfaceImages.foliage,'repeat'):null;
 const sky=c.createLinearGradient(0,0,0,horizon+H*.15);sky.addColorStop(0,night?'#122340':rain?'#708b96':'#73b5d4');sky.addColorStop(1,night?'#25394b':rain?'#c8d0c7':'#e2e5ce');c.fillStyle=sky;c.fillRect(0,0,W,H);
 if(!night&&clouds.complete&&clouds.naturalWidth){c.save();c.globalAlpha=rain?.65:.77;c.drawImage(clouds,0,0,W,H*.48);c.restore()}
 if(!rain&&!night){let sun=c.createRadialGradient(W*.76,H*.16,1,W*.76,H*.16,H*.18);sun.addColorStop(0,'#fff9d5e0');sun.addColorStop(.26,'#fff7d16b');sun.addColorStop(1,'#fff7d100');c.fillStyle=sun;c.fillRect(0,0,W,horizon+H*.17)}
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
 let drawStart=Math.max(0,state.d-(driver?6:back+26)),drawEnd=Math.min(meta.distance,state.d+850);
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
 }
 mappedLines('waters');mappedLines('roads');
 for(let {a,b,d,d2,depth} of segments){const stripe=Math.floor(d/12)%2,soil=night?pal.soil[stripe]:rain?'#696955':realWorld.isGhat(d)?'#746e51':'#91775b',hw=realWorld.halfWidth(d);const q=(o1,o2,mode,col)=>pathPoly([point(a,o1,mode),point(a,o2,mode),point(b,o2,mode),point(b,o1,mode)],col);
  q(-hw-1.25,-hw-.05,'edge',soil);q(hw+.05,hw+1.25,'edge',soil);q(-hw-.2,hw+.2,'edge',soil);
  if(realWorld.isGhat(d)){q(-hw-1.55,-hw-1.04,'edge','#486340');q(hw+1.04,hw+1.55,'edge','#486340')}
  q(-hw,hw,'road',night?pal.road[stripe]:rain?pal.road[stripe]:stripe===0?'#70716e':'#71736e');
  if(realWorld.isGhat(d)&&depth<210){const sc=clamp(28/depth,.14,1.4);texturePoly([point(a,-hw,'road'),point(a,hw,'road'),point(b,hw,'road'),point(b,-hw,'road')],'asphalt',sc,((d%512)*sc)%512,.68)}
  if(realWorld.marksAt(d)){q(-hw+.16,-hw+.24,'road',pal.edge);q(hw-.24,hw-.16,'road',pal.edge);if(stripe===0)q(-.065,.065,'road',pal.dash)}
 }
 // Ground-classified tropical vegetation and actual building footprints.
 const sprites=[];
 const roadOccluders=segments.filter(s=>s.depth<(renderScale<.72?190:320)).map(s=>{const w=realWorld.halfWidth(s.d);return {depth:s.depth,p:[point(s.a,-w,'road'),point(s.a,w,'road'),point(s.b,w,'road'),point(s.b,-w,'road')]}}).filter(s=>s.p.every(Boolean));
 function roadCovers(p){for(let s of roadOccluders){if(s.depth>p.depth-5)continue;let inside=false;for(let i=0,j=s.p.length-1;i<s.p.length;j=i++){let a=s.p[i],b=s.p[j];if((a.y>p.y)!=(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside}if(inside)return true}return false}
 let start=Math.max(0,Math.floor((state.d-24)/9)*9),end=Math.min(meta.distance,state.d+620);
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
 for(let f of realWorld.near('buildings',state.d,670)){
  if(Math.abs(f[0]-state.d)>900)continue;let p=pr(f[1],heightAt(f[1],f[2]),f[2]);if(p&&p.depth>4&&p.depth<820&&p.x>-W*.55&&p.x<W*1.55)sprites.push({type:'mappedBuilding',p,f})
 }
 for(let i=0;i<meta.stops.length;i++){
  let s=meta.stops[i];if(Math.abs(s.d-state.d)>600)continue;
  let p=sample(s.d),j=pr(p.x+p.nx*7,p.y,p.z+p.nz*7);if(j&&j.depth>3)sprites.push({type:'stop',p:j,name:s.name});
 }
 for(let f of realWorld.near('poi',state.d,300)){if(Math.abs(f[0]-state.d)>330||['town','village','hamlet','bus_stop'].includes(f[4]))continue;let p=pr(f[1],heightAt(f[1],f[2])+4.8,f[2]);if(p&&p.depth>15&&p.depth<220&&p.x>W*.13&&p.x<W*.87)sprites.push({type:'poi',p,name:f[3]})}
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
  else if(o.type==='rail'){let h=clamp(k*.85,1,H*.16),a=o.p,b=o.other;if(b){c.strokeStyle=o.bridge?'#c6c6bd':'#a9aca0';c.lineWidth=clamp(Math.min(a.k,b.k)*.17,1,12);c.beginPath();c.moveTo(a.x,a.y-h*.86);c.lineTo(b.x,b.y-b.k*.72);c.stroke()}rr(p.x-h*.09,p.y-h,h*.18,h,1,night?'#8b8c7a':'#b9b8a4')
  }else if(o.type==='cliff'){pathPoly(o.vertices,o.ghat?'#acb2a0':o.shade?'#796b56':'#88765c');if(o.ghat)texturePoly(o.vertices,o.shade?'rock':'foliage',clamp(k*.065,.09,.65),Math.floor(p.depth*2)%512,night?.64:.82);}
  else if(o.type==='mappedBuilding'){
   let f=o.f,ring=f[9],photo=realWorld.facadeFor(f),height=photo?.h||f[6],yy=heightAt(f[1],f[2]),roof=ring.map(q=>pr(q[0],yy+height,q[1])),base=ring.map(q=>pr(q[0],heightAt(q[0],q[1])-.2,q[1]));let faces=[];
   if(roof.every(q=>q)&&base.every(q=>q)){for(let j=0;j<ring.length;j++){let n=(j+1)%ring.length;faces.push({j,n,d:(base[j].depth+base[n].depth)/2})}faces.sort((a,b)=>b.d-a.d);
    let variant=Math.round(Math.abs(f[1]+f[2]))%4;
    for(let {j,n} of faces){let col=(night?['#747c73','#818275','#777e6b','#878773']:['#c8bea7','#d5ccb3','#bfc7b4','#cdb6a8'])[(variant+j%2)%4];pathPoly([base[j],base[n],roof[n],roof[j]],col);
     if(photo&&photo.edge===j){const mx=(ring[j][0]+ring[n][0])/2,mz=(ring[j][1]+ring[n][1])/2;if((cx-mx)*(mx-f[1])+(cz-mz)*(mz-f[2])>0){let quad=facadeQuad(f,photo,heightAt);if(quad)drawFacade(c,realWorld.facadeImage,photo.tile,quad.map(v=>pr(v[0],v[1],v[2])),night?.60:rain?.86:1)}}
     let a=base[j],b=base[n],r=roof[j],t=roof[n];let width=Math.hypot(a.x-b.x,a.y-b.y),nwin=Math.min(6,Math.max(1,Math.floor(width/18)));
     if(!(photo&&photo.edge===j)&&width>12&&Math.abs(r.y-a.y)>12)for(let v=0;v<nwin;v++){let u=(v+.5)/nwin,w=Math.min(.11,.32/nwin),x1=lerp(a.x,b.x,u-w),x2=lerp(a.x,b.x,u+w),y1=lerp(a.y,b.y,u-w),y2=lerp(a.y,b.y,u+w),r1=lerp(r.y,t.y,u-w),r2=lerp(r.y,t.y,u+w);pathPoly([{x:x1,y:lerp(y1,r1,.36)},{x:x2,y:lerp(y2,r2,.36)},{x:x2,y:lerp(y2,r2,.69)},{x:x1,y:lerp(y1,r1,.69)}],'#394c48')}
    }
    pathPoly(roof,['#955c48','#865e4a','#95877a','#a8a69a'][variant]);
   }
  }
  else if(o.type==='poi'){let font=clamp(k*.75,10,14);c.font='600 '+font+'px Arial';c.textAlign='center';let name=o.name.length>34?o.name.slice(0,32)+'…':o.name,ww=Math.min(W*.30,c.measureText(name).width+16);rr(p.x-ww*.5,p.y-font*1.3,ww,font*1.75,4,'#1b332be6');c.fillStyle='#e8f2cd';c.fillText(name,p.x,p.y,ww-9);}
  else if(o.type==='stop'){let ww=clamp(k*3.6,2,W*.35),h=k*2.8;rr(p.x-ww*.5,p.y-h,ww,hhSafe(h*.1),ww*.03,'#90523c');rr(p.x-ww*.44,p.y-h*.9,ww*.05,h*.90,0,'#9cabb0');rr(p.x+ww*.39,p.y-h*.9,ww*.05,h*.90,0,'#9cabb0');rr(p.x-ww*.49,p.y-h*1.20,ww,h*.20,ww*.04,'#173d2b');if(ww>34){c.fillStyle='#fff6d7';c.font='bold '+Math.max(9,ww*.105)+'px Arial';c.textAlign='center';c.fillText(o.name.toUpperCase(),p.x,p.y-h*1.06)}}
  else if(o.type==='house'){let ww=clamp(k*7,3,W*.7),h=k*3.3;rr(p.x-ww/2,p.y-h,ww,h,0,['#d3c6a0','#c8c8ad','#d6d2bd','#adbda6'][o.variant%4]);pathPoly([{x:p.x-ww*.6,y:p.y-h},{x:p.x,y:p.y-h*1.6},{x:p.x+ww*.6,y:p.y-h}],'#8f5c45');rr(p.x-ww*.32,p.y-h*.73,ww*.19,h*.3,1,'#416055');rr(p.x+ww*.13,p.y-h*.73,ww*.19,h*.3,1,'#416055');rr(p.x-ww*.08,p.y-h*.66,ww*.16,h*.66,1,'#4b5346')}
  else carSprite(o);
 }
 function hhSafe(v){return Math.max(1,v)}
 // Detailed rear bus sprite in chase/scenic views; draw at world-projected position.
 if(!driver){const center=pr(q.x+q.nx*state.lat,q.y,q.z+q.nz*state.lat);if(center){
  const maxWidth=Math.min(W*(portrait?.26:.23),H*.29),minWidth=Math.min(maxWidth,W*(portrait?.20:.10));
  const bw=clamp(center.k*3.05,minWidth,maxWidth),bh=bw*1.25,px=center.x,py=clamp(center.y,portrait?H*.58:H*.43,portrait?H*.69:H*.76);
  ellipse(px,py+bh*.04,bw*.68,bh*.12,'#11201990');
  // slight perspective body side, bus roof, rear windows and original red/cream livery
  pathPoly([{x:px-bw*.50,y:py-bh*.86},{x:px+bw*.50,y:py-bh*.86},{x:px+bw*.58,y:py-bh*.99},{x:px-bw*.37,y:py-bh*.99}],'#e6ddc2');
  rr(px-bw*.51,py-bh*.83,bw*1.02,bh*.80,bw*.045,night?'#97463f':'#b73d34');
  rr(px-bw*.48,py-bh*.82,bw*.96,bh*.52,bw*.035,'#e2d8be');
  rr(px-bw*.42,py-bh*.76,bw*.84,bh*.34,bw*.035,'#264b54');
  rr(px-bw*.012,py-bh*.76,bw*.024,bh*.34,0,'#c7c5af');
  pathPoly([{x:px-bw*.42,y:py-bh*.76},{x:px+bw*.12,y:py-bh*.76},{x:px-bw*.20,y:py-bh*.42},{x:px-bw*.42,y:py-bh*.42}],'#97b7b833');
  rr(px-bw*.49,py-bh*.29,bw*.98,bh*.075,0,'#e5c457');rr(px-bw*.47,py-bh*.05,bw*.94,bh*.065,2,'#8e9e95');
  for(let side of [-1,1]){rr(px+side*bw*.37-bw*.075,py-bh*.21,bw*.15,bh*.12,2,night?'#ff5841':'#ea6846');rr(px+side*bw*.35-bw*.115,py-bh*.02,bw*.23,bh*.11,2,'#242c2b')}
  rr(px-bw*.23,py-bh*.14,bw*.46,bh*.06,2,'#d99f46');
  c.fillStyle='#fff1cf';c.textAlign='center';c.font='bold '+Math.max(10,bw*.10)+'px Arial';c.fillText('ATTAPPADI',px,py-bh*.34);
  c.fillStyle='#263329';c.font='bold '+Math.max(6,bw*.045)+'px Arial';c.fillText('KL 50 · BUS 01',px,py-bh*.095);
 }}
 else{const g=c.createLinearGradient(0,H*.82,0,H);g.addColorStop(0,'#2e3d38');g.addColorStop(1,'#101c18');c.fillStyle=g;c.beginPath();c.moveTo(0,H*.92);c.lineTo(W*.16,H*.80);c.lineTo(W*.84,H*.80);c.lineTo(W,H*.92);c.lineTo(W,H);c.lineTo(0,H);c.fill();}
 if(rain){c.strokeStyle='#e3effe55';c.lineWidth=1.5;for(let i=0;i<(renderScale<.72?55:90);i++){let x=(Math.random()*W),y=(Math.random()*H*.96);c.beginPath();c.moveTo(x,y);c.lineTo(x+5,y+20+Math.random()*15);c.stroke()}}
 if(night){let light=c.createRadialGradient(W*.5,H*.69,0,W*.5,H*.69,H*.46);light.addColorStop(0,'#fff8bf15');light.addColorStop(1,'#00000075');c.fillStyle=light;c.fillRect(0,0,W,H)}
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
 try{
  const [g,r,t,c,b,p]=await Promise.all([fetch('./assets/geo.json?v=5'),fetch('./assets/route.f32'),loadPacked(['terrain-part-0.bin','terrain-part-1.bin','terrain-part-2.bin','terrain-part-3.bin']),loadPacked(['cover.u8.gz']),loadPacked(['scene-part-0.bin','scene-part-1.bin','scene-part-2.bin']),fetch('./assets/mapillary-facades.json').then(r=>r.ok?r.json():[]).catch(()=>[])]);
  if(!g.ok||!r.ok)throw new Error('Map files could not load.');
  meta=await g.json();route=new Float32Array(await r.arrayBuffer());terrain=restoreTerrain(t,meta);landCover=new Uint8Array(c);realData=JSON.parse(new TextDecoder().decode(b));
  if(route.length!==meta.routeCount*4||terrain.length!==meta.nx*meta.nz||landCover.length!==terrain.length)throw new Error('Map data is incomplete.');
  realWorld=makeRealWorld({THREE,meta,cover:landCover,real:realData,sample,heightAt,curvature,seedRand,instanced,photos:p});$('loadText').textContent='Preparing the mapped landmarks and scenery…';
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:innerWidth>700,powerPreference:'high-performance'});}catch(e){console.info('WebGL unavailable: enabling Canvas graphics mode');fallback=true;let replacement=document.createElement('canvas');replacement.id='view';replacement.setAttribute('aria-label','Driving environment, compatible graphics mode');canvas.replaceWith(replacement);canvas=replacement;canvasCtx=canvas.getContext('2d');if(!canvasCtx)throw new Error('Canvas graphics are unavailable.');}
  if(!fallback){
   renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.setClearColor('#9fc7d5');
   scene=new THREE.Scene();scene.fog=new THREE.Fog('#c8d9cc',150,3300);camera=new THREE.PerspectiveCamera(60,1,.2,7000);
   worldLight=new THREE.HemisphereLight('#deeff7','#506442',1.1);scene.add(worldLight);sun=new THREE.DirectionalLight('#fff0ce',1.55);scene.add(sun);scene.add(sun.target);
   makeMaterials();sky=createSky();bus=makeBus();scene.add(bus);
   busShadow=new THREE.Mesh(new THREE.PlaneGeometry(3.1,11.4),mats.shadow);busShadow.rotation.x=-PI/2;scene.add(busShadow);
   meta.stops.forEach((s,i)=>{stopMeshes.push(makeShelter(s,i))});
   makeRain();
  }else{document.querySelector('.version').textContent='COMPATIBLE · V6';document.querySelector('.game-credit').textContent='Compatible · Open geographic data · Mapillary / photo-informed reconstruction';}
  makeTraffic();setWeather('day');renderScale=fallback?.78:1;resize();bind();menu();show('load',false);requestAnimationFrame(loop);
  window.addEventListener('webglcontextlost',e=>{e.preventDefault();state.mode='error';show('error',true);$('errorText').textContent='The 3D graphics context was lost. Reload to continue.'})
 }catch(e){console.error(e);state.mode='error';show('load',false);show('error',true);$('errorText').textContent='This browser needs WebGL and access to the game assets. '+e.message}
}
init();
