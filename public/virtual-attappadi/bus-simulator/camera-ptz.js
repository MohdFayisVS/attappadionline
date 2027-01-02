// Gesture PTZ: target values ease toward the current camera for stable driving.
export const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
const TAU=Math.PI*2;
export const wrapAngle=x=>Math.atan2(Math.sin(x),Math.cos(x));
export function makePTZ({canvas,active,onWalkPan,isWalking,resetWalk,readout,toggle,panel}){
 const p={pan:0,tilt:0,zoom:1,targetPan:0,targetTilt:0,targetZoom:1};
 let pointers=new Map(),prior=null,shown=false;
 const sample=()=>{const arr=[...pointers.values()];if(!arr.length)return null;
  if(arr.length===1)return {x:arr[0].x,y:arr[0].y,d:0,count:1};
  const [a,b]=arr;return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(15,Math.hypot(a.x-b.x,a.y-b.y)),count:2};
 };
 const refresh=()=>{if(!readout)return;const pan=isWalking()?onWalkPan(0):p.targetPan;
  readout.textContent=Math.round(wrapAngle(pan)*180/Math.PI)+'°  ·  '+Math.round(p.targetTilt*180/Math.PI)+'°  ·  '+p.targetZoom.toFixed(1)+'×';
 };
 function panBy(n){if(isWalking())onWalkPan(n);else p.targetPan=wrapAngle(p.targetPan+n)}
 function tiltBy(n){p.targetTilt=limit(p.targetTilt+n,-.64,.64)}
 function zoomBy(n){p.targetZoom=limit(p.targetZoom*n,.65,2.6)}
 function action(name){
  if(!active())return;
  if(name==='left')panBy(.2);if(name==='right')panBy(-.2);if(name==='up')tiltBy(.12);if(name==='down')tiltBy(-.12);if(name==='in')zoomBy(1.18);if(name==='out')zoomBy(1/1.18);if(name==='reset')reset(true);
  refresh();
 }
 function reset(resetDirection=false){p.pan=p.targetPan=0;p.tilt=p.targetTilt=0;p.zoom=p.targetZoom=1;pointers.clear();prior=null;if(resetDirection&&isWalking())resetWalk();refresh()}
 function update(dt){const a=1-Math.exp(-Math.min(dt,.15)*10);p.pan=wrapAngle(p.pan+wrapAngle(p.targetPan-p.pan)*a);p.tilt+=(p.targetTilt-p.tilt)*a;p.zoom+=(p.targetZoom-p.zoom)*a;if(Math.abs(p.zoom-p.targetZoom)<.001)p.zoom=p.targetZoom;}
 function setPanel(open){shown=open;panel.classList.toggle('hidden',!shown);toggle.setAttribute('aria-expanded',String(shown));refresh()}
 canvas.addEventListener('pointerdown',e=>{if(!active()||e.button>0)return;e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);prior=sample()});
 canvas.addEventListener('pointermove',e=>{if(!active()||!pointers.has(e.pointerId))return;e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});let n=sample();if(prior&&n&&prior.count===n.count){panBy(-(n.x-prior.x)*.007);tiltBy((n.y-prior.y)*.006);if(n.count===2&&prior.d>0)zoomBy(n.d/prior.d);refresh()}prior=n});
 const release=e=>{pointers.delete(e.pointerId);prior=sample()};
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,release);
 canvas.addEventListener('wheel',e=>{if(!active())return;e.preventDefault();zoomBy(Math.exp(-e.deltaY*.0018));refresh()},{passive:false});
 canvas.addEventListener('dblclick',e=>{if(active()){e.preventDefault();reset(true)}});
 toggle.addEventListener('click',()=>{if(active())setPanel(!shown)});
 panel.querySelectorAll('[data-ptz]').forEach(b=>b.addEventListener('click',()=>action(b.dataset.ptz)));
 window.addEventListener('keydown',e=>{if(!active()||e.ctrlKey||e.altKey||e.metaKey||['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))return;
  const a={j:'left',l:'right',i:'up',k:'down','+':'in','=':'in','-':'out','0':'reset'}[e.key.toLowerCase()];if(a){e.preventDefault();action(a)}});
 function clear(){pointers.clear();prior=null;setPanel(false)}
 return {p,reset,update,clear,refresh,action};
}
