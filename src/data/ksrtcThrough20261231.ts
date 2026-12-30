import type { BusRouteItem } from '../types';

const names = {
  KON:['Kongad','കോങ്ങാട്','கோங்காடு'],
  UMM:['Ummanazhi','ഉമ്മനഴി','உம்மனழி'],
  PKD:['Palakkad','പാലക്കാട്','பாலக்காடு'],
  MKD:['Mannarkkad','മണ്ണാർക്കാട്','மன்னார்க்காடு'],
  MKY:['Mukkali','മുക്കാലി','முக்காலி'],
  CHE:['Chemmanur','ചെമ്മണ്ണൂർ','செம்மண்ணூர்'],
  THA:['Thavalam','താവളം','தாவளம்'],
  GOO:['Goolikkadavu','ഗൂളിക്കടവ്','கூலிக்கடவு'],
  AGA:['Agali','അഗളി','அகளி'],
  KOT:['Kottathara','കോട്ടത്തറ','கோட்டத்தறை'],
  ANA:['Anaikatty','ആനക്കട്ടി','ஆனைக்கட்டி'],
  CHA:['Chavadiyur','ചാവടിയൂർ','சாவடியூர்'],
  PUD:['Pudur','പുതൂർ','புதூர்'],
  TAD:['Thadagam','തടാകം','தடாகம்'],
  THU:['Thudiyalur','തുടിയലൂർ','துடியலூர்'],
  MTP:['Mettupalayam','മേട്ടുപ്പാളയം','மேட்டுப்பாளையம்'],
} as const;
type Stop=keyof typeof names;
type Path=readonly (readonly [Stop,number])[];
const out:Path=[['MKD',0],['MKY',55],['CHE',62],['THA',70],['GOO',88],['AGA',95],['KOT',120],['ANA',140]];
const back:Path=[['ANA',0],['KOT',20],['AGA',45],['GOO',50],['THA',70],['CHE',78],['MKY',85],['MKD',135]];
const shift=(path:Path,delta:number):Path=>path.map(([id,min])=>[id,min+delta] as const);
const kongad:Path=[['KON',0],['UMM',25]];
const toMtp:Path=[['TAD',35],['THU',55],['MTP',95]];
const fromMtp:Path=[['MTP',0],['THU',40],['TAD',60]];
const routes:{key:string;path:Path;times:string[]}[]=[
 {key:'kon-ana',path:[...kongad,...shift(out,50)],times:['08:35','13:30']},
 {key:'kon-pud',path:[...kongad,...shift(out.slice(0,-1),50),['CHA',185],['PUD',195]],times:['17:30']},
 {key:'kon-mtp',path:[...kongad,...shift(out,50),...shift(toMtp,190)],times:['07:25']},
 {key:'pkd-mtp',path:[['PKD',0],...shift(out,80),...shift(toMtp,220)],times:['09:40']},
 {key:'mtp-pkd',path:[...fromMtp,...shift(back,95),['PKD',310]],times:['12:50']},
 {key:'mtp-mkd',path:[...fromMtp,...shift(back,95)],times:['15:40']},
 {key:'pud-pkd',path:[['PUD',0],['CHA',10],...shift(back.slice(1),5),['PKD',220]],times:['05:00']},
];
const clock=(min:number)=>`${String(Math.floor(min/60)).padStart(2,'0')}:${String(min%60).padStart(2,'0')}`;
export const ksrtcThroughRoutes:BusRouteItem[]=routes.flatMap(({key,path,times})=>times.map(departure=>{
 const [h,m]=departure.split(':').map(Number), start=h*60+m;
 const list=path.map(([stop,offset],i)=>({time:clock(start+offset)+(i?' ≈':''),typeEn:names[stop][0],typeMl:names[stop][1],typeTa:names[stop][2],viaCodeEn:'',viaCodeMl:'',viaCodeTa:''}));
 const from=names[path[0][0]],to=names[path.at(-1)![0]],end=clock(start+path.at(-1)![1]);
 return {id:`bus_ord_20261231_${key}_${departure.replace(':','')}`, routeEn:`${from[0]} - ${to[0]}`,routeMl:`${from[1]} - ${to[1]}`,routeTa:`${from[2]} - ${to[2]}`,type:'KSRTC',busTypeEn:'Ordinary',busTypeMl:'ഓർഡിനറി',busTypeTa:'ஆர்டினரி',serviceStatus:'active',privateBusName:'',runsEn:'Listed schedule; confirm with depot',runsMl:'പ്രസിദ്ധീകരിച്ച ഷെഡ്യൂൾ; സ്ഥിരീകരിക്കുക',runsTa:'வெளியிடப்பட்ட அட்டவணை; உறுதி செய்யவும்',frequencyEn:'Supplied 31 Dec schedule; departure listed, subsequent times estimated',frequencyMl:'ഡിസംബർ 31 ഷെഡ്യൂൾ; തുടർന്നുള്ള സ്റ്റോപ്പുകളിലെ സമയം ഏകദേശം',frequencyTa:'டிசம்பர் 31 அட்டவணை; அடுத்த நிறுத்தங்களின் நேரம் தோராயம்',timingsEn:`${departure} – approx. ${end}`,timingsMl:`${departure} – ഏകദേശം ${end}`,timingsTa:`${departure} – தோராயமாக ${end}`,list};
}));
