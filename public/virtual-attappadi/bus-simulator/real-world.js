export function makeRealWorld({THREE,meta,cover,real,sample,heightAt,curvature,seedRand,instanced}){
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),mix=(a,b,t)=>a+(b-a)*t;
 const CHUNK=360,colors={10:'#4b6239',20:'#7c824c',30:'#829253',40:'#8b985a',50:'#a59c82',60:'#9b8065',80:'#466e77',90:'#5f7b57'};
 const treesCache=new Map(),buckets=new Map(),buildingCells=new Map(),nearCache=new Map();
 for(const key of ['buildings','roads','waters','poi'])for(const x of real[key]){const i=Math.floor(x[0]/CHUNK);let b=buckets.get(i);if(!b){b={buildings:[],roads:[],waters:[],poi:[]};buckets.set(i,b)}b[key].push(x)}
 for(const b of real.buildings){
  let ix=Math.floor(b[1]/22),iz=Math.floor(b[2]/22),key=ix+','+iz;
  if(!buildingCells.has(key))buildingCells.set(key,[]);buildingCells.get(key).push(b)
 }
 function near(key,d,extent=850){const a=Math.floor((d-extent)/CHUNK),b=Math.floor((d+extent)/CHUNK),k=key+':'+a+':'+b; if(nearCache.has(k))return nearCache.get(k);let list=[];for(let i=Math.max(0,a);i<=b;i++)list.push(...(buckets.get(i)?.[key]||[]));if(nearCache.size>18)nearCache.clear();nearCache.set(k,list);return list}
 function coverAt(x,z){let xi=clamp(Math.round((x-meta.x0)/meta.spacing),0,meta.nx-1),zi=clamp(Math.round((z-meta.z0)/meta.spacing),0,meta.nz-1);return cover[zi*meta.nx+xi]||30}
 function nearHouse(x,z){let ix=Math.floor(x/22),iz=Math.floor(z/22);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){for(let f of buildingCells.get((ix+a)+','+(iz+b))||[]){if(Math.hypot(x-f[1],z-f[2])<Math.max(4,Math.min(18,Math.hypot(f[3],f[4])*.51)))return true}}return false}
 function landHex(x,z){return colors[coverAt(x,z)]||'#7d8855'}
 function landColor(x,z,y,variation=0){let c=new THREE.Color(landHex(x,z));let shadow=clamp((y-heightAt(x-34,z+28))*.004,-.20,.16);c.multiplyScalar(1+variation+shadow);return c}
 function isBridge(d){return real.bridges.some(b=>d>=b.start&&d<=b.end)}
 function halfWidth(d){let k=Math.abs(curvature(d));return 3.38+clamp((k-.008)*22,0,1.05)}
 function edge(d,side){const p=sample(d),w=halfWidth(d),x=p.x+p.nx*side*(w+6),z=p.z+p.nz*side*(w+6),y=heightAt(x,z),slope=y-p.y;return {slope,bridge:isBridge(d),rail:isBridge(d)||slope<-3.0,cut:slope>3.0}}
 function makeTrees(idx){
  if(treesCache.has(idx))return treesCache.get(idx);
  let start=idx*CHUNK,end=Math.min(meta.distance,start+CHUNK),rnd=seedRand((idx+17)*9707),res=[];
  if(start>=meta.distance||end<0)return res;
  for(let d=Math.max(0,start+3);d<end;d+=12){let p=sample(d);
   for(let side of [-1,1])for(let row=0;row<3;row++){
    let off=side*(row===0?7+rnd()*13:row===1?22+rnd()*24:50+rnd()*50),along= p.tx*(rnd()-.5)*9,x=p.x+p.nx*off+along,z=p.z+p.nz*off+p.tz*(rnd()-.5)*9;
    let land=coverAt(x,z),chance=land===10?(row===0?.93:row===1?.85:.62):land===20?.30:land===40?.17:land===30?.13:land===50?.08:.02;
    if(rnd()>chance||nearHouse(x,z))continue;
    // Do not place vegetation into the roadway of the next switchback.
    let tooClose=false;
    for(let a=-120;a<=120;a+=12){if(Math.abs(a)<12)continue;let rp=sample(d+a);if(Math.hypot(rp.x-x,rp.z-z)<5){tooClose=true;break}}
    if(tooClose)continue;
    let y=heightAt(x,z),height=land===10?8+rnd()*7:land===40||land===50?7+rnd()*6:4+rnd()*5;
    let kind=land===10?(rnd()>.55?1:0):rnd()>.45?2:0;
    if(land===10&&p.y<220&&rnd()>.87)kind=2;
    if(row===0&&Math.abs(y-p.y)>16)continue;
    res.push({x,y,z,h:height,kind,yaw:rnd()*Math.PI,scale:.76+rnd()*.40})
   }
  }
  if(treesCache.size>45)treesCache.delete(treesCache.keys().next().value);treesCache.set(idx,res);return res;
 }
 function trees(d,extent=860){let res=[];for(let j=Math.max(0,Math.floor((d-extent)/CHUNK));j<=Math.floor((d+extent)/CHUNK);j++)res.push(...makeTrees(j));return res}
 function nearestRoad(d,x,z){let best=Infinity,bd=d;for(let dd=Math.max(0,d-250);dd<=Math.min(meta.distance,d+250);dd+=8){let p=sample(dd),a=Math.hypot(p.x-x,p.z-z);if(a<best){best=a;bd=dd}}return {distance:best,d:bd}}
 function surfaceY(d,x,z,water=false){const near=nearestRoad(d,x,z);let y=heightAt(x,z);if(near.distance<12&&!water)y=mix(sample(near.d).y,y,clamp((near.distance-3)/8,0,1));if(water&&near.distance<9)y=Math.min(y,sample(near.d).y-2.0);return y+.065}
 const loader=new THREE.TextureLoader(),treeImages=[0,1,2].map(i=>{let img=new Image();img.src='./assets/tree-'+i+'.webp';return img});
 let treeMats=[],terrainTexture,roadTexture,structureMat,waterMat,minorRoadMat;
 function texture(path,repeat){let tx=loader.load(path);tx.colorSpace=THREE.SRGBColorSpace;tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.anisotropy=4;if(repeat)tx.repeat.set(1,1);return tx}
 function initMats(){if(treeMats.length)return;
  terrainTexture=texture('./assets/terrain-detail.jpg',true);roadTexture=texture('./assets/road-detail.jpg',true);
  treeMats=[0,1,2].map(i=>{let tx=loader.load('./assets/tree-'+i+'.webp');tx.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshStandardMaterial({map:tx,side:THREE.DoubleSide,alphaTest:.44,transparent:false,roughness:1,depthWrite:true})});
  structureMat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.88});
  waterMat=new THREE.MeshStandardMaterial({color:'#567c80',roughness:.42,metalness:.08,side:THREE.DoubleSide});
  minorRoadMat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.92,map:roadTexture});
 }
 function materials(){initMats();return {terrainTexture,roadTexture}}
 function builder(){let p=[],c=[],u=[],color=new THREE.Color();return {tri(a,b,d,col){color.set(col);for(let q of [a,b,d]){p.push(...q);c.push(color.r,color.g,color.b);u.push(q[0]*.25,q[2]*.25)}},quad(a,b,d,e,col){this.tri(a,b,d,col);this.tri(a,d,e,col)},make(mat){if(!p.length)return null;let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.computeVertexNormals();return new THREE.Mesh(g,mat)}}}
 function buildGeometry(items){
  let b=builder();const wall=['#c3bba5','#ddd3b8','#cbbdac','#b9c5b4','#d4c9b7','#c9b3a6','#c1b1a8'],roof=['#934d39','#a45b43','#776a56','#8a8171','#a8a599','#805241'];
  for(let f of items){
   let [d,x,z,w,l,yaw,h,typ,src,ring]=f;let rnd=seedRand(Math.abs(Math.round(x*37+z*83))+31),bottom=heightAt(x,z),top=bottom+h;
   if(!ring||ring.length<3)continue;
   let p=ring.map(pt=>[pt[0],pt[1]]);let tri=THREE.ShapeUtils.triangulateShape(p.map(pt=>new THREE.Vector2(pt[0],pt[1])),[]);
   let wc=wall[Math.floor(rnd()*wall.length)],rc=roof[Math.floor(rnd()*roof.length)];
   for(let i=0;i<p.length;i++){
    let a=p[i],v=p[(i+1)%p.length],ay=Math.min(top-.6,heightAt(a[0],a[1])-.55),vy=Math.min(top-.6,heightAt(v[0],v[1])-.55);
    let len=Math.hypot(v[0]-a[0],v[1]-a[1]);b.quad([a[0],ay,a[1]],[v[0],vy,v[1]],[v[0],top,v[1]],[a[0],top,a[1]],wc);
    // Painted lower plinth and windows on longer facade edges. Heights/styles are approximations.
    const normalX=(v[1]-a[1])/(len||1)*.032,normalZ=-(v[0]-a[0])/(len||1)*.032;
    if(len>3.2){let n=clamp(Math.floor(len/2.6),1,8);let rows=clamp(Math.floor(h/3.3),1,6);for(let f=0;f<rows;f++)for(let j=0;j<n;j++){
     let t=(j+.5)/n,half=Math.min(.16,.65/len),a0=t-half,a1=t+half,xx0=mix(a[0],v[0],a0)+normalX,zz0=mix(a[1],v[1],a0)+normalZ,xx1=mix(a[0],v[0],a1)+normalX,zz1=mix(a[1],v[1],a1)+normalZ,yy=bottom+1.05+f*2.9;
     if(yy+.90>top-.08)continue;b.quad([xx0,yy,zz0],[xx1,yy,zz1],[xx1,yy+.96,zz1],[xx0,yy+.96,zz0],'#314945')
    }}
   }
   // Mapped footprints, with a softly pitched roof only where the simplified footprint is small.
   const pitched=!typ&&p.length<=8&&w<13&&l<20&&rnd()>.35;
   if(pitched){
    let sx=Math.sin(yaw),sz=Math.cos(yaw),nx=sz,nz=-sx;
    let ridge0=[x-sx*l*.50,top+1.25,z-sz*l*.50],ridge1=[x+sx*l*.50,top+1.25,z+sz*l*.50];
    let L0=[ridge0[0]-nx*w*.53,top,ridge0[2]-nz*w*.53],L1=[ridge1[0]-nx*w*.53,top,ridge1[2]-nz*w*.53],R0=[ridge0[0]+nx*w*.53,top,ridge0[2]+nz*w*.53],R1=[ridge1[0]+nx*w*.53,top,ridge1[2]+nz*w*.53];
    b.quad(L0,L1,ridge1,ridge0,rc);b.quad(ridge0,ridge1,R1,R0,rc);b.tri(L0,R0,ridge0,wc);b.tri(L1,R1,ridge1,wc);
   }else for(let t of tri)b.tri([p[t[0]][0],top+.12,p[t[0]][1]],[p[t[1]][0],top+.12,p[t[1]][1]],[p[t[2]][0],top+.12,p[t[2]][1]],rc);
  }return b.make(structureMat)
 }
 function lineWidth(type,water){return water?(type===1?5.0:type===2?1.7:1.2):(type===1?2.7:type===2?1.2:1.7)}
 function lineMesh(items,water=false){
  let b=builder();for(let [d,typ,pts] of items){
   if(pts.length<2)continue;const wd=lineWidth(typ,water);let q=[];
   for(let k=0;k<pts.length;k++){
    const a=pts[k],p=pts[Math.max(0,k-1)],v=pts[Math.min(pts.length-1,k+1)],dx=v[0]-p[0],dz=v[1]-p[1],n=Math.hypot(dx,dz)||1,nx=dz/n,nz=-dx/n;
    let y=surfaceY(d,a[0],a[1],water);q.push([[a[0]+nx*wd,y,a[1]+nz*wd],[a[0]-nx*wd,y,a[1]-nz*wd]])
   }
   for(let k=0;k<q.length-1;k++){let col=water?'#6f9691':typ===2?'#a18a64':'#4e5150';b.quad(q[k][0],q[k][1],q[k+1][1],q[k+1][0],col)}
  }return b.make(water?waterMat:minorRoadMat)
 }
 function renderChunk(idx,g,mats){
  initMats();let data=buckets.get(idx),veg=makeTrees(idx),add=m=>{if(m)g.add(m)};
  if(data){add(lineMesh(data.waters,true));add(lineMesh(data.roads,false));add(buildGeometry(data.buildings))}
  for(let k=0;k<3;k++){
   let items=veg.filter(x=>x.kind===k).flatMap(x=>[{x:x.x,y:x.y,z:x.z,sx:x.h*.72*x.scale,sy:x.h,sz:1,yaw:x.yaw},{x:x.x,y:x.y,z:x.z,sx:x.h*.72*x.scale,sy:x.h,sz:1,yaw:x.yaw+Math.PI/2}]);
   // Trees use hand-built tropical foliage billboards, rooted using real classified terrain.
   add(instanced(new THREE.PlaneGeometry(1,1).translate(0,.5,0),treeMats[k],items))
  }
  let rails=[],posts=[],cuts=builder(),start=idx*CHUNK,end=Math.min(meta.distance,start+CHUNK);
  for(let d=start+5;d<end-4;d+=7){
   let p=sample(d),p2=sample(Math.min(end,d+7)),w=halfWidth(d);
   for(let side of [-1,1]){
    let e=edge(d,side),e2=edge(d+5,side),x=p.x+p.nx*side*(w+.6),z=p.z+p.nz*side*(w+.6);
    if(e.rail||e2.rail){
     posts.push({x,y:p.y+.40,z,yaw:p.yaw,sx:1,sy:1,sz:1});
     if(e.bridge)rails.push({x,y:p.y+.80,z,sx:1,sy:1.2,sz:7.3,yaw:p.yaw});
     else rails.push({x,y:p.y+.73,z,sx:1,sy:.80,sz:7.3,yaw:p.yaw});
    }
    // Steep terrain cuts are represented as shaded rock banks; the position follows terrain grade.
    if(e.cut&&e2.cut&&!e.bridge){let h=Math.min(7.5,Math.max(1.5,e.slope*.52)),h2=Math.min(7.5,Math.max(1.5,e2.slope*.52));
     let o1=side*(w+1.3),o2=side*(halfWidth(d+7)+1.3),p0=[p.x+p.nx*o1,p.y-.15,p.z+p.nz*o1],p1=[p2.x+p2.nx*o2,p2.y-.15,p2.z+p2.nz*o2];
     let a=[p0[0]+p.nx*side*.9,p.y+h,p0[2]+p.nz*side*.9],b=[p1[0]+p2.nx*side*.9,p2.y+h2,p1[2]+p2.nz*side*.9];
     cuts.quad(p0,p1,b,a,Math.floor(d/7)%2?'#766b57':'#827361')
    }
   }
  }
  add(instanced(new THREE.BoxGeometry(.15,.90,.16),mats.post,posts));add(instanced(new THREE.BoxGeometry(.16,.22,1),mats.rail,rails));add(cuts.make(structureMat));
 }
 function descriptor(d){let p=real.poi.filter(x=>Math.abs(x[0]-d)<135&&(x[4]!=='place_of_worship')).sort((a,b)=>Math.abs(a[0]-d)-Math.abs(b[0]-d))[0];
  let s=meta.stops.reduce((a,b)=>Math.abs(b.d-d)<Math.abs(a.d-d)?b:a);
  if(s&&Math.abs(s.d-d)<360)return s.name;
  if(p)return p[3];
  if(d>=meta.scenarios[0].start-1600&&d<=meta.scenarios[0].end-400)return 'Attappadi Churam';
  if(d<meta.stops[1].d)return 'Mannarkkad · Mukkali road';
  if(d<meta.stops[3].d)return 'Mukkali · Agali road';
  return 'Agali · Anaikkatti road';
 }
 return {coverAt,landHex,landColor,isBridge,halfWidth,edge,trees,treeImages,near,materials,renderChunk,descriptor,surfaceY,lineWidth};
}
