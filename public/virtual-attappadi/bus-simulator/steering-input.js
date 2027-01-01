// Pure input math, separate from display and physics.
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function wheelGesture(previous,current,w,angle){
 // Grabbing the rim uses realistic rotation; a swipe through the hub is linear.
 const a=Math.hypot(previous.x,previous.y),b=Math.hypot(current.x,current.y);
 const delta=a>w*.19&&b>w*.19?wrapAngle(Math.atan2(current.y,current.x)-Math.atan2(previous.y,previous.x)):(current.x-previous.x)/Math.max(w,1)*3.6;
 return clamp(angle+delta,-Math.PI*.78,Math.PI*.78);
}
export const wheelInput=angle=>-clamp(angle/(Math.PI*.78),-1,1);
export const wheelAngle=input=>-clamp(input,-1,1)*140.4;
export const ease=(from,to,dt,rate)=>from+(to-from)*(1-Math.exp(-Math.max(0,dt)*rate));
export function chooseQuality(scale,average,mode,minimum=.58){
 if(mode!=='auto')return mode==='low'?Math.max(minimum,.70):1;
 if(average>.034)return Math.max(minimum,scale*.87);
 if(average<.022)return Math.min(1,scale+.07);
 return scale;
}
