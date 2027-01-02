// Procedural visual detail for the existing real route. Decorative details are not surveyed objects.
// No external image fetch or additional dependencies; preserve photo-confirmed facades.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t;
const rndGen=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const cache=new WeakMap();
function poly(c,p,fill){if(p.some(a=>!a))return;c.beginPath();c.moveTo(p[0].x,p[0].y);for(let i=1;i<p.length;i++)c.lineTo(p[i].x,p[i].y);c.closePath();if(fill){c.fillStyle=fill;c.fill()}}
function proceduralTexture(type){
 const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d'),r=rndGen(9283+type.length*577);
 x.fillStyle='#dedede';x.fillRect(0,0,160,160);
 for(let j=0;j<15;j++){const rad=12+r()*40;
  let a=r()*160,b=r()*160,gg=x.createRadialGradient(a,b,0,a,b,rad),tone=Math.floor(105+r()*90);gg.addColorStop(0,'rgba('+tone+','+tone+','+tone+',.42)');gg.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gg;x.fillRect(a-rad,b-rad,rad*2,rad*2)}
 const count=type==='asphalt'?5500:type==='soil'?2100:1700;
 for(let i=0;i<count;i++){let a=r()*160,b=r()*160,s=type==='asphalt'?.5+r()*1.6:.6+r()*3.1,t=Math.round(80+r()*170);x.fillStyle='rgba('+t+','+t+','+t+','+(.12+r()*.35)+')';x.fillRect(a,b,s,type==='grass'?s*(.3+r()*2):s*.65)}
 if(type==='grass'){for(let i=0;i<150;i++){let a=r()*160,b=r()*160,h=2+r()*6;x.strokeStyle='rgba(35,65,28,'+(.12+r()*.28)+')';x.lineWidth=.55+r()*.7;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a-1,b-h*.55,a+(r()-.5)*6,b-h);x.stroke()}}
 return c;
}
function getPatterns(c){let p=cache.get(c);if(!p){p={};for(let n of ['grass','soil','asphalt','wall','roof']){p[n]=c.createPattern(proceduralTexture(n),'repeat')}cache.set(c,p)}return p}
export function groundTexture(c,points,type,depth,d,weather,quality=1){
 if(points.some(p=>!p)||depth>Math.min(375,quality<.7?145:330))return;
 const xmin=Math.min(...points.map(p=>p.x)),xmax=Math.max(...points.map(p=>p.x)),ymin=Math.min(...points.map(p=>p.y)),ymax=Math.max(...points.map(p=>p.y));if(xmax-xmin<5||ymax-ymin<3||xmax<0||xmin>c.canvas.width||ymax<0||ymin>c.canvas.height)return;
 let p=getPatterns(c)[type];if(!p)return;
 const scale=clamp((type==='asphalt'?30:52)/Math.max(5,depth),type==='asphalt'?.16:.20,1.3);
 c.save();p.setTransform(new DOMMatrix().translate(((d*.93)%160)*scale,((d*1.7)%160)*scale).scale(scale));c.globalCompositeOperation='multiply';c.globalAlpha=(weather==='night'?.19:weather==='rain'?.51:.57)*(1-clamp(depth/480,0,.57));poly(c,points,p);c.restore();
}
const facePoint=(a,b,r,t,u,v)=>({x:lerp(lerp(a.x,b.x,u),lerp(r.x,t.x,u),v),y:lerp(lerp(a.y,b.y,u),lerp(r.y,t.y,u),v)});
function faceQuad(c,a,b,r,t,u0,v0,u1,v1,col){poly(c,[facePoint(a,b,r,t,u0,v0),facePoint(a,b,r,t,u1,v0),facePoint(a,b,r,t,u1,v1),facePoint(a,b,r,t,u0,v1)],col)}
export function detailedFacade(c,a,b,r,t,weather,variant,height,worldWidth){
 const width=Math.hypot(a.x-b.x,a.y-b.y),h=(Math.hypot(a.x-r.x,a.y-r.y)+Math.hypot(b.x-t.x,b.y-t.y))/2;if(width<8||h<8)return;
 // Plinth, overhanging eaves and muted directional shade improve depth strongly on small screens.
 const night=weather==='night',wallshade=['#4a40382e','#213d3d20','#34432f28','#5043341f'][(variant+2)%4];
 faceQuad(c,a,b,r,t,0,0,1,1,wallshade);faceQuad(c,a,b,r,t,0,0,1,.10,night?'#38473c':'#7f8271');
 faceQuad(c,a,b,r,t,0,.91,1,1,night?'#414b42':'#7f7462');faceQuad(c,a,b,r,t,0,.935,1,.968,night?'#58624f':'#d0c5a9');
 if(width<16||h<14)return;
 const rows=clamp(Math.floor(height/2.85),1,4),cols=clamp(Math.round(worldWidth/2.6),1,7),w=clamp(.32/cols,.045,.18),winH=clamp(.29/rows,.08,.29);
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  let u=(i+.5)/cols,v=.27+(j+.25)*(.63/rows);if(v+winH>.91)continue;
  const door=rows===1&&cols>=3&&i===0&&(variant%2===0);
  if(door){faceQuad(c,a,b,r,t,u-w*.82,.08,u+w*.82,.71,night?'#1e302e':'#796d56');faceQuad(c,a,b,r,t,u-w,.06,u+w,.74,night?'#566557':'#b9ad90');faceQuad(c,a,b,r,t,u-w*.76,.09,u+w*.76,.70,night?'#263b35':'#526658');continue}
  faceQuad(c,a,b,r,t,u-w*1.14,v-.028,u+w*1.14,v+winH+.04,night?'#46554f':'#e3d6b7');
  faceQuad(c,a,b,r,t,u-w,v,u+w,v+winH,night?'#25353b':'#304b4e');
  if(width>33&&h>22){faceQuad(c,a,b,r,t,u-w*.88,v+winH*.56,u+w*.88,v+winH*.91,night?'#596952':'#94b5aa');faceQuad(c,a,b,r,t,u-w*.06,v,u+w*.06,v+winH,night?'#7b8b74':'#9ba79b');faceQuad(c,a,b,r,t,u-w*1.34,v+winH+.024,u+w*1.34,v+winH+.05,night?'#34463b':'#776f5e')}
 }
 if(width>38&&h>30){const p=getPatterns(c).wall;c.save();p.setTransform(new DOMMatrix().scale(.71));c.globalCompositeOperation='multiply';c.globalAlpha=.16;poly(c,[a,b,t,r],p);c.restore()}
}
export function roofFinish(c,points,weather,variant){
 if(points.some(p=>!p))return;let minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y));if(maxX-minX<15||maxY-minY<3)return;
 c.save();poly(c,points);c.clip();let g=c.createLinearGradient(minX,minY,maxX,maxY);g.addColorStop(0,'rgba(255,238,190,.14)');g.addColorStop(1,'rgba(20,28,24,.30)');c.fillStyle=g;c.fillRect(minX,minY,maxX-minX,maxY-minY);
 if(maxX-minX>30&&maxY-minY>7){const f=getPatterns(c).roof;f.setTransform(new DOMMatrix().scale(.55));c.globalCompositeOperation='multiply';c.globalAlpha=.28;c.fillStyle=f;c.fillRect(minX,minY,maxX-minX,maxY-minY);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.strokeStyle=weather==='night'?'#29383377':'#513f2e6b';c.lineWidth=.65;let step=clamp((maxY-minY)/7,2,7);
  for(let y=minY+step;y<maxY;y+=step){c.beginPath();c.moveTo(minX,y);c.lineTo(maxX,y-((variant%2)*1.7));c.stroke()}}
 c.restore();
}
export function roadsideSites(start,end,world,sample,heightAt,stops=[],density=1){
 let out=[],step=density<.8?9:6;for(let d=Math.ceil((start+2)/step)*step;d<end;d+=step){let q=sample(d),w=world.halfWidth(d);if(world.isBridge(d)||stops.some(s=>Math.abs(s.d-d)<13))continue;
 for(let side of [-1,1]){let r=rndGen(Math.floor(d*43)+side*173+5328),off=side*(w+1.6+r()*1.6),x=q.x+q.nx*off,z=q.z+q.nz*off,cls=world.coverAt(x,z),edge=world.edge(d,side);if(edge.rail&&!edge.cut)continue;
  if([50,60,80].includes(cls)&&r()>.23)continue;
  if(world.nearestRoad&&world.nearestRoad(d,x,z).distance<w+1.1)continue;
  const y=lerp(q.y-.14,heightAt(x,z),.52);if(Math.abs(y-q.y)>1.65)continue;
  let rock=r()<.22;out.push({x,y,z,kind:rock?'stone':'grass',h:rock?.14+r()*.25:.25+r()*.52,w:rock?.27+r()*.36:.23+r()*.35,yaw:r()*Math.PI,color:['#829252','#617b43','#476d43','#a1a45d'][Math.floor(r()*4)],seed:Math.floor(d*97+side*143)});
 }}return out;
}
const roadsideCache=new WeakMap();
export function cachedRoadside(world,sample,heightAt,stops,d,limit,extent=150){
 let cache=roadsideCache.get(world);if(!cache){cache=new Map();roadsideCache.set(world,cache)}
 let out=[];for(let j=Math.floor(Math.max(0,d-extent)/180);j<=Math.floor(Math.min(limit,d+extent)/180);j++){if(!cache.has(j)){cache.set(j,roadsideSites(j*180,Math.min(limit,(j+1)*180),world,sample,heightAt,stops,.82));if(cache.size>24)cache.delete(cache.keys().next().value)}out.push(...cache.get(j))}
 return out;
}
export function drawRoadsideSprite(c,p,o,weather){const k=Math.min(p.k,150),h=o.h*k,w=o.w*k;if(h<1.7||p.x+w<0||p.x-w>c.canvas.width)return;let r=rndGen(o.seed);
 c.save();const night=weather==='night';
 c.beginPath();c.ellipse(p.x+w*.18,p.y+1,w*.75,Math.max(.6,h*.11),0,0,Math.PI*2);c.fillStyle=night?'#152b2270':'#2030254d';c.fill();
 if(o.kind==='stone'){poly(c,[{x:p.x-w*.6,y:p.y},{x:p.x-w*.44,y:p.y-h*.64},{x:p.x+w*.04,y:p.y-h},{x:p.x+w*.52,y:p.y-h*.52},{x:p.x+w*.56,y:p.y}],night?'#4a5348':'#aaa58d');poly(c,[{x:p.x,y:p.y-h*.97},{x:p.x+w*.52,y:p.y-h*.52},{x:p.x+w*.56,y:p.y},{x:p.x+w*.08,y:p.y}],night?'#303f37':'#777763');c.restore();return}
 for(let i=0;i<7;i++){const x=(r()-.5)*w,dx=(r()-.5)*w*2,hh=h*(.48+r()*.52);c.beginPath();c.moveTo(p.x+x-w*.11,p.y);c.quadraticCurveTo(p.x+x+dx*.15,p.y-hh*.66,p.x+dx,p.y-hh);c.quadraticCurveTo(p.x+x+dx*.36,p.y-hh*.53,p.x+x+w*.1,p.y);c.closePath();c.fillStyle=night?'#385842':['#426538','#5d7b3c',o.color,'#88a055'][i%4];c.fill()}c.restore()
}
const nativeCache=new WeakMap();
export function nativeDressing(THREE,items,g,instanced){
 let mats=nativeCache.get(THREE);if(!mats){mats={grass:new THREE.MeshStandardMaterial({color:'#d9e1bf',roughness:1,side:THREE.DoubleSide}),stone:new THREE.MeshStandardMaterial({color:'#9d9984',roughness:1})};nativeCache.set(THREE,mats)}
 const verts=[];for(let i=0;i<7;i++){let a=Math.PI*i*.76,x=Math.sin(a),z=Math.cos(a),h=.60+(i%3)*.16;verts.push(-z*.075,0,x*.075,z*.075,0,-x*.075,x*(i%2?.28:.18),h,z*(i%2?.28:.18))}
 let gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));gg.computeVertexNormals();
 const grasses=items.filter(o=>o.kind==='grass').map(o=>({...o,sx:o.w*2.1,sy:o.h,sz:o.w*2.1})),stones=items.filter(o=>o.kind==='stone').map(o=>({...o,y:o.y+o.h*.22,sx:o.w*.53,sy:o.h*.53,sz:o.w*.45,color:'#c4c2a9'}));
 let a=instanced(gg,mats.grass,grasses),b=instanced(new THREE.IcosahedronGeometry(1,0),mats.stone,stones);if(a)g.add(a);else gg.dispose();if(b)g.add(b);
}
export function nativeMaterials(mats,renderer){
 for(let m of [mats.road,mats.ghatRoad,mats.land])if(m?.map){m.bumpMap=m.map;m.bumpScale=m===mats.land?.085:.038;m.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());m.needsUpdate=true}
}
export function canvasGrade(c,W,H,weather){
 if(weather==='night')return; c.save();let g=c.createLinearGradient(0,H*.15,W,H);g.addColorStop(0,weather==='dawn'?'rgba(255,191,122,.09)':'rgba(255,244,211,.035)');g.addColorStop(.6,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(31,63,45,.09)');c.fillStyle=g;c.fillRect(0,0,W,H);
 let vignette=c.createRadialGradient(W*.52,H*.47,Math.min(W,H)*.34,W*.52,H*.47,Math.max(W,H)*.72);vignette.addColorStop(0,'rgba(12,26,18,0)');vignette.addColorStop(1,'rgba(11,32,21,.17)');c.fillStyle=vignette;c.fillRect(0,0,W,H);c.restore();
}
