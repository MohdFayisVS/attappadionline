// Virtual-world coordinates only. The places are mapped OSM POIs, not fabricated shops.
const CATEGORIES={
 bus_stop:['🚌','Bus stop','ബസ് സ്റ്റോപ്പ്','#e6bf4c'],bus_station:['🚌','Bus station','ബസ് സ്റ്റാൻഡ്','#e6bf4c'],
 school:['▤','School','സ്കൂൾ','#78c6db'],hospital:['✚','Hospital','ആശുപത്രി','#f28c91'],police:['◆','Police','പോലീസ്','#879fe3'],
 hotel:['⌂','Hotel','ഹോട്ടൽ','#f0a36e'],restaurant:['●','Food','ഭക്ഷണം','#f0a36e'],cafe:['●','Cafe','കഫേ','#f0a36e'],
 shop:['▣','Shop','ഷോപ്പ്','#c8a4e9'],bank:['₹','Bank','ബാങ്ക്','#a4c8dc'],atm:['₹','ATM','എടിഎം','#a4c8dc'],pharmacy:['✚','Pharmacy','ഫാർമസി','#f28c91'],clinic:['✚','Clinic','ക്ലിനിക്ക്','#f28c91'],post_office:['✉','Post office','പോസ്റ്റ് ഓഫീസ്','#e6bf4c'],marketplace:['▣','Market','മാർക്കറ്റ്','#c8a4e9'],fuel:['⛽','Fuel','പെട്രോൾ പമ്പ്','#e6c275'],attraction:['✦','Place','സ്ഥലം','#aedb92'],village:['●','Village','ഊര് / ഗ്രാമം','#aad98f'],town:['●','Town','ടൗൺ','#aad98f'],
};
const svgNS='http://www.w3.org/2000/svg';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function category(type,lang='en'){let a=CATEGORIES[type]||CATEGORIES.shop;return {icon:a[0],name:a[lang==='ml'?2:1],color:a[3]}}
export function makePlaces(raw,stops,sample){
 const out=[],seen=new Set();for(let row of raw||[]){if(!Array.isArray(row)||row.length<5||!row.slice(0,3).every(Number.isFinite)||!row[3])continue;
  let [d,x,z,name,type]=row;name=String(name).trim().slice(0,140);type=String(type);if(!name||d<0)continue;let key=name.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'');if(seen.has(key))continue;seen.add(key);const q=sample(d),off=Math.hypot(x-q.x,z-q.z);out.push({id:'p'+out.length,d,x,z,name,type,off});}
 for(let s of stops){let q=sample(s.d);out.push({id:'s'+s.id,d:s.d,x:q.x+q.nx*7,z:q.z+q.nz*7,name:s.name,ml:s.ml,type:'bus_stop',station:true,off:0})}
 return out.sort((a,b)=>a.d-b.d);
}
export const label=(p,lang)=>lang==='ml'?(p.ml||p.name):p.name;
export const placeDistance=(p,d)=>Math.hypot(p.d-d,p.off||0);
export const nearby=(places,d,extent=3500)=>places.filter(p=>placeDistance(p,d)<=extent).sort((a,b)=>placeDistance(a,d)-placeDistance(b,d)).slice(0,30);
export const distanceLabel=m=>Math.abs(m)>=1000?(Math.abs(m)/1000).toFixed(1)+' km':Math.round(Math.abs(m))+' m';
function node(tag,attrs={},text=null){const n=document.createElementNS(svgNS,tag);for(let [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text!==null)n.textContent=text;return n}
export function drawExploreMap(svg,{sample,places,d,lat=0,extent=3000,total,full=false,lang='en',selected=null,onSelect=()=>{}}){
 const w=700,h=430,start=full?0:Math.max(0,d-extent),end=full?total:Math.min(total,d+extent),dots=[];
 const n=full?300:160;for(let i=0;i<=n;i++)dots.push(sample(start+(end-start)*i/n));
 const shown=full?places.filter(p=>p.station):[...new Map([...nearby(places,d,extent),...places.filter(p=>p.station&&p.d>=start&&p.d<=end),...places.filter(p=>p.id===selected)].map(p=>[p.id,p])).values()];
 const player=sample(d),pos={x:player.x+player.nx*lat,z:player.z+player.nz*lat};
 let xs=dots.map(p=>p.x).concat(shown.map(p=>p.x),pos.x),zs=dots.map(p=>p.z).concat(shown.map(p=>p.z),pos.z),xmin=Math.min(...xs),xmax=Math.max(...xs),zmin=Math.min(...zs),zmax=Math.max(...zs);
 const scale=Math.min((w-80)/Math.max(220,xmax-xmin),(h-70)/Math.max(220,zmax-zmin)),ox=(w-(xmax-xmin)*scale)/2,oy=(h-(zmax-zmin)*scale)/2,m=p=>[ox+(p.x-xmin)*scale,oy+(p.z-zmin)*scale];
 svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.replaceChildren(node('rect',{width:w,height:h,rx:15,fill:'#122c23'}));
 for(let i=35;i<w;i+=35)svg.append(node('line',{x1:i,y1:0,x2:i,y2:h,stroke:'#315448','stroke-width':.5}));for(let i=35;i<h;i+=35)svg.append(node('line',{x1:0,y1:i,x2:w,y2:i,stroke:'#315448','stroke-width':.5}));
 const road=dots.map(p=>m(p).join(',')).join(' ');svg.append(node('polyline',{points:road,fill:'none',stroke:'#9db296','stroke-width':7,'stroke-linejoin':'round','stroke-linecap':'round'}),node('polyline',{points:road,fill:'none',stroke:'#e6efc8','stroke-width':3,'stroke-linejoin':'round','stroke-linecap':'round'}));
 for(let p of shown){let [x,y]=m(p),cat=category(p.type,lang),radius=svg.clientWidth<450?16:11,g=node('g',{role:'button',tabindex:0,'aria-label':label(p,lang),style:'cursor:pointer'});
  g.append(node('circle',{cx:x,cy:y,r:p.id===selected?radius+4:radius,fill:cat.color,stroke:p.id===selected?'#fff':'#143b2b','stroke-width':p.id===selected?4:2}),node('text',{x,y:y+radius*.36,'text-anchor':'middle','font-size':radius*1.2,'font-family':'Arial,sans-serif',fill:'#1c3227'},cat.icon));
  if(p.station||p.id===selected){let tx=clamp(x+14,10,w-120),ty=clamp(y+4,13,h-8);g.append(node('text',{x:tx,y:ty,'font-size':13,fill:'#fff','paint-order':'stroke',stroke:'#152b23','stroke-width':3,'font-family':'Anek,Arial'},label(p,lang).slice(0,28)))}
  g.addEventListener('click',()=>onSelect(p));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(p)}});svg.append(g)}
 let [px,py]=m(pos);svg.append(node('circle',{cx:px,cy:py,r:12,fill:'#9ce9ff',opacity:.3}),node('circle',{cx:px,cy:py,r:6,fill:'#52d7ff',stroke:'#fff','stroke-width':2}),node('text',{x:px+12,y:py-12,fill:'#d5f8ff','font-size':13,'paint-order':'stroke',stroke:'#102921','stroke-width':3},lang==='ml'?'നിങ്ങൾ':'You'));
 svg.append(node('text',{x:22,y:24,fill:'#c7ddc7','font-size':13},'▲ N'),node('line',{x1:20,y1:h-20,x2:20+Math.min(100,500*scale),y2:h-20,stroke:'#c7ddc7','stroke-width':2}),node('text',{x:20,y:h-27,fill:'#c7ddc7','font-size':11},Math.round(Math.min(100/scale,500))+' m'));
}
