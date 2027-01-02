const phrases={hello:'Hello!','nice-drive':'Nice drive!','thanks':'Thank you!','safe-travels':'Safe travels!','wait-here':'Wait here','goodbye':'Goodbye!'};
// No geolocation, cookies, local storage or real names. No networking before Join.
export function makeVirtualPresence({getPosition,onPeers=()=>{},endpoint='/api/virtual-presence',onState=()=>{}}){
 let key=null,id=null,timer=null,epoch=0,pending=null,busy=false,lastSend=0;
 const request=async(route,body={},token=key)=>{
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),6000);
  try{const r=await fetch(endpoint+'/'+route,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),credentials:'omit',cache:'no-store',signal:controller.signal});const data=await r.json();if(!r.ok)throw new Error(data.error||'Unavailable');return data}finally{clearTimeout(timeout)}
 };
 const leave=()=>{const old=key;++epoch;key=id=null;clearInterval(timer);timer=null;pending=null;busy=false;onPeers([]);onState('offline');if(old)void request('leave',{},old).catch(()=>{})};
 async function tick(){if(!key||busy)return;const snap=getPosition();if(!snap){leave();return}busy=true;const e=epoch,k=key,phrase=pending;pending=null;
  try{const result=await request('sync',{position:snap,...(phrase?{phrase}:{})},k);if(e===epoch){onPeers(result.peers);onState('online',id,result.peers.length)}}catch{if(e===epoch)leave()}finally{if(e===epoch)busy=false}
 }
 async function join(){if(key)return;const e=++epoch;onState('connecting');try{const r=await request('join',{},null);if(e!==epoch){void request('leave',{},r.key).catch(()=>{});return}key=r.key;id=r.id;onState('online',id,0);timer=setInterval(tick,2000);void tick()}catch{if(e===epoch){onState('unavailable')}}}
 function say(phrase){if(!key||!Object.hasOwn(phrases,phrase)||Date.now()-lastSend<4500)return false;lastSend=Date.now();pending=phrase;return true}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()});window.addEventListener('pagehide',leave);
 return {join,leave,say,phrases};
}
