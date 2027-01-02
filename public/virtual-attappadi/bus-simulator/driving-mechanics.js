import {EXTRA_GEARS} from './vehicle-expansion.js?v=13';
// Game mechanics only. Fares and target times are fictional, not transit schedules.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const gearLimits={bus:[0,15,29,43,58,72,83],auto:[0,16,30,45,61],...EXTRA_GEARS};
export function nextGear(current,delta,vehicle,speed,clutch){
 if(!clutch)return {gear:current,reason:'Hold clutch to change gear'};
 const max=gearLimits[vehicle].length-1,g=clamp(current+delta,-1,max);
 if(g<0&&Math.abs(speed)>2)return {gear:current,reason:'Stop before engaging reverse'};
 if(current<0&&Math.abs(speed)>2)return {gear:current,reason:'Stop before leaving reverse'};
 if(g>0&&speed>gearLimits[vehicle][g]+12)return {gear:current,reason:'Slow down before downshifting'};
 return {gear:g,reason:''};
}
export function driveForce(vehicle,stage,speed,throttle,clutch){
 if(stage===0||clutch||!throttle)return 0;
 if(stage<0)return -1.05*throttle*Math.max(.1,1-Math.abs(speed)/17);
 const top=gearLimits[vehicle][stage]||gearLimits[vehicle].at(-1),prev=gearLimits[vehicle][stage-1]||0,low=stage===1?0:Math.max(0,prev-13);
 const ratio=clamp((top-Math.abs(speed))/Math.max(8,top-low),0,1);
 const lug=stage===1?1:clamp((Math.abs(speed)+4)/Math.max(6,low),.09,1);
 return (vehicle==='car'?3.45:vehicle==='truck'?1.75:vehicle==='auto'?2.65:2.2)*(.35+.65*ratio)*lug*throttle*(Math.abs(speed)>top+2?0:1);
}
export function gameFare(vehicle,boarded){return Math.max(0,boarded)*(vehicle==='bus'?12:vehicle==='auto'?20:0)}
export function targetSeconds(start,d,stopIndex=0){return Math.max(20,(d-start)/7.1+14+stopIndex*12)}
export function jerkComfort(comfort,accel,steer,speed,dt){
 const penalty=Math.max(0,Math.abs(accel)-2.55)*.8+Math.max(0,Math.abs(steer)*speed-20)*.026;
 return clamp(comfort+(penalty>0?-penalty:.16)*dt,0,100);
}
export function formatClock(sec){let m=Math.floor(sec/60),s=Math.floor(sec%60);return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')}
// Thin broken edge repairs and patch geometry generated from an original seed.
export function roughPatches(start,end,isGhat){
 const res=[];
 for(let i=Math.floor(start/14);i<=Math.floor(end/14);i++){
  let seed=(i*19349663+77071)>>>0;const r=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
  const d=i*14+r()*5+2;
  if(d<start||d>=end||!isGhat(d))continue;
  const side=r()>.5?1:-1;
  res.push({d,side,length:1.8+r()*3.5,width:.18+r()*.48,shade:r()>.5,variation:r()});
 }
 return res;
}
