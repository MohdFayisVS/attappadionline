// Small original generic walking avatar, no images or additional dependencies.
// Local origin is at the foot; local +Z is the walking direction; height ~1.73m.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function material(T,color){return new T.MeshStandardMaterial({color,roughness:.77})}
export function makeWalker(T){
 const group=new T.Group(),shirt=material(T,'#397354'),shirtDark=material(T,'#2a5941'),skin=material(T,'#b48b69'),hair=material(T,'#262d28'),pants=material(T,'#394b50'),shoes=material(T,'#263631');
 const mesh=(geometry,m,x,y,z,parent=group)=>{const a=new T.Mesh(geometry,m);a.position.set(x,y,z);parent.add(a);return a};
 const ell=(m,x,y,z,sx,sy,sz,parent=group)=>{const a=mesh(new T.SphereGeometry(1,10,7),m,x,y,z,parent);a.scale.set(sx,sy,sz);return a};
 const limb=(radiusA,radiusB,length,m,parent,y,z=0)=>mesh(new T.CylinderGeometry(radiusA,radiusB,length,8),m,0,y,z,parent);
 ell(shirt,0,1.205,0,.213,.275,.12);ell(shirtDark,0,1.00,0,.171,.11,.108);
 ell(skin,0,1.445,.005,.071,.103,.067);ell(skin,0,1.60,.015,.116,.145,.108);
 // Hair cap is higher and slightly toward the rear, leaving facial silhouette visible.
 ell(hair,0,1.673,-.015,.119,.087,.108);ell(skin,0,1.576,.111,.025,.034,.025);
 ell(pants,0,.948,0,.174,.115,.115);
 const arms=[],legs=[];
 for(const side of [-1,1]){
  const shoulder=new T.Group();shoulder.position.set(side*.191,1.355,0);group.add(shoulder);
  ell(shirt,0,-.055,0,.078,.100,.080,shoulder);limb(.065,.054,.235,shirt,shoulder,-.123);
  const elbow=new T.Group();elbow.position.y=-.24;shoulder.add(elbow);limb(.05,.041,.207,skin,elbow,-.095);ell(skin,0,-.204,.006,.047,.074,.043,elbow);arms.push({shoulder,elbow,side});
  const thigh=new T.Group();thigh.position.set(side*.087,.94,0);group.add(thigh);
  limb(.079,.062,.405,pants,thigh,-.200);
  const knee=new T.Group();knee.position.y=-.397;thigh.add(knee);limb(.062,.048,.375,pants,knee,-.182);
  ell(shoes,0,-.433,.055,.065,.071,.132,knee);legs.push({thigh,knee,side});
 }
 let gait=0;
 // phase is a continuously increasing angle in radians; moving can be Boolean or 0..1.
 // The group pose/location/visibility is maintained by the caller.
 function update(phase=0,moving=false,dt=1/60){
  const target=typeof moving==='number'?clamp(moving,0,1):moving?1:0;gait+=(target-gait)*Math.min(1,Math.max(.02,dt*12));
  for(const {shoulder,elbow,side} of arms){const w=Math.sin(phase+(side===1?Math.PI:0));shoulder.rotation.x=-w*.49*gait-.035;shoulder.rotation.z=side*.075;elbow.rotation.x=-.15-(.13+Math.max(0,-w)*.24)*gait}
  for(const {thigh,knee,side} of legs){const w=Math.sin(phase+(side===1?Math.PI:0));thigh.rotation.x=w*.36*gait;knee.rotation.x=Math.max(0,-w)*.53*gait}
  group.userData.walkBob=.023*Math.sin(phase*2)*gait;
  return group.userData.walkBob;
 }
 update(0,false);return {group,update};
}
// Canvas projected drawing: base and head are {x,y} at foot and top of head.
// heading is avatar-relative camera bearing (0 rear, PI front, +/-PI/2 side).
// phase uses radians, moving Boolean or normalized speed. Pure canvas, no offscreen assets.
export function drawWalker(c,base,head,phase=0,moving=false,heading=0){
 if(!base||!head||![base.x,base.y,head.x,head.y].every(Number.isFinite))return;
 const h=Math.hypot(base.x-head.x,base.y-head.y);if(h<4||h>c.canvas.height*1.3)return;
 const g=typeof moving==='number'?clamp(moving,0,1):moving?1:0,side=Math.sin(heading),front=Math.cos(heading)<-.35,wa=.12+.055*Math.abs(Math.cos(heading)),cy=head.y,xx=head.x;
 const stroke=(a,b,width,color)=>{c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.stroke()};
 const oval=(x,y,rx,ry,col)=>{c.beginPath();c.ellipse(x,y,Math.max(.4,rx),Math.max(.4,ry),0,0,Math.PI*2);c.fillStyle=col;c.fill()};
 const pt=(x,y)=>[xx+x*h,cy+y*h],bob=.008*Math.sin(phase*2)*g;
 c.save();
 oval(base.x+.022*h,base.y+.008*h,h*.175,h*.040,'#18292365');
 // Draw far limbs first: the phase opposes arms and legs, and shifts subtly in side view.
 for(const s of side>=0?[-1,1]:[1,-1]){
  let w=Math.sin(phase+(s===1?Math.PI:0))*g,hip=pt(s*wa*.31,.51+bob),knee=pt(s*.060+side*w*.048,.742+bob-Math.max(0,-w)*.034),foot=pt(s*.064+side*w*.080,.952-Math.max(0,-w)*.063);
  let pants=s*side<0?'#344149':'#43565a';stroke(hip,knee,h*.087,pants);stroke(knee,foot,h*.068,pants);oval(foot[0]+side*h*.019,foot[1]+h*.014,h*.044,h*.032,'#202e29');
 }
 // Far arm passes behind torso.
 const arm=(s,far)=>{let w=Math.sin(phase+(s===1?Math.PI:0))*g,shoulder=pt(s*wa*.78,.31+bob),elbow=pt(s*wa*.96-side*w*.042,.44+bob),hand=pt(s*wa*1.01-side*w*.084,.565+bob-Math.max(0,w)*.037);stroke(shoulder,elbow,h*.081,far?'#285642':'#3e7859');stroke(elbow,hand,h*.052,far?'#9e765a':'#b58b6c');oval(hand[0],hand[1],h*.032,h*.043,far?'#9e765a':'#b58b6c')};
 arm(side<0?1:-1,true);
 const torso=[pt(-wa*.78,.275+bob),pt(wa*.78,.275+bob),pt(wa*.60,.55+bob),pt(-wa*.60,.55+bob)];
 c.beginPath();c.moveTo(...torso[0]);for(let i=1;i<4;i++)c.lineTo(...torso[i]);c.closePath();
 const grad=c.createLinearGradient(xx-wa*h,cy,xx+wa*h,cy+h*.55);grad.addColorStop(0,'#508766');grad.addColorStop(1,'#24513e');c.fillStyle=grad;c.fill();oval(xx,cy+h*(.55+bob),wa*h*.60,h*.058,'#354a50');
 arm(side<0?-1:1,false);
 oval(xx,cy+h*(.239+bob),h*.037,h*.051,'#a77e60');
 oval(xx+side*h*.012,cy+h*(.119+bob),h*.069,h*.086,'#b58b69');
 oval(xx-side*h*.008,cy+h*(front?.066+bob:.087+bob),h*.070,h*(front?.044:.069),'#27312b');
 if(front&&h>38){oval(xx-h*.027,cy+h*(.123+bob),h*.006,h*.007,'#28322c');oval(xx+h*.027,cy+h*(.123+bob),h*.006,h*.007,'#28322c')}
 c.restore();
}
