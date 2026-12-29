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
const local:Tri=["Confirm public access, the route and road condition locally before your visit.","പോകുന്നതിന് മുമ്പ് വഴി, റോഡിന്റെ അവസ്ഥ, അവിടേക്ക് പോകാൻ അനുവാദമുണ്ടോ എന്നിവ നാട്ടിൽ അന്വേഷിച്ചറിയുക.","செல்வதற்கு முன் பொதுமக்கள் அணுகல், பாதை மற்றும் சாலை நிலையை உள்ளூரில் உறுதி செய்யவும்."];
const river:Tri=["View from a safe permitted public place only. Do not enter or bathe in the river, even when it looks calm.","സുരക്ഷിതമായി നിൽക്കാൻ കഴിയുന്ന പൊതുസ്ഥലങ്ങളിൽ നിന്ന് മാത്രം പുഴ കാണുക. ഒഴുക്ക് കുറവാണെന്ന് തോന്നിയാലും പുഴയിലിറങ്ങുകയോ കുളിക്കുകയോ ചെയ്യരുത്.","பாதுகாப்பான அனுமதிக்கப்பட்ட பொதுப் பகுதியிலிருந்து மட்டும் ஆற்றைப் பாருங்கள். நீர் அமைதியாக இருந்தாலும் இறங்கவோ குளிக்கவோ வேண்டாம்."];
const forest:Tri=["Check the current programme, fees and permission with the Forest Department. Follow the guide; no river bathing or unauthorised forest entry.","വനംവകുപ്പുമായി ബന്ധപ്പെട്ട് ലഭ്യമായ Safari, സമയക്രമം, നിരക്ക്, Permit എന്നിവ മുൻകൂട്ടി ഉറപ്പാക്കുക. Guide നൽകുന്ന നിർദേശങ്ങൾ പാലിക്കുക. പുഴയിൽ കുളിക്കരുത്; അനുവാദമില്ലാതെ കാട്ടിൽ കയറരുത്.","தற்போதைய சுற்றுலா, கட்டணம், அனுமதியை வனத்துறையிடம் உறுதி செய்யவும். வழிகாட்டியின் அறிவுரையைப் பின்பற்றுங்கள்; ஆற்றில் குளிக்க வேண்டாம்."];
export const guidePlaces:ExplorePlace[] = [
 guide("silent-valley","Nature","permit",["Silent Valley National Park","സൈലന്റ് വാലി National Park","சைலண்ட் வேலி தேசியப் பூங்கா"],mukkali,
 ["Silent Valley protects rare tropical evergreen forest in the Western Ghats. Begin at Mukkali for an authorised Forest Department programme. The forest is renowned for its biodiversity and conservation history.","പശ്ചിമഘട്ടത്തിലെ അപൂർവ നിത്യഹരിത വനങ്ങളിൽ ഒന്നാണ് സൈലന്റ് വാലി. മുക്കാലിയിൽ നിന്ന് വനംവകുപ്പിന്റെ Guided Safari വഴി കാടിന്റെ ഭംഗിയും വന്യജീവികളും അടുത്തറിയാം. ഈ വനത്തിന്റെ സംരക്ഷണത്തിനും വലിയൊരു ചരിത്രമുണ്ട്.","மேற்குத் தொடர்ச்சி மலையின் அரிய பசுமை மாறாக் காடு சைலண்ட் வேலி. முக்காலியிலிருந்து வனத்துறையின் அங்கீகரிக்கப்பட்ட சுற்றுலாவில் பங்கேற்கலாம். பல்லுயிர் வளமும் பாதுகாப்பு வரலாறும் இதன் சிறப்பு."],forest,
 {image:"https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1d/Evergreen_forest_of_Silent_Valley_Np_Kerala.jpg/960px-Evergreen_forest_of_Silent_Valley_Np_Kerala.jpg",photoCredit:"Davidvraju / Wikimedia Commons · CC0",photoSource:"https://commons.wikimedia.org/wiki/File:Evergreen_forest_of_Silent_Valley_Np_Kerala.jpg",photoLicense:"https://creativecommons.org/publicdomain/zero/1.0/",bookingUrl:info,guideSource:official,nearestStop:"Mukkali",aliases:"Silent Valley Sairandhri safari Mukkali",reviewedOn:"2026-12-29",latitude:11.0640875,longitude:76.537671875,locationVerified:true}),
 guide("sairandhri","Nature","permit",["Sairandhri & Kunthi River","സൈരന്ധ്രി & കുന്തിപ്പുഴ","சைரந்திரி மற்றும் குந்தி ஆறு"],mukkali,
 ["Within Silent Valley, the authorised Sairandhri programme gives visitors a forest panorama and may include a guided walk near the Kunthi River.","സൈലന്റ് വാലിയിലെ സൈരന്ധ്രി Safari കാടിന്റെ മനോഹരമായ കാഴ്ചകൾ സമ്മാനിക്കുന്നു. വനംവകുപ്പ് അനുവദിക്കുന്ന ദിവസങ്ങളിൽ Guide-നൊപ്പം കുന്തിപ്പുഴയ്ക്കരികിലേക്കുള്ള Trekking-ലും പങ്കെടുക്കാം.","சைலண்ட் வேலியின் அங்கீகரிக்கப்பட்ட சைரந்திரி சுற்றுலாவில் காட்டின் காட்சிகளையும் குந்தி ஆற்றோர நடைப்பயணத்தையும் ரசிக்கலாம்."],forest,
 {image:"https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Watch_Tower_%40_Silent_Valley_National_Park_-_panoramio.jpg/960px-Watch_Tower_%40_Silent_Valley_National_Park_-_panoramio.jpg",photoCredit:"Jaseem Hamza / Wikimedia Commons · CC BY 3.0",photoSource:"https://commons.wikimedia.org/wiki/File:Watch_Tower_@_Silent_Valley_National_Park_-_panoramio.jpg",photoLicense:"https://creativecommons.org/licenses/by/3.0/",bookingUrl:info,guideSource:official,nearestStop:"Mukkali"}),
 guide("malleswaran","Heritage","view-only",["Malleswaran Peak","മല്ലീശ്വരൻ മല","மல்லேஸ்வரன் மலை"],agali,
 ["Malleswaran is a striking mountain with deep spiritual significance for Attappadi's Indigenous communities. Admire its silhouette from lawful public roads and respect local traditions.","അട്ടപ്പാടിയിലെ ആദിവാസി സമൂഹം ഏറെ പുണ്യത്തോടെ കാണുന്ന മലയാണ് മല്ലീശ്വരൻ മല. പൊതുവഴികളിലെ സുരക്ഷിതമായ ഇടങ്ങളിൽ നിന്ന് മലയുടെ ഭംഗി കാണാം. ഇവിടത്തെ ആചാരങ്ങളെയും വിശ്വാസങ്ങളെയും മാനിക്കണം.","அட்டப்பாடியின் பழங்குடி மக்களுக்குப் புனிதமான சிகரம் மல்லேஸ்வரன் மலை. பொதுச் சாலையிலிருந்து மலைக்காட்சியைக் கண்டு உள்ளூர் மரபுகளை மதியுங்கள்."],
 ["Do not attempt an unauthorised summit climb.","അനുമതിയില്ലാതെ മല കയറരുത്.","அனுமதியின்றி மலை ஏற வேண்டாம்."],
 {image:"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Malleswaran_Hills%2C_Thavalam%2C_Attapadi%2C_Kerala_01.jpg/960px-Malleswaran_Hills%2C_Thavalam%2C_Attapadi%2C_Kerala_01.jpg",photoCredit:"Jvvsureshin / Wikimedia Commons · CC BY-SA 4.0",photoSource:"https://commons.wikimedia.org/wiki/File:Malleswaran_Hills,_Thavalam,_Attapadi,_Kerala_01.jpg",photoLicense:"https://creativecommons.org/licenses/by-sa/4.0/",guideSource:"https://www.keralatourism.org/malabar/attappadi/40",aliases:"Malleeshwaran Mallishwara Malleswaram"}),
 guide("attappadi-viewpoint","Viewpoints","check",["Attappadi Viewpoint","അട്ടപ്പാടി Viewpoint","அட்டப்பாடி வியூ பாயிண்ட்"],agali,
 ["A viewpoint near Agali where the valley's ridges and rolling hills frame the landscape. The exact public access point needs local confirmation.","അഗളിക്ക് സമീപം മലനിരകളുടെയും താഴ്‌വരയുടെയും മനോഹരമായ കാഴ്ചകൾ കാണാവുന്ന ഇടം. കൃത്യമായ വഴിയും പൊതുജനങ്ങൾക്ക് പോകാൻ കഴിയുന്ന ഭാഗവും നാട്ടിൽ അന്വേഷിച്ചറിയുക.","அகளி அருகே மலைகளையும் பள்ளத்தாக்கையும் காணும் இடம். பொதுமக்கள் செல்லும் சரியான இடத்தை உள்ளூரில் உறுதி செய்யவும்."],local),
 guide("kottathara-bridge","Rivers","view-only",["Kottathara River Bridge","കോട്ടത്തറ പാലം","கோட்டத்தறை ஆற்றுப்பாலம்"],["Kottathara","കോട്ടത്തറ","கோட்டத்தறை"],
 ["The Bhavani corridor around Kottathara is a scenic part of the valley. The bridge marks a river crossing; admire the water from a safe and lawful viewing area.","കോട്ടത്തറയിലെ ഭവാനിപ്പുഴയും ചുറ്റുമുള്ള മലനിരകളും മനോഹരമായ കാഴ്ചയാണ്. സുരക്ഷിതമായി നിൽക്കാൻ കഴിയുന്ന സ്ഥലങ്ങളിൽ നിന്ന് മാത്രം പുഴ കാണുക.","கோட்டத்தறை பகுதியில் பவானி ஆறும் பள்ளத்தாக்கும் அழகிய காட்சியளிக்கின்றன. பாதுகாப்பான பொதுப் பகுதியிலிருந்து மட்டும் ஆற்றைப் பாருங்கள்."],river),
 guide("bhavani-bridge","Rivers","view-only",["Bhavani River Bridge","ഭവാനിപ്പുഴ പാലം","பவானி ஆற்றுப்பாலம்"],agali,
 ["River crossings near Agali offer views of the Bhavani and its landscape. Use only safe, publicly accessible viewing areas and avoid active traffic lanes.","അഗളിക്ക് സമീപമുള്ള പാലത്തിനരികിൽ നിന്ന് ഭവാനിപ്പുഴയും ചുറ്റുമുള്ള പ്രകൃതിയും കാണാം. വാഹനങ്ങൾ പോകുന്ന പാലത്തിൽ കാഴ്ച കാണാൻ നിൽക്കരുത്.","அகளி அருகே பவானி ஆற்றின் காட்சியைக் காணலாம். போக்குவரத்து உள்ள பாலத்தில் நிற்க வேண்டாம்."],river),
 guide("parappanthara","Rivers","restricted",["Parappanthara Riverside","പരപ്പന്തറ പുഴയോരം","பரப்பந்தறை ஆற்றங்கரை"],["Near Thavalam","താവളത്തിന് സമീപം","தாவளம் அருகில்"],
 ["Parappanthara is a stretch of the Bhavani with rocky banks. Serious drowning incidents have occurred here. This is river safety information, not a recommended swimming destination.","ഭവാനിപ്പുഴയിലെ പാറക്കെട്ടുകൾ നിറഞ്ഞ മനോഹരമായ പ്രദേശമാണ് പരപ്പന്തറ. എന്നാൽ ഇവിടെ നിരവധി മുങ്ങിമരണങ്ങൾ നടന്നിട്ടുണ്ട്. പുഴയിൽ കുളിക്കാനോ നീന്താനോ ഇറങ്ങരുത്.","பவானி ஆற்றின் பாறைகள் நிறைந்த பகுதி பரப்பந்தறை. இங்கு தீவிரமான நீரில் மூழ்கும் விபத்துகள் நடந்துள்ளன. ஆற்றில் குளிக்கவோ நீந்தவோ வேண்டாம்."],
 ["Respect barriers and police directions. Do not enter the river or approach dangerous pools.","പൊലീസിന്റെ മുന്നറിയിപ്പുകളും നിയന്ത്രണങ്ങളും പാലിക്കുക. പുഴയിലിറങ്ങരുത്. അപകടസാധ്യതയുള്ള കയങ്ങളുടെ അരികിലേക്ക് പോലും പോകരുത്.","தடைகள் மற்றும் காவல்துறை அறிவுரைகளைப் பின்பற்றவும். ஆற்றில் இறங்கவோ ஆபத்தான நீரிடங்களை அணுகவோ வேண்டாம்."],
 {aliases:"Parappanthara Parappan Thara Parappanthara River Viewpoint Parappanthara River View point",guideSource:"https://www.attappadionline.in/news/en/news_1798351974403"}),
 guide("siruvani","Rivers","restricted",["Siruvani Dam","ശിരുവാണി ഡാം","சிறுவாணி அணை"],sholayur,
 ["Siruvani's reservoir is framed by forested mountain slopes. Access to the dam and protected surroundings must be confirmed with the responsible authority.","കാടും മലനിരകളും നിറഞ്ഞ പ്രദേശത്താണ് ശിരുവാണി ഡാം. ഡാം സന്ദർശിക്കാനും വനത്തിലേക്ക് പോകാനും അനുവാദമുണ്ടോ എന്ന് ബന്ധപ്പെട്ട വകുപ്പിൽ അന്വേഷിക്കണം.","காடுகள் சூழ்ந்த மலைகளுக்கு இடையே சிறுவாணி நீர்த்தேக்கம் உள்ளது. அணைக்கட்டுக்கும் பாதுகாக்கப்பட்ட பகுதிக்கும் அனுமதியைச் சம்பந்தப்பட்ட துறையிடம் உறுதி செய்யவும்."],local),
 guide("ommala","Viewpoints","check",["Ommala View Point","ഓമ്മല Viewpoint","ஓம்மலா வியூ பாயிண்ட்"],agali,
 ["A hillside landscape candidate in the Agali area. Verify the approach and access before setting off; an unverified map route is not a travel recommendation.","അഗളി മേഖലയിലെ മലനിരകളുടെ കാഴ്ച കാണാവുന്ന ഇടമാണ് ഓമ്മല. കൃത്യമായ വഴി അറിയാവുന്നവരോട് അന്വേഷിക്കുക. അനുവാദമുള്ള വഴികളിലൂടെ മാത്രം പോകുക.","அகளி பகுதியில் மலைக்காட்சிக்கான இடமாகக் குறிப்பிடப்படுகிறது. சரியான பாதையையும் அனுமதியையும் உள்ளூரில் உறுதி செய்யவும்."],local),
 guide("kallippara","Viewpoints","check",["Kallippara View Point","കല്ലിപ്പാറ Viewpoint","கல்லிப்பாறை வியூ பாயிண்ட்"],sholayur,
 ["A ridge-view candidate for mountain scenery in the Sholayur area. The exact location and lawful public access should be confirmed before visiting.","ഷോളയൂർ ഭാഗത്തെ മലനിരകൾ കാണാൻ കഴിയുന്ന ഇടമാണ് കല്ലിപ്പാറ. കൃത്യമായ സ്ഥലവും അവിടേക്ക് പൊതുജനങ്ങൾക്ക് പോകാൻ അനുവാദമുണ്ടോ എന്നും നാട്ടിൽ അന്വേഷിച്ചറിയുക.","சோலையூர் பகுதியில் மலைக்காட்சிக்கான இடமாகக் கருதப்படுகிறது. சரியான இருப்பிடமும் பொதுமக்கள் அணுகலும் உறுதி செய்யப்பட வேண்டும்."],local),
 guide("ghat-road","Scenic drives","view-only",["Attappadi Ghat Road","അട്ടപ്പാടി ചുരം റോഡ്","அட்டப்பாடி மலைப்பாதை"],["Mannarkkad – Mukkali","മണ്ണാർക്കാട് – മുക്കാലി","மன்னார்க்காடு – முக்காலி"],
 ["The winding western approach from Mannarkkad towards Mukkali passes through forested hills. Take time for the drive and stay alert on bends.","മണ്ണാർക്കാട് നിന്ന് മുക്കാലിയിലേക്കുള്ള ചുരം യാത്രയിൽ കാടിന്റെയും മലനിരകളുടെയും ഭംഗി കാണാം. ഹെയർപിൻ വളവുകളിൽ ശ്രദ്ധിച്ച് വാഹനം ഓടിക്കുക.","மன்னார்க்காட்டிலிருந்து முக்காலி செல்லும் மலைப்பாதையில் காடுகளையும் மலைகளையும் காணலாம். வளைவுகளில் கவனமாக ஓட்டுங்கள்."],
 ["Stop only at a designated safe pull-off, never on bends. Check road notices before travel.","കാഴ്ച കാണാൻ വാഹനം നിർത്തുമ്പോൾ സുരക്ഷിതവും അനുവാദമുള്ളതുമായ സ്ഥലം തിരഞ്ഞെടുക്കുക. വളവുകളിൽ നിർത്തരുത്. യാത്രയ്ക്ക് മുമ്പ് റോഡുമായി ബന്ധപ്പെട്ട Updates പരിശോധിക്കുക.","பாதுகாப்பாக நிறுத்த அனுமதிக்கப்பட்ட இடங்களில் மட்டும் நிறுத்தவும். சாலை அறிவிப்புகளை முன்பே பாருங்கள்."],
 {image:"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Mannarkkad-Attappadi_road_hair-pin_bend.jpg/960px-Mannarkkad-Attappadi_road_hair-pin_bend.jpg",photoCredit:"Ramesh Kunnappully / Wikimedia Commons · CC BY-SA 4.0",photoSource:"https://commons.wikimedia.org/wiki/File:Mannarkkad-Attappadi_road_hair-pin_bend.jpg",photoLicense:"https://creativecommons.org/licenses/by-sa/4.0/"}),
 guide("agali-forest","Nature","restricted",["Agali Forest Landscape","അഗളിയിലെ വനക്കാഴ്ചകൾ","அகளி வனக்காட்சிகள்"],agali,
 ["Discover valley scenery and birdlife from permitted public roads. Arrange any protected forest activities through the relevant authority.","അഗളിയിലെ പൊതുവഴികളിലൂടെ സഞ്ചരിക്കുമ്പോൾ കാടിന്റെ ഭംഗിയും പക്ഷികളെയും കാണാം. Forest Trekking പോലുള്ള പരിപാടികൾ വനംവകുപ്പിന്റെ അനുവാദത്തോടെ മാത്രം നടത്തുക.","அனுமதிக்கப்பட்ட பொதுச் சாலைகளில் இருந்து இயற்கையையும் பறவைகளையும் காணலாம். பாதுகாக்கப்பட்ட காட்டில் சுற்றுலாவை அதிகாரிகள் வழியாக ஏற்பாடு செய்யவும்."],forest)
];
export function normalizedPlace(value:string) { return value.normalize("NFKC").toLocaleLowerCase().replace(/വ്യൂ\s*പോയിന്റ്|വ്യൂപോയിന്റ്|വ്യൂ\s*പോയിൻ്റ്/g,"viewpoint").replace(/ദേശീയോദ്യാനം/g,"nationalpark").replace(/[\s\p{P}\p{S}]/gu,""); }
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
