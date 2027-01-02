// Shared in-world sign artwork. Canvas fallback and WebGL render the same board.
import {departuresAt,minutesIST,clockIST} from './timetable-drive.js?v=15';
const boards=new Map();
const fit=(c,text,x,y,max,size,weight=600)=>{c.font=weight+' '+size+'px Anek, Arial, sans-serif';c.fillText(String(text),x,y,max)};
export function stationBoard(stop,db,lang,stale,epoch=Date.now()){
 const key=stop.id,stamp=[Math.floor(epoch/15000),lang,stale,db?.total,db?.mappedTrips].join(':');
 let v=boards.get(key);if(v?.stamp===stamp&&v.db===db)return v.canvas;
 const canvas=v?.canvas||document.createElement('canvas');canvas.width=900;canvas.height=585;
 const c=canvas.getContext('2d'),ml=lang==='ml',t=(en,m)=>ml?m:en;
 c.fillStyle='#0d2c22';c.fillRect(0,0,900,585);
 c.fillStyle='#e4dcae';c.fillRect(8,8,884,569);c.fillStyle='#0d2c22';c.fillRect(14,14,872,557);
 c.fillStyle='#f4cf51';c.fillRect(14,14,872,101);
 c.fillStyle='#15362a';c.textBaseline='middle';fit(c,t(stop.name.toUpperCase(),stop.ml),37,45,630,50,800);
 fit(c,t('BUS STOP  /  NEXT DEPARTURES','ബസ് സ്റ്റോപ്പ്  /  അടുത്ത സർവീസുകൾ'),37,88,700,27,700);
 c.textAlign='right';fit(c,clockIST(epoch)+' IST',864,47,215,34,800);c.textAlign='left';
 c.fillStyle='#aec6b1';fit(c,t('TIME','സമയം'),37,139,160,27,700);fit(c,t('BUS · DESTINATION','ബസ് · ലക്ഷ്യസ്ഥാനം'),230,139,625,27,700);
 const rows=departuresAt(db,stop.id,minutesIST(epoch),5);
 if(!rows.length){c.fillStyle='#f2efdb';fit(c,db?t('No listed departures','സർവീസുകൾ ലിസ്റ്റ് ചെയ്തിട്ടില്ല'):t('Loading timetable…','ടൈംടേബിൾ ലോഡ് ചെയ്യുന്നു…'),37,205,820,36)}
 rows.forEach((b,i)=>{const y=158+i*74;c.fillStyle=i%2?'#14382b':'#214737';c.fillRect(22,y,856,71);c.fillStyle='#f9db67';fit(c,b.time,36,y+21,175,37,800);
 c.fillStyle='#d6eac7';fit(c,Math.ceil(b.wait)<60?Math.ceil(b.wait)+t(' min',' മിനിറ്റ്'):Math.floor(b.wait/60)+'h '+Math.floor(b.wait%60)+'m',36,y+49,166,25,650);
 c.fillStyle='#f6f2df';fit(c,b.name+' · '+(ml?b.destMl||b.dest:b.dest),230,y+23,630,37,750);
 c.fillStyle='#a9cbaf';fit(c,(ml?b.typeMl||b.type:b.type)+(b.status!=='active'?t(' · Confirm service',' · സ്ഥിരീകരിക്കുക'):''),230,y+51,630,24,500)});
 c.fillStyle='#bbd8b9';fit(c,stale?t('Last available schedule · ≈ estimated time','അവസാനം ലഭിച്ച ടൈംടേബിൾ · ≈ ഏകദേശ സമയം'):t('Published timetable · ≈ estimated · Not GPS','പ്രസിദ്ധീകരിച്ച ടൈംടേബിൾ · ≈ ഏകദേശ സമയം · GPS അല്ല'),35,550,830,24,600);
 boards.set(key,{canvas,db,stamp});return canvas;
}
export function resetStationBoards(){boards.clear()}
