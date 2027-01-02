import {makeVirtualPresence} from './presence-client.js?v=13';
// All positions are simulated corridor coordinates. Joining is opt-in.
const $=id=>document.getElementById(id),rad=x=>Math.atan2(Math.sin(x),Math.cos(x));
export function installGamePresence({THREE,scene,sample,getState,getDistance,getHeading,isFallback,onOpen,onClose,tr=x=>x}){
 let peers=[],models=new Map(),active=false,online=false;
 const labels={hello:'Hello!','nice-drive':'Nice drive!','thanks':'Thank you!','safe-travels':'Safe travels!','wait-here':'Wait here','goodbye':'Goodbye!'};
 function createRow(text){const a=document.createElement('div');a.textContent=text;return a}
 const client=makeVirtualPresence({getPosition(){
  const s=getState();if(!['play','paused'].includes(s.mode))return null;
  return {d:s.d,lat:s.lat*(s.walking?1:(s.dir||1)),heading:rad(getHeading()),vehicle:s.passengerRiding?'passenger':s.walking?'walk':s.vehicle};
 },onPeers(items){
  peers=items;const l=$('peerList'),m=$('socialMessages');l.replaceChildren();m.replaceChildren();
  const near=items.filter(p=>Math.abs(p.position.d-getState().d)<1500);for(const peer of near){
   l.append(createRow(peer.id+' · '+Math.round(Math.abs(peer.position.d-getState().d))+' m'));
   if(peer.message&&labels[peer.message.phrase])m.append(createRow(peer.id+': '+tr(labels[peer.message.phrase])));
  }
  if(!near.length)l.append(createRow(tr('No other guests nearby.')));
 },onState(mode,id,count){
  active=mode==='online'||mode==='connecting';online=mode==='online';
  $('socialStatus').textContent=online?id+' · '+count+' '+tr('other guests online'):mode==='connecting'?tr('Joining…'):mode==='unavailable'?tr('Shared world unavailable'):tr('Offline');
  $('joinWorld').classList.toggle('hidden',active);$('leaveWorld').classList.toggle('hidden',!active);$('socialPhrases').classList.toggle('hidden',!online);$('worldSocialOpen').classList.toggle('active',online);
 }});
 $('worldSocialOpen').onclick=()=>onOpen();$('closeWorldSocial').onclick=()=>onClose();
 $('joinWorld').onclick=()=>client.join();$('leaveWorld').onclick=()=>client.leave();
 const buttons=$('socialPhrases');buttons.replaceChildren();for(let [key,lab] of Object.entries(labels)){const b=document.createElement('button');b.textContent=tr(lab);b.onclick=()=>{if(client.say(key)){b.disabled=true;setTimeout(()=>b.disabled=false,4500)}};buttons.append(b)}
 function location(p){if(!p||p.d<0||p.d>getDistance())return null;const q=sample(p.d);return {x:q.x+q.nx*p.lat,y:q.y+.15,z:q.z+q.nz*p.lat,yaw:q.yaw+p.heading}}
 function remove(id,m){scene.remove(m);m.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});models.delete(id)}
 function frame(){
  const s=getState();if(!['play','paused'].includes(s.mode)&&active){client.leave();active=false}
  if(isFallback()||!scene)return;
  const nearby=online?peers.filter(p=>Math.abs(p.position.d-s.d)<420):[];
  for(let [id,m] of models)if(!nearby.some(p=>p.id===id))remove(id,m);
  for(const p of nearby){const pos=location(p.position);if(!pos)continue;let m=models.get(p.id);const kind=p.position.vehicle;
   if(m&&m.userData.kind!==kind){remove(p.id,m);m=null}
   if(!m){m=new THREE.Group();m.userData.kind=kind;
    const dims=kind==='bus'||kind==='passenger'?[2.35,3.0,9]:kind==='truck'?[2.5,3.15,7.7]:kind==='car'?[1.8,1.5,4.4]:kind==='auto'?[1.3,2,3]:[.48,1.7,.48];
    let material=new THREE.MeshBasicMaterial({color:'#9ee35c',transparent:true,opacity:.6,wireframe:true});
    const body=new THREE.Mesh(new THREE.BoxGeometry(...dims),material);body.position.y=dims[1]/2;m.add(body);
    if(kind==='walk'){const head=new THREE.Mesh(new THREE.SphereGeometry(.18,8,6),material.clone());head.position.y=1.75;m.add(head)}
    const tex=document.createElement('canvas');tex.width=384;tex.height=70;const c=tex.getContext('2d');c.fillStyle='#102d21';c.fillRect(0,0,384,70);c.fillStyle='#d8ff9a';c.font='bold 31px sans-serif';c.textAlign='center';c.fillText(p.id,192,46);
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(tex),depthWrite:false}));sprite.position.y=dims[1]+.8;sprite.scale.set(5,.92,1);m.add(sprite);scene.add(m);models.set(p.id,m);m.position.set(pos.x,pos.y,pos.z);
   }
   m.position.lerp(new THREE.Vector3(pos.x,pos.y,pos.z),.12);m.rotation.y=pos.yaw;
  }
 }
 function drawFallback(ctx,project){if(!online)return;for(let p of peers){if(Math.abs(p.position.d-getState().d)>420)continue;let pos=location(p.position);if(!pos)continue;let base=project(pos.x,pos.y,pos.z),head=project(pos.x,pos.y+2.1,pos.z);if(!base||!head)continue;let h=Math.max(5,Math.min(70,Math.abs(base.y-head.y))),ww=p.position.vehicle==='walk'?h*.32:h*.75;
   ctx.save();ctx.strokeStyle='#b9ea60';ctx.fillStyle='#b9ea6035';ctx.lineWidth=1.7;ctx.fillRect(base.x-ww/2,base.y-h,ww,h);ctx.strokeRect(base.x-ww/2,base.y-h,ww,h);ctx.font='bold 12px Anek,Arial';ctx.textAlign='center';const width=ctx.measureText(p.id).width+12;ctx.fillStyle='#183e2be8';ctx.fillRect(head.x-width*.5,head.y-18,width,19);ctx.fillStyle='#e0ffb0';ctx.fillText(p.id,head.x,head.y-4);ctx.restore()
  }}
 return {frame,drawFallback,leave:client.leave};
}
