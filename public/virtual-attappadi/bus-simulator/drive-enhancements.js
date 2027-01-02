import {EXTRA_VEHICLES} from './vehicle-expansion.js?v=13';
// Original scenario embellishments. Road defects are simulated, not surveyed.
export const WEATHER={
 day:{top:'#76b5e2',bottom:'#e0e7cb',fog:'#bdcfbf',sun:'#fff2cf',sunPower:2.05,ambient:1.25,far:3400,near:170,rough:.86},
 dawn:{top:'#849ec7',bottom:'#f8c786',fog:'#e6bba1',sun:'#ffc578',sunPower:2.35,ambient:.92,far:2700,near:160,rough:.83},
 mist:{top:'#a6babe',bottom:'#d8dfd8',fog:'#c3d2cd',sun:'#edf3e4',sunPower:.65,ambient:1.22,far:440,near:30,rough:.83},
 rain:{top:'#657e90',bottom:'#becdc6',fog:'#a7bdb9',sun:'#dce8ef',sunPower:.78,ambient:1.08,far:1000,near:60,rough:.34},
 night:{top:'#101c37',bottom:'#30434d',fog:'#243848',sun:'#b9d2ff',sunPower:.22,ambient:.65,far:1100,near:80,rough:.58}
};
export const VEHICLES={
 bus:{capacity:46,startPassengers:6,width:2.6,length:10.5,accel:1.72,max:23,brake:4.5,steer:.22},
 auto:{capacity:3,startPassengers:1,width:1.45,length:3.0,accel:2.35,max:17,brake:5.2,steer:.30},
 ...EXTRA_VEHICLES
};
export function defectsIn(start,end,isGhat){
 const output=[];
 for(let cell=Math.floor(start/31);cell<=Math.floor(end/31);cell++){
  // Stable positions irrespective of frame rate, route chunk, or weather.
  let seed=(cell*2654435761+24691)>>>0;
  const rnd=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
  const d=cell*31+6+rnd()*19, chance=rnd();
  if(d<start||d>=end||!isGhat(d)||chance>.70)continue;
  const side=rnd()>.46?1:-1,lat=side*(.55+rnd()*1.47),long=.55+rnd()*1.15,wide=.28+rnd()*.44;
  output.push({d,lat,long,wide,id:cell,shape:Array.from({length:10},()=>.79+rnd()*.39)});
 }
 return output;
}
export function hitDefect(from,to,lat,vehicle,isGhat,lastId){
 const v=VEHICLES[vehicle]||VEHICLES.bus;
 return defectsIn(Math.min(from,to)-2,Math.max(from,to)+2,isGhat).find(p=>p.id!==lastId&&p.d>=Math.min(from,to)-.35&&p.d<=Math.max(from,to)+.35&&Math.abs(Math.abs(lat-p.lat)-v.width*.37)<p.wide+.18);
}
