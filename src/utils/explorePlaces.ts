import type { DestinationItem } from "../types";
export type Lang = "en" | "ml" | "ta";
export type ExploreCategory = "Nature" | "Viewpoints" | "Rivers" | "Heritage" | "Scenic drives" | "Other";
export type AccessStatus = "permit" | "view-only" | "check" | "restricted" | "public";
export type ExplorePlace = DestinationItem & {
  guideKey?: string; category?: ExploreCategory; accessStatus?: AccessStatus;
  aliases?: string; photoCredit?: string; photoSource?: string; photoLicense?: string;
  guideSource?: string; reviewedOn?: string; visitHours?: string; entryFee?: string; visitDuration?: string; facilities?: string; latitude?: string | number; longitude?: string | number; locationVerified?: boolean;
};
export const choose = (lang: Lang, en: string, ml: string, ta: string) => lang === "ml" ? ml : lang === "ta" ? ta : en;
export const heroPhoto = {
  url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/Attappadi_Hills.jpg/960px-Attappadi_Hills.jpg",
  source: "https://commons.wikimedia.org/wiki/File:Attappadi_Hills.jpg", credit: "Ramesh Kunnappully / Wikimedia Commons · CC BY-SA 4.0", license: "https://creativecommons.org/licenses/by-sa/4.0/"
};
const official = "https://www.keralatourism.org/ecotourism/trekking-programs/trek-silent-valley/1";
const reference = "https://visitattappadi.com/attappadi-tourist-places";
const info = "https://ecotourism.forest.kerala.gov.in/ecotourismbooking";
type Tri = [string,string,string];
function guide(key:string, category:ExploreCategory, status:AccessStatus, name:Tri, area:Tri, description:Tri, instructions:Tri, extra:Partial<ExplorePlace>={}):ExplorePlace {
 return {id:"guide-"+key,guideKey:key,category,accessStatus:status,nameEn:name[0],nameMl:name[1],nameTa:name[2],locationEn:area[0],locationMl:area[1],locationTa:area[2],descriptionEn:description[0],descriptionMl:description[1],descriptionTa:description[2],instructionsEn:instructions[0],instructionsMl:instructions[1],instructionsTa:instructions[2],image:"",highlightsEn:[],highlightsMl:[],highlightsTa:[],guideSource:reference, ...extra};
}
const agali:Tri=["Agali area","അഗളി മേഖല","அகளி பகுதி"];
const mukkali:Tri=["Mukkali","മുക്കാലി","முக்காலி"], sholayur:Tri=["Sholayur area","ഷോളയൂർ മേഖല","சோலையூர் பகுதி"];
const local:Tri=["Confirm public access, the route and road condition locally before your visit.","പോകുന്നതിനു മുമ്പ് പ്രവേശനവും വഴിയും റോഡിന്റെ അവസ്ഥയും നാട്ടിൽ അന്വേഷിക്കുക.","செல்வதற்கு முன் பொதுமக்கள் அணுகல், பாதை மற்றும் சாலை நிலையை உள்ளூரில் உறுதி செய்யவும்."];
const river:Tri=["View from a safe permitted public place only. Do not enter or bathe in the river, even when it looks calm.","സുരക്ഷിതമായ പൊതുസ്ഥലങ്ങളിൽ നിന്ന് മാത്രം പുഴ കാണുക. വെള്ളം ശാന്തമായി തോന്നിയാലും പുഴയിലിറങ്ങുകയോ കുളിക്കുകയോ ചെയ്യരുത്.","பாதுகாப்பான அனுமதிக்கப்பட்ட பொதுப் பகுதியிலிருந்து மட்டும் ஆற்றைப் பாருங்கள். நீர் அமைதியாக இருந்தாலும் இறங்கவோ குளிக்கவோ வேண்டாம்."];
const forest:Tri=["Check the current programme, fees and permission with the Forest Department. Follow the guide; no river bathing or unauthorised forest entry.","വനംവകുപ്പിൽ നിന്ന് നിലവിലെ പരിപാടി, നിരക്ക്, അനുമതി എന്നിവ ഉറപ്പാക്കുക. ഗൈഡിന്റെ നിർദേശം പാലിക്കുക; പുഴയിൽ കുളിക്കരുത്.","தற்போதைய சுற்றுலா, கட்டணம், அனுமதியை வனத்துறையிடம் உறுதி செய்யவும். வழிகாட்டியின் அறிவுரையைப் பின்பற்றுங்கள்; ஆற்றில் குளிக்க வேண்டாம்."];
export const guidePlaces:ExplorePlace[] = [
 guide("silent-valley","Nature","permit",["Silent Valley National Park","സൈലന്റ് വാലി ദേശീയോദ്യാനം","சைலண்ட் வேலி தேசியப் பூங்கா"],mukkali,
 ["Silent Valley protects rare tropical evergreen forest in the Western Ghats. Begin at Mukkali for an authorised Forest Department programme. The forest is renowned for its biodiversity and conservation history.","പശ്ചിമഘട്ടത്തിലെ അപൂർവ നിത്യഹരിത വനമാണ് സൈലന്റ് വാലി. മുക്കാലിയിൽ നിന്ന് വനംവകുപ്പിന്റെ അംഗീകൃത പരിപാടികളിൽ പങ്കെടുക്കാം. ജൈവവൈവിധ്യവും സംരക്ഷണ ചരിത്രവും ഈ വനത്തിന്റെ പ്രത്യേകതയാണ്.","மேற்குத் தொடர்ச்சி மலையின் அரிய பசுமை மாறாக் காடு சைலண்ட் வேலி. முக்காலியிலிருந்து வனத்துறையின் அங்கீகரிக்கப்பட்ட சுற்றுலாவில் பங்கேற்கலாம். பல்லுயிர் வளமும் பாதுகாப்பு வரலாறும் இதன் சிறப்பு."],forest,
 {image:"https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1d/Evergreen_forest_of_Silent_Valley_Np_Kerala.jpg/960px-Evergreen_forest_of_Silent_Valley_Np_Kerala.jpg",photoCredit:"Davidvraju / Wikimedia Commons · CC0",photoSource:"https://commons.wikimedia.org/wiki/File:Evergreen_forest_of_Silent_Valley_Np_Kerala.jpg",photoLicense:"https://creativecommons.org/publicdomain/zero/1.0/",bookingUrl:info,guideSource:official,nearestStop:"Mukkali",aliases:"Silent Valley Sairandhri safari Mukkali",reviewedOn:"2026-12-29",latitude:11.0640875,longitude:76.537671875,locationVerified:true}),
 guide("sairandhri","Nature","permit",["Sairandhri & Kunthi River","സൈരന്ധ്രിയും കുന്തിപ്പുഴയും","சைரந்திரி மற்றும் குந்தி ஆறு"],mukkali,
 ["Within Silent Valley, the authorised Sairandhri programme gives visitors a forest panorama and may include a guided walk near the Kunthi River.","സൈലന്റ് വാലിയിലെ അംഗീകൃത സൈരന്ധ്രി പരിപാടിയിലൂടെ വനക്കാഴ്ചകളും കുന്തിപ്പുഴയ്ക്കു സമീപത്തെ ഗൈഡിനൊപ്പമുള്ള നടത്തവും ആസ്വദിക്കാം.","சைலண்ட் வேலியின் அங்கீகரிக்கப்பட்ட சைரந்திரி சுற்றுலாவில் காட்டின் காட்சிகளையும் குந்தி ஆற்றோர நடைப்பயணத்தையும் ரசிக்கலாம்."],forest,
 {image:"https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Watch_Tower_%40_Silent_Valley_National_Park_-_panoramio.jpg/960px-Watch_Tower_%40_Silent_Valley_National_Park_-_panoramio.jpg",photoCredit:"Jaseem Hamza / Wikimedia Commons · CC BY 3.0",photoSource:"https://commons.wikimedia.org/wiki/File:Watch_Tower_@_Silent_Valley_National_Park_-_panoramio.jpg",photoLicense:"https://creativecommons.org/licenses/by/3.0/",bookingUrl:info,guideSource:official,nearestStop:"Mukkali"}),
 guide("malleswaran","Heritage","view-only",["Malleswaran Peak","മല്ലീശ്വരൻ മല","மல்லேஸ்வரன் மலை"],agali,
 ["Malleswaran is a striking mountain with deep spiritual significance for Attappadi's Indigenous communities. Admire its silhouette from lawful public roads and respect local traditions.","അട്ടപ്പാടിയിലെ ആദിവാസി സമൂഹങ്ങൾക്ക് ഏറെ പവിത്രമായ കൊടുമുടിയാണ് മല്ലീശ്വരൻ മല. പൊതുവഴികളിൽ നിന്ന് മലക്കാഴ്ച ആസ്വദിക്കാം; പ്രാദേശിക ആചാരങ്ങളെ മാനിക്കുക.","அட்டப்பாடியின் பழங்குடி மக்களுக்குப் புனிதமான சிகரம் மல்லேஸ்வரன் மலை. பொதுச் சாலையிலிருந்து மலைக்காட்சியைக் கண்டு உள்ளூர் மரபுகளை மதியுங்கள்."],
 ["Do not attempt an unauthorised summit climb.","അനുമതിയില്ലാതെ മല കയറരുത്.","அனுமதியின்றி மலை ஏற வேண்டாம்."],
 {image:"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Malleswaran_Hills%2C_Thavalam%2C_Attapadi%2C_Kerala_01.jpg/960px-Malleswaran_Hills%2C_Thavalam%2C_Attapadi%2C_Kerala_01.jpg",photoCredit:"Jvvsureshin / Wikimedia Commons · CC BY-SA 4.0",photoSource:"https://commons.wikimedia.org/wiki/File:Malleswaran_Hills,_Thavalam,_Attapadi,_Kerala_01.jpg",photoLicense:"https://creativecommons.org/licenses/by-sa/4.0/",guideSource:"https://www.keralatourism.org/malabar/attappadi/40",aliases:"Malleeshwaran Mallishwara Malleswaram"}),
 guide("attappadi-viewpoint","Viewpoints","check",["Attappadi Viewpoint","അട്ടപ്പാടി വ്യൂ പോയിന്റ്","அட்டப்பாடி வியூ பாயிண்ட்"],agali,
 ["A viewpoint near Agali where the valley's ridges and rolling hills frame the landscape. The exact public access point needs local confirmation.","അഗളിക്ക് സമീപത്തെ മലനിരകളും താഴ്‌വരയും കാണാൻ കഴിയുന്ന വ്യൂ പോയിന്റ്. പൊതുജനങ്ങൾക്ക് എത്താവുന്ന സ്ഥലം നാട്ടിൽ ഉറപ്പാക്കുക.","அகளி அருகே மலைகளையும் பள்ளத்தாக்கையும் காணும் இடம். பொதுமக்கள் செல்லும் சரியான இடத்தை உள்ளூரில் உறுதி செய்யவும்."],local),
 guide("kottathara-bridge","Rivers","view-only",["Kottathara River Bridge","കോട്ടത്തറ പുഴപ്പാലം","கோட்டத்தறை ஆற்றுப்பாலம்"],["Kottathara","കോട്ടത്തറ","கோட்டத்தறை"],
 ["The Bhavani corridor around Kottathara is a scenic part of the valley. The bridge marks a river crossing; admire the water from a safe and lawful viewing area.","കോട്ടത്തറയിലെ ഭവാനിപ്പുഴയും ചുറ്റുമുള്ള താഴ്‌വരയും മനോഹരമാണ്. സുരക്ഷിതമായ പൊതുസ്ഥലങ്ങളിൽ നിന്ന് മാത്രം പുഴ കാണുക.","கோட்டத்தறை பகுதியில் பவானி ஆறும் பள்ளத்தாக்கும் அழகிய காட்சியளிக்கின்றன. பாதுகாப்பான பொதுப் பகுதியிலிருந்து மட்டும் ஆற்றைப் பாருங்கள்."],river),
 guide("bhavani-bridge","Rivers","view-only",["Bhavani River Bridge","ഭവാനിപ്പുഴ പാലം","பவானி ஆற்றுப்பாலம்"],agali,
 ["River crossings near Agali offer views of the Bhavani and its landscape. Use only safe, publicly accessible viewing areas and avoid active traffic lanes.","അഗളിക്ക് സമീപത്തെ പുഴപ്പാലങ്ങൾ ഭവാനിപ്പുഴയുടെയും ചുറ്റുമുള്ള പ്രദേശങ്ങളുടെയും കാഴ്ച നൽകുന്നു. വാഹനഗതാഗതമുള്ള പാലത്തിൽ നിൽക്കരുത്.","அகளி அருகே பவானி ஆற்றின் காட்சியைக் காணலாம். போக்குவரத்து உள்ள பாலத்தில் நிற்க வேண்டாம்."],river),
 guide("parappanthara","Rivers","restricted",["Parappanthara Riverside","പരപ്പന്തറ പുഴയോരം","பரப்பந்தறை ஆற்றங்கரை"],["Near Thavalam","താവളത്തിന് സമീപം","தாவளம் அருகில்"],
 ["Parappanthara is a stretch of the Bhavani with rocky banks. Serious drowning incidents have occurred here. This is river safety information, not a recommended swimming destination.","ഭവാനിപ്പുഴയുടെ പാറകൾ നിറഞ്ഞ ഭാഗമാണ് പരപ്പന്തറ. ഇവിടെ ഗുരുതരമായ മുങ്ങിമരണങ്ങൾ ഉണ്ടായിട്ടുണ്ട്. കുളിക്കാനോ നീന്താനോ പുഴയിലിറങ്ങരുത്.","பவானி ஆற்றின் பாறைகள் நிறைந்த பகுதி பரப்பந்தறை. இங்கு தீவிரமான நீரில் மூழ்கும் விபத்துகள் நடந்துள்ளன. ஆற்றில் குளிக்கவோ நீந்தவோ வேண்டாம்."],
 ["Respect barriers and police directions. Do not enter the river or approach dangerous pools.","നിയന്ത്രണങ്ങളും പൊലീസിന്റെ നിർദേശങ്ങളും പാലിക്കുക. പുഴയിലിറങ്ങരുത്; അപകടകരമായ കയങ്ങൾക്ക് സമീപം പോകരുത്.","தடைகள் மற்றும் காவல்துறை அறிவுரைகளைப் பின்பற்றவும். ஆற்றில் இறங்கவோ ஆபத்தான நீரிடங்களை அணுகவோ வேண்டாம்."],
 {aliases:"Parappanthara Parappan Thara Parappanthara River Viewpoint Parappanthara River View point",guideSource:"https://www.attappadionline.in/news/en/news_1798351974403"}),
 guide("siruvani","Rivers","restricted",["Siruvani Dam","ശിരുവാണി ഡാം","சிறுவாணி அணை"],sholayur,
 ["Siruvani's reservoir is framed by forested mountain slopes. Access to the dam and protected surroundings must be confirmed with the responsible authority.","പച്ചപ്പുനിറഞ്ഞ മലനിരകൾക്കിടയിലെ ജലാശയമാണ് ശിരുവാണി. ഡാമിലേക്കും സംരക്ഷിത വനപ്രദേശത്തേക്കുമുള്ള പ്രവേശനം ബന്ധപ്പെട്ട വകുപ്പിൽ നിന്ന് ഉറപ്പാക്കണം.","காடுகள் சூழ்ந்த மலைகளுக்கு இடையே சிறுவாணி நீர்த்தேக்கம் உள்ளது. அணைக்கட்டுக்கும் பாதுகாக்கப்பட்ட பகுதிக்கும் அனுமதியைச் சம்பந்தப்பட்ட துறையிடம் உறுதி செய்யவும்."],local),
 guide("ommala","Viewpoints","check",["Ommala View Point","ഓമ്മല വ്യൂ പോയിന്റ്","ஓம்மலா வியூ பாயிண்ட்"],agali,
 ["A hillside landscape candidate in the Agali area. Verify the approach and access before setting off; an unverified map route is not a travel recommendation.","അഗളി മേഖലയിലെ മലക്കാഴ്ചകൾക്കായി പരിഗണിക്കാവുന്ന ഇടം. കൃത്യമായ വഴിയും പ്രവേശനവും നാട്ടിൽ സ്ഥിരീകരിക്കുക.","அகளி பகுதியில் மலைக்காட்சிக்கான இடமாகக் குறிப்பிடப்படுகிறது. சரியான பாதையையும் அனுமதியையும் உள்ளூரில் உறுதி செய்யவும்."],local),
 guide("kallippara","Viewpoints","check",["Kallippara View Point","കല്ലിപ്പാറ വ്യൂ പോയിന്റ്","கல்லிப்பாறை வியூ பாயிண்ட்"],sholayur,
 ["A ridge-view candidate for mountain scenery in the Sholayur area. The exact location and lawful public access should be confirmed before visiting.","ഷോളയൂർ മേഖലയിലെ മലനിരകളുടെ കാഴ്ചയ്ക്ക് പരിഗണിക്കാവുന്ന ഇടം. കൃത്യമായ സ്ഥലവും പൊതുജന പ്രവേശനവും ഉറപ്പാക്കുക.","சோலையூர் பகுதியில் மலைக்காட்சிக்கான இடமாகக் கருதப்படுகிறது. சரியான இருப்பிடமும் பொதுமக்கள் அணுகலும் உறுதி செய்யப்பட வேண்டும்."],local),
 guide("ghat-road","Scenic drives","view-only",["Attappadi Ghat Road","അട്ടപ്പാടി ചുരം റോഡ്","அட்டப்பாடி மலைப்பாதை"],["Mannarkkad – Mukkali","മണ്ണാർക്കാട് – മുക്കാലി","மன்னார்க்காடு – முக்காலி"],
 ["The winding western approach from Mannarkkad towards Mukkali passes through forested hills. Take time for the drive and stay alert on bends.","മണ്ണാർക്കാട് നിന്ന് മുക്കാലിയിലേക്കുള്ള വളവുകൾ നിറഞ്ഞ ചുരം റോഡിൽ മലനിരകളും വനക്കാഴ്ചകളും കാണാം. വളവുകളിൽ ജാഗ്രത പാലിക്കുക.","மன்னார்க்காட்டிலிருந்து முக்காலி செல்லும் மலைப்பாதையில் காடுகளையும் மலைகளையும் காணலாம். வளைவுகளில் கவனமாக ஓட்டுங்கள்."],
 ["Stop only at a designated safe pull-off, never on bends. Check road notices before travel.","സുരക്ഷിതമായി വാഹനം നിർത്താൻ അനുവദിച്ച സ്ഥലങ്ങളിൽ മാത്രം നിർത്തുക. യാത്രയ്ക്കു മുമ്പ് റോഡ് അറിയിപ്പുകൾ പരിശോധിക്കുക.","பாதுகாப்பாக நிறுத்த அனுமதிக்கப்பட்ட இடங்களில் மட்டும் நிறுத்தவும். சாலை அறிவிப்புகளை முன்பே பாருங்கள்."],
 {image:"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Mannarkkad-Attappadi_road_hair-pin_bend.jpg/960px-Mannarkkad-Attappadi_road_hair-pin_bend.jpg",photoCredit:"Ramesh Kunnappully / Wikimedia Commons · CC BY-SA 4.0",photoSource:"https://commons.wikimedia.org/wiki/File:Mannarkkad-Attappadi_road_hair-pin_bend.jpg",photoLicense:"https://creativecommons.org/licenses/by-sa/4.0/"}),
 guide("agali-forest","Nature","restricted",["Agali Forest Landscape","അഗളിയിലെ വനക്കാഴ്ചകൾ","அகளி வனக்காட்சிகள்"],agali,
 ["Discover valley scenery and birdlife from permitted public roads. Arrange any protected forest activities through the relevant authority.","അനുവദനീയമായ പൊതുവഴികളിൽ നിന്ന് പ്രകൃതിയും പക്ഷികളും നിരീക്ഷിക്കാം. സംരക്ഷിത വനത്തിലെ പരിപാടികൾ അധികൃതർ വഴി ക്രമീകരിക്കുക.","அனுமதிக்கப்பட்ட பொதுச் சாலைகளில் இருந்து இயற்கையையும் பறவைகளையும் காணலாம். பாதுகாக்கப்பட்ட காட்டில் சுற்றுலாவை அதிகாரிகள் வழியாக ஏற்பாடு செய்யவும்."],forest)
];
export function normalizedPlace(value:string) { return value.normalize("NFKC").toLocaleLowerCase().replace(/[\s\p{P}\p{S}]/gu,""); }
export function guideMatch(item:ExplorePlace) {
 return guidePlaces.find(g=>item.guideKey===g.guideKey || normalizedPlace(item.nameEn)===normalizedPlace(g.nameEn) || (g.guideKey==="parappanthara" && /parappanthara/i.test(item.nameEn)));
}
export function categoryFor(item:ExplorePlace):ExploreCategory {
 if(item.category) return item.category;
 const name=item.nameEn.toLowerCase();
 if(/river|bridge|riverside|dam|parappan/.test(name))return "Rivers";
 if(/view|nallashinka/.test(name))return "Viewpoints";
 if(/moolagangal|temple|heritage|peak/.test(name))return "Heritage";
 if(/park|forest|waterfall/.test(name))return "Nature";
 return "Other";
}
export function mergeExplorePlaces(items:ExplorePlace[]):ExplorePlace[] {
 const covered=new Set<string>();const result:ExplorePlace[]=[];
 for(const item of [...items].sort((a,b)=>Number(Boolean(b.guideKey))-Number(Boolean(a.guideKey)))) {
  const g=guideMatch(item);
  if(g) {
   if(covered.has(g.guideKey!)) continue;
   covered.add(g.guideKey!);
   // Only an explicit editor guide record replaces the reviewed copy. Old entries retain IDs and linked bus stops.
   result.push(item.guideKey ? {...g,...item} : {...item,...g,id:item.id,nearestStop:item.nearestStop||g.nearestStop});
  } else result.push({...item,category:categoryFor(item),accessStatus:item.accessStatus || (/moolagangal/i.test(item.nameEn)?"restricted":"check"),...(/narasimukku/i.test(item.nameEn)&&(item.image||"").includes("Narasimukk")?{photoCredit:"Nativeplants garden / Wikimedia Commons · CC BY-SA 3.0",photoSource:"https://commons.wikimedia.org/wiki/File:Narasimukk,_Attappadi.jpg",photoLicense:"https://creativecommons.org/licenses/by-sa/3.0/"}:{})});
 }
 return [...guidePlaces.filter(g=>!covered.has(g.guideKey!)),...result].sort((a,b)=> {
 const rank=(v:ExplorePlace)=>v.guideKey==="silent-valley"?0:v.guideKey==="malleswaran"?1:v.guideKey==="sairandhri"?2:v.guideKey==="ghat-road"?3:v.image?4:5;
 return rank(a)-rank(b);
 });
}
export function placePoint(item:ExplorePlace):[number,number]|null {
 if(!item.locationVerified || item.latitude==null || item.longitude==null || String(item.latitude).trim()==="" || String(item.longitude).trim()==="" || item.accessStatus==="restricted" || item.accessStatus==="view-only" || item.accessStatus==="check")return null;
 const a=Number(item.latitude),b=Number(item.longitude);return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180?[a,b]:null;
}
export function matchesPlace(item:ExplorePlace,q:string) {
 const n=normalizedPlace(q);return !n || normalizedPlace([item.nameEn,item.nameMl,item.nameTa,item.locationEn,item.locationMl,item.locationTa,item.aliases,categoryFor(item)].filter(Boolean).join(" ")).includes(n);
}
export function kmBetween(a:[number,number],b:[number,number]) {
 const r=Math.PI/180,dlat=(b[0]-a[0])*r,dlon=(b[1]-a[1])*r;
 const h=Math.sin(dlat/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dlon/2)**2;
 return 6371*2*Math.asin(Math.min(1,Math.sqrt(h)));
}
