import { randomBytes } from 'node:crypto';
export const PHRASES = Object.freeze(['hello','nice-drive','thanks','safe-travels','wait-here','goodbye']);
const token = () => randomBytes(24).toString('base64url');
export function createPresenceStore({now=Date.now,maxUsers=48,ttl=15000,pace=750,chatPace=4000}={}) {
 const users=new Map();
 const fail=(status,error)=>({status,error});
 function prune(){const t=now();for(const [key,u] of users){if(t-u.last>=ttl)users.delete(key)}}
 function pos(value){if(!value||typeof value!=='object')return null;
  const {d,lat,heading,vehicle}=value;
  if(![d,lat,heading].every(Number.isFinite)||d<0||d>56000||Math.abs(lat)>30||Math.abs(heading)>8||!['bus','auto','car','truck','walk','passenger'].includes(vehicle))return null;
  return {d:Math.round(d*10)/10,lat:Math.round(lat*10)/10,heading:Math.round(heading*100)/100,vehicle};
 }
 function snapshot(key){
  return Array.from(users.values()).filter(u=>u.key!==key&&u.position).map(({id,position,message})=>({id,position,message:message&&now()-message.created<8000?message:null}));
 }
 return {
  join(){prune();if(users.size>=maxUsers)return fail(503,'Room full');const key=token(),id='Guest '+randomBytes(4).toString('hex').toUpperCase();users.set(key,{key,id,last:now(),lastUpdate:-Infinity,lastChat:-Infinity,position:null,message:null});return {status:201,key,id}},
  sync(key,value,phrase){prune();const u=users.get(key);if(!u)return fail(401,'Session expired');const position=pos(value);if(!position)return fail(400,'Invalid simulated position');const t=now();if(t-u.lastUpdate<pace)return fail(429,'Update too fast');if(phrase!==undefined&&(!PHRASES.includes(phrase)||t-u.lastChat<chatPace))return fail(400,'Invalid or too frequent message');u.last=u.lastUpdate=t;u.position=position;if(phrase!==undefined){u.lastChat=t;u.message={phrase,created:t}}return {status:200,peers:snapshot(key)}},
  leave(key){users.delete(key);return {status:200}},
  size(){prune();return users.size}
 }
}
