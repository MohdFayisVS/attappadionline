// Original generic passenger car and medium cargo lorry, not representations of specific registered vehicles.
// Shared polygon models for native WebGL and camera-orbit-compatible Canvas fallback.
export const EXTRA_VEHICLES={
 car:{capacity:4,startPassengers:0,width:1.82,length:4.36,accel:3.05,max:26,brake:6.1,steer:.32},
 truck:{capacity:1,startPassengers:0,width:2.40,length:7.70,accel:1.25,max:19.4,brake:3.9,steer:.19}
};
export const EXTRA_GEARS={car:[0,24,43,63,81,96],truck:[0,12,24,37,49,60,70]};
const CAM={
 car:{back:13,portraitBack:15.5,up:5.6,portraitUp:7,overBack:6,overUp:18,driverZ:.65,driverY:1.20,scenicBack:16,scenicSide:9,scenicUp:17,scenicLook:11},
 truck:{back:18.5,portraitBack:22,up:11.3,portraitUp:12.5,overBack:10,overUp:25,driverZ:2.68,driverY:2.53,scenicBack:23,scenicSide:14,scenicUp:24,scenicLook:17},
 auto:{back:10,portraitBack:12,up:7.5,portraitUp:7.5,overBack:5,overUp:16,driverZ:1.1,driverY:1.56,scenicBack:24,scenicSide:14,scenicUp:26,scenicLook:20},
 bus:{back:19,portraitBack:22,up:12,portraitUp:13.2,overBack:10,overUp:28,driverZ:4.95,driverY:2.64,scenicBack:24,scenicSide:14,scenicUp:26,scenicLook:20}
};
export const vehicleCamera=kind=>CAM[kind]||CAM.bus;
export const hasExpandedVehicle=kind=>Object.hasOwn(EXTRA_VEHICLES,kind);
const mats={
 carPaint:['#46778e',.31,.36],carTrim:['#335364',.44,.25],truckPaint:['#be753c',.43,.18],truckTrim:['#774627',.52,.15],
 tarp:['#667a53',.95,0],tarpShade:['#4c6246',.95,0],rope:['#a9ad8f',1,0],
 glass:['#243d49',.23,.19],glassLight:['#537787',.32,.12],black:['#252e29',.79,.03],tire:['#1c2622',.92,0],wheel:['#889a96',.4,.55],rim:['#55625e',.51,.43],
 chrome:['#b4bbb2',.3,.65],white:['#fff1c0',.28,.09],red:['#a93d32',.35,.05],amber:['#e1a344',.46,.04],plate:['#e4cf9c',.79,0],grille:['#121c1a',.63,.19]
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const sub=(a,b)=>a.map((x,i)=>x-b[i]);const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const avg=v=>v[0].map((_,i)=>v.reduce((n,p)=>n+p[i],0)/v.length);
function face(list,p,mat,center){let mid=avg(p),n=cross(sub(p[1],p[0]),sub(p[2],p[0]));if(dot(n,sub(mid,center))<0){p=p.slice().reverse();n=n.map(x=>-x)}let len=Math.hypot(...n);if(len<1e-8)return;list.push({p,mat,mid,n:n.map(x=>x/len)})}
function prism(list,x,y0,y1,w0,w1,z0,z1,z2,z3,mat,faces={}){
 let v=[[x-w0/2,y0,z0],[x+w0/2,y0,z0],[x+w0/2,y0,z1],[x-w0/2,y0,z1],[x-w1/2,y1,z2],[x+w1/2,y1,z2],[x+w1/2,y1,z3],[x-w1/2,y1,z3]],ctr=avg(v);
 const ids=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]];
 ids.forEach((f,i)=>face(list,f.map(j=>v[j]),faces[i]||mat,ctr));
}
function box(list,w,h,l,x,y,z,m){prism(list,x,y-h/2,y+h/2,w,w,z-l/2,z+l/2,z-l/2,z+l/2,m)}
function wheel(list,x,y,z,r,width,m='tire'){
 let rings=[-1,1].map(s=>Array.from({length:10},(_,i)=>{let a=i*Math.PI/5;return [x+s*width/2,y+Math.cos(a)*r,z+Math.sin(a)*r]})),ctr=[x,y,z];
 face(list,rings[0],m,ctr);face(list,rings[1],m,ctr);
 for(let i=0;i<10;i++){let j=(i+1)%10;face(list,[rings[0][i],rings[1][i],rings[1][j],rings[0][j]],m,ctr)}
}
function buildCar(){
 let l=[];
 prism(l,0,.29,.56,1.76,1.82,-2.10,2.10,-2.18,2.18,'carTrim');
 prism(l,0,.56,1.02,1.82,1.75,-2.18,2.18,-2.06,2.08,'carPaint',{1:'carPaint'});
 prism(l,0,1.02,1.56,1.62,1.34,-1.24,.97,-.81,.55,'glass',{1:'carPaint',2:'glassLight',3:'glassLight'});
 box(l,1.40,.065,1.47,0,1.575,-.12,'carPaint');
 for(let s of [-1,1]){
  box(l,.035,.055,2.26,s*.82,1.025,-.12,'chrome');
  box(l,.055,.55,.065,s*.745,1.29,-.19,'black');box(l,.055,.41,.055,s*.79,1.23,-.90,'carTrim');
  for(let z of [-.62,.38]){box(l,.06,.035,.16,s*.91,.84,z,'chrome');box(l,.025,.30,.02,s*.911,.67,z-.45,'carTrim')}
  box(l,.13,.08,.15,s*.94,1.18,.81,'black');box(l,.15,.13,.21,s*1.01,1.19,.84,'carPaint');
  for(let z of [-1.48,1.41]){wheel(l,s*.81,.34,z,.34,.24);wheel(l,s*.94,.34,z,.20,.036,'wheel');wheel(l,s*.963,.34,z,.075,.023,'rim')}
  box(l,.34,.14,.05,s*.61,.82,2.10,'white');box(l,.32,.12,.06,s*.62,.84,-2.15,'red');
  box(l,.15,.06,.062,s*.70,.72,-2.17,'amber');box(l,.10,.07,.04,s*.72,.48,2.17,'white');
 }
 box(l,1.28,.15,.11,0,.60,2.17,'grille');box(l,1.62,.12,.07,0,.44,2.18,'chrome');box(l,1.56,.13,.08,0,.43,-2.18,'black');
 box(l,.52,.13,.045,0,.64,-2.18,'plate');box(l,.52,.13,.045,0,.63,2.235,'plate');
 return l;
}
function buildTruck(){
 let l=[];
 box(l,1.95,.44,7.68,0,.77,-.01,'black');box(l,2.38,.18,7.55,0,1.01,-.04,'truckTrim');
 // Indian-style compact forward control cab, a covered cargo bed, wheel mudguards and trim.
 box(l,2.36,1.28,2.15,0,1.74,2.66,'truckPaint');
 prism(l,0,2.30,3.16,2.22,2.08,1.57,3.76,1.60,3.67,'truckPaint',{2:'truckTrim',3:'glassLight'});
 box(l,2.42,.14,2.27,0,3.23,2.65,'truckPaint');
 box(l,2.25,.55,5.02,0,1.36,-1.46,'truckPaint');
 prism(l,0,1.63,3.02,2.31,2.12,-3.88,1.39,-3.79,1.31,'tarp',{2:'tarpShade'});
 prism(l,0,3.02,3.27,2.12,1.32,-3.79,1.31,-3.65,1.17,'tarpShade',{1:'tarp'});
 box(l,2.42,.13,.16,0,1.10,-3.86,'chrome');
 box(l,1.54,.31,.08,0,1.60,3.76,'grille');for(let i=0;i<5;i++)box(l,1.46,.03,.035,0,1.48+i*.063,3.815,'chrome');
 box(l,2.36,.18,.14,0,1.04,3.80,'chrome');box(l,2.25,.14,.08,0,1.17,-3.91,'black');
 box(l,.55,.17,.05,0,1.38,-3.91,'plate');box(l,.55,.16,.05,0,1.17,3.90,'plate');
 box(l,.07,.77,.07,0,2.72,3.77,'truckTrim');
 for(let s of [-1,1]){
  box(l,.045,.54,.91,s*1.126,2.61,2.62,'glass');box(l,.05,.062,1.06,s*1.15,2.31,2.62,'chrome');
  box(l,.055,.24,.72,s*1.19,1.05,2.36,'black');box(l,.055,.055,.20,s*1.192,2.13,2.22,'chrome');
  box(l,.30,.055,.30,s*1.23,2.71,3.28,'chrome');box(l,.09,.27,.20,s*1.38,2.72,3.31,'glass');
  for(let z of [-3.2,-2.4,-1.6,-.8,0,.8]){
   box(l,.065,.46,.065,s*1.155,1.37,z,'truckTrim');
   box(l,.035,.08,.07,s*1.18,1.76,z,'rope');
  }
  for(let z of [-2.32,-1.39,2.57]){
   wheel(l,s*1.03,.55,z,.54,.32);wheel(l,s*1.205,.55,z,.30,.045,'wheel');wheel(l,s*1.23,.55,z,.12,.028,'rim');
  }
  box(l,.34,.19,.07,s*.82,1.43,3.78,'white');box(l,.12,.13,.06,s*1.02,1.66,3.79,'amber');
  box(l,.34,.14,.07,s*.83,1.40,-3.93,'red');box(l,.12,.12,.06,s*1.03,1.41,-3.94,'amber');
  box(l,.16,.085,.08,s*.99,1.04,-3.95,'white');
 }
 return l;
}
const models={car:buildCar(),truck:buildTruck()};
export function makeExpandedVehicle(THREE,kind){
 const list=models[kind];if(!list)return new THREE.Group();
 const group=new THREE.Group(),buckets=new Map();
 for(let f of list){if(!buckets.has(f.mat))buckets.set(f.mat,{p:[],n:[]});const b=buckets.get(f.mat);for(let i=1;i<f.p.length-1;i++)for(let j of [0,i,i+1]){b.p.push(...f.p[j]);b.n.push(...f.n)}}
 for(let [key,b] of buckets){
  const m=mats[key],mat=new THREE.MeshStandardMaterial({color:m[0],roughness:m[1],metalness:m[2],...(key==='white'?{emissive:m[0],emissiveIntensity:.25}:key==='red'?{emissive:m[0],emissiveIntensity:.16}:{})});
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));geo.computeBoundingBox();geo.computeBoundingSphere();group.add(new THREE.Mesh(geo,mat))
 }
 return group;
}
function shadeColor(hex,shade){const n=parseInt(hex.slice(1),16),r=clamp(Math.round((n>>16)*shade),0,255),g=clamp(Math.round((n>>8&255)*shade),0,255),b=clamp(Math.round((n&255)*shade),0,255);return 'rgb('+r+','+g+','+b+')'}
export function drawExpandedVehicle(c,kind,q,lat,project,camera,weather='day'){
 const faces=models[kind];if(!faces)return false;
 const base={x:q.x+q.nx*lat,y:q.y+.085,z:q.z+q.nz*lat};
 const ex=(camera.x-base.x)*q.nx+(camera.z-base.z)*q.nz,ey=camera.y-base.y,ez=(camera.x-base.x)*q.tx+(camera.z-base.z)*q.tz,eye=[ex,ey,ez];
 const pr=v=>project(base.x+q.nx*v[0]+q.tx*v[2],base.y+v[1]+(q.slope||0)*v[2]*.6,base.z+q.nz*v[0]+q.tz*v[2]);let visible=[];
 const center=pr([0,0,0]);if(!center)return false;
 const spec=EXTRA_VEHICLES[kind],shadow=[];for(let i=0;i<16;i++){let a=2*Math.PI*i/16,p=pr([Math.sin(a)*spec.width*.71,.015,Math.cos(a)*spec.length*.53]);if(!p){shadow.length=0;break}shadow.push(p)}
 function draw(poly,col){c.beginPath();c.moveTo(poly[0].x,poly[0].y);for(let i=1;i<poly.length;i++)c.lineTo(poly[i].x,poly[i].y);c.closePath();c.fillStyle=col;c.fill()}
 if(shadow.length)draw(shadow,'#12241d63');
 for(let f of faces){if(dot(f.n,sub(eye,f.mid))<=0)continue;const pts=f.p.map(pr);if(pts.some(p=>!p))continue;let depth=pts.reduce((n,p)=>n+p.depth,0)/pts.length;visible.push({f,pts,depth})}
 visible.sort((a,b)=>b.depth-a.depth);
 for(let {f,pts} of visible){let light=.72+.26*Math.max(0,dot(f.n,[-.35,.88,.3]));if(weather==='night'&&!['white','red','amber'].includes(f.mat))light*=.56;if(weather==='rain')light*=.85;if(f.mat==='glass'||f.mat==='glassLight')light+=.065;draw(pts,shadeColor(mats[f.mat][0],light))}
 return true;
}
