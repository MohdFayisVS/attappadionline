// Original, synthesized vehicle effects. No media downloads; one Web Audio graph per game.
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const PROFILES={
 bus:{idle:29,rev:73,weight:1,cutoff:290,horn:[165,218],hornDuration:.42},
 truck:{idle:25,rev:69,weight:1.06,cutoff:250,horn:[140,185],hornDuration:.48},
 car:{idle:35,rev:145,weight:.72,cutoff:450,horn:[390,495],hornDuration:.25},
 auto:{idle:24,rev:119,weight:.83,cutoff:720,horn:[470,610],hornDuration:.24}
};
export function engineParameters({vehicle='bus',speed=0,throttle=0,gear=1,manual=false,riding=false,weather='day'}={}){
 const p=PROFILES[vehicle]||PROFILES.bus;
 speed=clamp(Math.abs(speed)||0,0,36); throttle=clamp(Number(throttle)||0,0,1);
 const ratio=gear===0?0:clamp(speed/(Math.max(1,Math.abs(gear))*3.8),0,1);
 const revs=clamp((manual?ratio:Math.min(1,speed/20))*.75+throttle*.35,0,1);
 return {frequency:p.idle+p.rev*revs,cutoff:p.cutoff+revs*640,
  engine:(.086+throttle*.060+revs*.032)*p.weight*(riding?.55:1),
  rattle:(.036+throttle*.04)*p.weight*(riding?.65:1),
  road:Math.min(.10,speed/30*.077)+(weather==='rain'?.025:0)};
}
export class VehicleSounds{
 constructor(factory=()=>{const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;return Audio?new Audio():null;}){
  this.factory=factory;this.ctx=null;this.p=null;this.enabled=true;this.lastHorn=-Infinity;this.lastBell=-Infinity;
 }
 async unlock(){
  if(!this.ctx){
   const c=this.factory();if(!c)return false;
   this.ctx=c;
   const gain=(value=0)=>{const g=c.createGain();g.gain.value=value;return g};
   const master=gain(this.enabled?.72:0),limiter=c.createDynamicsCompressor();
   limiter.threshold.value=-18;limiter.knee.value=14;limiter.ratio.value=4;
   master.connect(limiter).connect(c.destination);
   const eng=gain(),rattle=gain(),road=gain();
   const low=c.createBiquadFilter();low.type='lowpass';low.frequency.value=350;low.Q.value=.5;
   low.connect(eng).connect(master);
   const oscillators=[];
   for(const [ratio,type,level] of [[1,'triangle',.58],[2,'sawtooth',.20],[3,'triangle',.13],[.5,'sine',.18]]){
    const o=c.createOscillator(),g=gain(level);o.type=type;o.frequency.value=29*ratio;o.connect(g).connect(low);o.start();oscillators.push({o,ratio});
   }
   const buffer=c.createBuffer(1,c.sampleRate*3,c.sampleRate),data=buffer.getChannelData(0);
   let previous=0;for(let i=0;i<data.length;i++){previous=(previous+(Math.random()*2-1)*.11)*.91;data[i]=previous*.85+(Math.random()*2-1)*.23;}
   const noise=c.createBufferSource();noise.buffer=buffer;noise.loop=true;
   const rattleBP=c.createBiquadFilter();rattleBP.type='bandpass';rattleBP.frequency.value=240;rattleBP.Q.value=.82;
   const roadLP=c.createBiquadFilter();roadLP.type='lowpass';roadLP.frequency.value=540;
   noise.connect(rattleBP).connect(rattle).connect(master);noise.connect(roadLP).connect(road).connect(master);noise.start();
   this.p={master,eng,rattle,road,low,rattleBP,roadLP,oscillators};
  }
  if(this.ctx.state==='suspended'||this.ctx.state==='interrupted')await this.ctx.resume();
  return this.ctx.state==='running';
 }
 mute(on){this.enabled=!on;if(this.p)this.p.master.gain.setTargetAtTime(on?0:.72,this.ctx.currentTime,.035);}
 update(options={}){
  if(!this.p||this.ctx.state!=='running')return;
  const t=this.ctx.currentTime,p=this.p,active=!!options.active&&this.enabled,par=engineParameters(options);
  const approach=(param,value,tau=.12)=>param.setTargetAtTime(value,t,tau);
  for(const {o,ratio} of p.oscillators)approach(o.frequency,par.frequency*ratio,.10);
  approach(p.low.frequency,par.cutoff);approach(p.rattleBP.frequency,par.cutoff*.65);
  approach(p.roadLP.frequency,420+Math.abs(options.speed||0)*45);
  approach(p.eng.gain,active?par.engine:0);approach(p.rattle.gain,active?par.rattle:0);approach(p.road.gain,active?par.road:0);
 }
 tone(freq=340,d=.13){if(!this.enabled||!this.p||this.ctx.state!=='running')return;this.pulse(freq,.045,d,.008,0,'sine');}
 pulse(freq,level,duration,attack=.012,delay=0,type='triangle',filterFreq=0){
  const c=this.ctx,o=c.createOscillator(),g=c.createGain(),t=c.currentTime+delay;
  o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+attack);
  g.gain.exponentialRampToValueAtTime(Math.max(.00012,level*.75),t+duration*.73);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  if(filterFreq){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=filterFreq;o.connect(f).connect(g)}else o.connect(g);
  g.connect(this.p.master);o.start(t);o.stop(t+duration+.025);
 }
 async horn(vehicle='bus'){
  if(!this.enabled||!await this.unlock())return false;
  const t=this.ctx.currentTime;if(t-this.lastHorn<.20)return false;this.lastHorn=t;
  const p=PROFILES[vehicle]||PROFILES.bus;
  for(const [i,f] of p.horn.entries()){this.pulse(f,.14/(i+1),p.hornDuration,.024,i*.018,'sawtooth',f*5);this.pulse(f*2,.027,p.hornDuration*.92,.02,i*.018,'triangle');}
  return true;
 }
 async bell(){
  if(!this.enabled||!await this.unlock())return false;
  const t=this.ctx.currentTime;if(t-this.lastBell<.65)return false;this.lastBell=t;
  // Two metallic conductor-bell strikes with inharmonic overtones.
  for(const delay of [0,.26])for(const [f,g,d] of [[780,.105,.43],[1260,.061,.31],[1885,.033,.21],[2650,.018,.12],[3450,.010,.10]]){
   this.pulse(f,g,d,.003,delay,'sine');
  }
  return true;
 }
}
