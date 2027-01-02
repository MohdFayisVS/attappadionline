// Mode, custom route and localized terminology shared by menu and simulator.
export function readMode(search=location.search){
 const q=new URLSearchParams(search),mode=['walk','drive','transit'].includes(q.get('mode'))?q.get('mode'):'drive';
 const defaults={walk:'places',drive:'challenge',transit:'free'},allowed={walk:['places','free','map'],drive:['challenge','free','custom','map'],transit:['free','custom','map']};
 return {mode,action:allowed[mode].includes(q.get('action'))?q.get('action'):defaults[mode]};
}
export function customRoute(from,to,lang='en'){
 if(!from||!to||from.id===to.id)return null;
 const direction=from.d<to.d?1:-1,both=lang==='ml'?[from.ml,to.ml]:[from.name,to.name];
 return {id:'custom',name:'Custom trip',route:both.join(' → '),start:Math.min(from.d,to.d),end:Math.max(from.d,to.d),fromD:from.d,toD:to.d,dir:direction,destination:to.name,destinationMl:to.ml,fromId:from.id,toId:to.id};
}
