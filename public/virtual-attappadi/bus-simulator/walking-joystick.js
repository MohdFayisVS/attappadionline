// Touch joystick for camera-relative pedestrian movement. No game state is stored here.
export function bindWalkingJoystick(element,knob,isActive){
 let pointer=null;const value={forward:0,strafe:0};
 function reset(){if(pointer!==null&&element.hasPointerCapture(pointer))element.releasePointerCapture(pointer);pointer=null;value.forward=value.strafe=0;knob.style.transform='translate(-50%,-50%)';element.classList.remove('active');element.setAttribute('aria-valuetext','Centered')}
 function move(e){const r=element.getBoundingClientRect(),radius=Math.max(1,Math.min(r.width,r.height)*.37),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),factor=len>radius?radius/len:1,x=dx*factor/radius,y=dy*factor/radius,mag=Math.hypot(x,y),dead=.10,gain=mag<=dead?0:(mag-dead)/(1-dead)/mag;
  value.forward=-y*gain;value.strafe=-x*gain;knob.style.transform='translate(calc(-50% + '+(x*radius)+'px),calc(-50% + '+(y*radius)+'px))';element.setAttribute('aria-valuetext','Move '+Math.round(value.forward*100)+'%, side '+Math.round(value.strafe*100)+'%')}
 element.addEventListener('pointerdown',e=>{if(!isActive()||pointer!==null||e.button>0)return;e.preventDefault();pointer=e.pointerId;element.setPointerCapture(pointer);element.classList.add('active');move(e)});
 element.addEventListener('pointermove',e=>{if(e.pointerId===pointer){e.preventDefault();move(e)}});
 for(let ev of ['pointerup','pointercancel','lostpointercapture'])element.addEventListener(ev,e=>{if(e.pointerId===pointer){pointer=null;reset()}});
 window.addEventListener('blur',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
 return {value,reset};
}
