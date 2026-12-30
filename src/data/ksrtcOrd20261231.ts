import type { BusRouteItem, BusStopTransit } from '../types';

// Owner-provided departure timetables, 31 December 2026, IST.
// Only the boarding/start time is supplied. Intermediate times and arrivals
// are estimates based on the existing corridor/branch running times and are
// explicitly marked ≈; they are not official timings or real-time predictions.
const stops = {
  PKD: ['Palakkad','പാലക്കാട്','பாலக்காடு'],
  MKD: ['Mannarkkad','മണ്ണാർക്കാട്','மன்னார்க்காடு'],
  MKY: ['Mukkali','മുക്കാലി','முக்காலி'],
  CHE: ['Chemmanur','ചെമ്മണ്ണൂർ','செம்மண்ணூர்'],
  THA: ['Thavalam','താവളം','தாவளம்'],
  GOO: ['Goolikkadavu','ഗൂളിക്കടവ്','கூலிக்கடவு'],
  AGA: ['Agali','അഗളി','அகளி'],
  KOT: ['Kottathara','കോട്ടത്തറ','கோட்டத்தறை'],
  ANA: ['Anaikatty','ആനക്കട്ടി','ஆனைக்கட்டி'],
  CHI: ['Chittur','ചിറ്റൂർ','சித்தூர்'],
  SHO: ['Sholayur','ഷോളയൂർ','சோலையூர்'],
  MOO: ['Moolagangal','മൂലഗംഗൽ','மூலகங்கல்'],
  JEL: ['Jellippara','ജെല്ലിപ്പാറ','ஜெல்லிப்பாறை'],
  KAR: ['Karara','കാരറ','காரரா'],
  PUD: ['Pudur','പുതൂർ','புதூர்'],
  SWA: ['Swarnagadha','സ്വർണഗധ','சுவர்ணகதா'],
  ODA: ['Odapetti','ഒടപ്പെട്ടി','ஓடபெட்டி'],
} as const;
type Stop = keyof typeof stops;
type Path = readonly (readonly [Stop,number])[];
type Group = {key:string; path:Path; departures:readonly string[]};
const outbound:Path = [['MKD',0],['MKY',55],['CHE',62],['THA',70],['GOO',88],['AGA',95],['KOT',120],['ANA',140]];
const inbound:Path = [['ANA',0],['KOT',20],['AGA',45],['GOO',50],['THA',70],['CHE',78],['MKY',85],['MKD',135]];
const groups:Group[] = [
 {key:'mkd-ana',path:outbound,departures:['06:30','06:45','07:00','07:15','07:30','07:40','07:50','08:00','09:05','11:20','12:20','12:40','13:00','13:15','13:30','14:00','14:30','16:50']},
 {key:'ana-mkd',path:inbound,departures:['06:15','09:00','09:20','09:40','10:00','10:10','10:20','10:40','11:15','12:15','13:10','14:05','15:10','15:30','15:50','16:00','16:10','16:40','17:10','17:30']},
 {key:'pkd-ana',path:[['PKD',0],...outbound.map(([st,min])=>[st,min+80] as const)],departures:['08:10','17:40']},
 {key:'mkd-moo',path:[...outbound.slice(0,6),['CHI',115],['SHO',140],['MOO',170]],departures:['05:30']},
 {key:'mkd-swa',path:[['MKD',0],['MKY',55],['JEL',91],['KAR',101],['AGA',126],['KOT',151],['PUD',176],['SWA',191]],departures:['06:40']},
 {key:'moo-ana',path:[['MOO',0],['SHO',30],['ANA',65]],departures:['08:55']},
 {key:'ana-aga-via-sho',path:[['ANA',0],['SHO',35],['CHI',55],['AGA',70]],departures:['10:20','13:10']},
 {key:'aga-ana-via-sho',path:[['AGA',0],['CHI',15],['SHO',35],['ANA',70]],departures:['11:40']},
 {key:'goo-moo',path:[['GOO',0],['AGA',7],['CHI',27],['SHO',52],['MOO',82]],departures:['15:25']},
 {key:'moo-mkd',path:[['MOO',0],['SHO',30],...inbound.map(([st,min])=>[st,min+65] as const)],departures:['17:30']},
 {key:'swa-oda',path:[['SWA',0],['PUD',15],['KOT',40],['AGA',60],['JEL',85],['ODA',105]],departures:['10:40']},
 {key:'oda-pud',path:[['ODA',0],['JEL',20],['AGA',45],['KOT',65],['PUD',90]],departures:['12:35']},
];
function clock(min:number) { if (min<0 || min>=1440) throw Error('Invalid daily timing'); return `${String(Math.floor(min/60)).padStart(2,'0')}:${String(min%60).padStart(2,'0')}`; }
function minutes(t:string){const [h,m]=t.split(':').map(Number);return h*60+m;}
function makeRoute(g:Group, departure:string):BusRouteItem {
 const start=minutes(departure), list:BusStopTransit[]=g.path.map(([key,offset],i)=>({time:clock(start+offset)+(i?' ≈':''),typeEn:stops[key][0],typeMl:stops[key][1],typeTa:stops[key][2],viaCodeEn:'',viaCodeMl:'',viaCodeTa:''}));
 const from=stops[g.path[0][0]],to=stops[g.path.at(-1)![0]], [routeEn,routeMl,routeTa]=[0,1,2].map(i=>`${from[i]} - ${to[i]}`);
 // Distinguish the Sholayur branch from the main road in the registered route.
 const viaSholayur=g.key.includes('via-sho');
 const route=viaSholayur ? [0,1,2].map(i=>`${from[i]} - ${stops.SHO[i]} - ${to[i]}`) : [routeEn,routeMl,routeTa];
 const end=clock(start+g.path.at(-1)![1]);
 return {id:`bus_ord_20261231_${g.key}_${departure.replace(':','')}`,routeEn:route[0],routeMl:route[1],routeTa:route[2],type:'KSRTC',busTypeEn:'Ordinary',busTypeMl:'ഓർഡിനറി',busTypeTa:'ஆர்டினரி',runsEn:'Listed schedule; confirm with depot',runsMl:'പ്രസിദ്ധീകരിച്ച ഷെഡ്യൂൾ; സ്ഥിരീകരിക്കുക',runsTa:'வெளியிடப்பட்ட அட்டவணை; உறுதி செய்யவும்',frequencyEn:'Updated schedule (31 Dec 2026); subsequent stop times estimated',frequencyMl:'ഡിസംബർ 31 ഷെഡ്യൂൾ; തുടർന്നുള്ള സ്റ്റോപ്പുകളിലെ സമയം ഏകദേശം',frequencyTa:'டிசம்பர் 31 அட்டவணை; அடுத்த நிறுத்தங்களின் நேரம் தோராயம்',timingsEn:`${departure} – approx. ${end}`,timingsMl:`${departure} – ഏകദേശം ${end}`,timingsTa:`${departure} – தோராயமாக ${end}`,list,serviceStatus:'active',privateBusName:''};
}
export const ksrtcOrdRoutes = groups.flatMap(g=>g.departures.map(t=>makeRoute(g,t)));
// Only specifically identified old Ordinary corridor records can be retired.
export const obsoletePalakkadOutbound = [
 ['bus_1798223503821','06:35'],['bus_1798223509358','13:30'],['bus_1798223523823','17:45'],
] as const;
export const legacyAnaikkattiPalakkad = [
 ['bus_1798223046229','05:00'],['bus_1798223040988','07:50'],['bus_1798223011947','08:50'],['bus_1798223394002','15:10'],['bus_1798223398660','16:10'],
] as const;
export const otherObsoleteOrd = [['bus_1798223388160','09:40','Palakkad','Mettupalayam']] as const;
export const isOrdinalKsrtc = (r:BusRouteItem)=>r.type==='KSRTC' && /^(ordinary|ord)$/i.test(r.busTypeEn.trim());
export const sameOrdSchedule = (a:BusRouteItem,b:BusRouteItem)=>isOrdinalKsrtc(a)&&a.routeEn===b.routeEn&&a.list.length===b.list.length&&a.list.every((s,i)=>s.time===b.list[i].time&&s.typeEn===b.list[i].typeEn);
export const legacyMatches = (r:BusRouteItem, time:string, from:string,to:string)=>isOrdinalKsrtc(r)&&r.list[0]?.typeEn===from&&r.list[0]?.time===time&&r.list.at(-1)?.typeEn===to;
