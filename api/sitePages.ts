import { escapeHtml as e, origin, safeJson, stripDefaultSeo } from "./articleHtml.js";
import { articleShareUrl, isArticleLanguage, validStoryId, type ArticleLanguage } from "../src/utils/articleLinks.js";
import type { NewsPost, NoticeItem } from "../src/types.js";
import { noticePath } from "../src/utils/noticeLinks.js";
import { articleLastmod } from "../src/utils/articleFreshness.js";
import { newsArchivePath } from "../src/utils/discoverySeo.js";

const languages = ["ml","en","ta"] as const;
const langNames = {ml:"മലയാളം",en:"English",ta:"தமிழ்"};
const email = "attappadi.online@gmail.com";
export const informationPages = ["about","contact","editorial-policy","privacy","notices"] as const;
export type InformationPage = typeof informationPages[number];
type Copy = {title:string; intro:string; sections: readonly [string,string][]};
export const publicPageCopy: Record<InformationPage,Record<ArticleLanguage,Copy>> = {
 about: {
  en:{title:"About Attappadi Online",intro:"Local news, public information and community services for the Attappadi hills.",sections:[
   ["Our coverage","Attappadi Online covers Agali, Mukkali, Thavalam, Kottathara, Sholayur, Pudur, Anaikatty and surrounding communities. Read news and notices, find bus timings and explore local places and services in Malayalam, English and Tamil."],
   ["Community and editorial","Our local news and editorial columns are separate from readers’ contributions. Residents can submit information and opinions through the website for editorial review."],
   ["Get in touch","Contact the editorial desk for news tips, feedback, corrections or advertising enquiries."]]},
  ml:{title:"അട്ടപ്പാടി ഓൺലൈനിനെക്കുറിച്ച്",intro:"അട്ടപ്പാടിയിലെ വാർത്തകളും അറിയിപ്പുകളും നാട്ടിലെ സേവനങ്ങളും ഒരിടത്ത്.",sections:[
   ["വാർത്താ മേഖലകൾ","അഗളി, മുക്കാലി, താവളം, കോട്ടത്തറ, ഷോളയൂർ, പുതൂർ, ആനക്കട്ടി തുടങ്ങി അട്ടപ്പാടിയിലെ വിവിധ പ്രദേശങ്ങളാണ് അട്ടപ്പാടി ഓൺലൈൻ വാർത്തകളിലൂടെ ഉൾക്കൊള്ളുന്നത്. വാർത്തകൾ, അറിയിപ്പുകൾ, ബസ് സമയങ്ങൾ, വിനോദസഞ്ചാര കേന്ദ്രങ്ങൾ, പ്രാദേശിക സേവനങ്ങൾ എന്നിവ മലയാളം, ഇംഗ്ലീഷ്, തമിഴ് ഭാഷകളിൽ ലഭ്യമാണ്."],
   ["വായനക്കാരും എഡിറ്റോറിയലും","വാർത്തകളും എഡിറ്റോറിയൽ ലേഖനങ്ങളും വായനക്കാരുടെ അഭിപ്രായങ്ങളിൽ നിന്ന് വേർതിരിച്ചാണ് പ്രസിദ്ധീകരിക്കുന്നത്. നാട്ടിലെ വിവരങ്ങളും അഭിപ്രായങ്ങളും സൈറ്റിലൂടെ എഡിറ്റോറിയൽ പരിശോധനയ്ക്കായി അയയ്ക്കാം."],
   ["ബന്ധപ്പെടാം","വാർത്തകൾ, അഭിപ്രായങ്ങൾ, തിരുത്തലുകൾ, പരസ്യങ്ങൾ എന്നിവ സംബന്ധിച്ച് എഡിറ്റോറിയൽ ഡെസ്കുമായി ബന്ധപ്പെടാം."]]},
  ta:{title:"அட்டப்பாடி ஆன்லைன் பற்றி",intro:"அட்டப்பாடி மலைப்பகுதியின் உள்ளூர் செய்திகள், அறிவிப்புகள் மற்றும் சேவைகள்.",sections:[
   ["செய்திப் பகுதிகள்","அகளி, முக்காலி, தாவளம், கோட்டத்தறை, சோலையூர், புதூர், ஆனைகட்டி உள்ளிட்ட பகுதிகளின் செய்திகள், அறிவிப்புகள், பேருந்து நேரங்கள், சுற்றுலா இடங்கள் மற்றும் உள்ளூர் சேவைகள் மலையாளம், ஆங்கிலம், தமிழில் கிடைக்கின்றன."],
   ["வாசகர்களும் ஆசிரியர் குழுவும்","செய்திகளும் ஆசிரியர் குழுவின் கட்டுரைகளும் வாசகர்களின் கருத்துகளிலிருந்து தனியாக வெளியிடப்படுகின்றன. உள்ளூர் தகவல்களையும் கருத்துகளையும் இணையதளம் வழியாக ஆசிரியர் குழுவின் பரிசீலனைக்கு அனுப்பலாம்."],
   ["தொடர்பு கொள்ள","செய்தித் தகவல், கருத்து, திருத்தம், விளம்பரம் தொடர்பான விசாரணைகளுக்கு ஆசிரியர் குழுவைத் தொடர்புகொள்ளலாம்."]]},
 },
 contact:{
  en:{title:"Contact Attappadi Online",intro:"Send news tips, corrections, feedback and advertising enquiries to the editorial desk.",sections:[["News and notices","Include the relevant place, date and details, and only share photographs you have permission to use. You can also use the citizen news form on the homepage."],["Corrections and feedback","Include the article link and explain the information that needs reviewing."],["Advertising","Write to our email address for enquiries about local advertising."]]},
  ml:{title:"അട്ടപ്പാടി ഓൺലൈനുമായി ബന്ധപ്പെടാം",intro:"വാർത്തകൾ, തിരുത്തലുകൾ, അഭിപ്രായങ്ങൾ, പരസ്യങ്ങൾ എന്നിവയ്ക്കായി എഡിറ്റോറിയൽ ഡെസ്കിനെ ബന്ധപ്പെടാം.",sections:[["വാർത്തകളും അറിയിപ്പുകളും","സ്ഥലം, തീയതി, വിശദാംശങ്ങൾ എന്നിവ ഉൾപ്പെടുത്തുക. ഉപയോഗിക്കാൻ അനുമതിയുള്ള ചിത്രങ്ങൾ മാത്രം അയയ്ക്കുക. ഹോം പേജിലെ വാർത്ത അയയ്ക്കാനുള്ള ഫോമും ഉപയോഗിക്കാം."],["തിരുത്തലുകളും അഭിപ്രായങ്ങളും","വാർത്തയുടെ ലിങ്കും പരിശോധിക്കേണ്ട വിവരങ്ങളും അയയ്ക്കുക."],["പരസ്യങ്ങൾ","പ്രാദേശിക പരസ്യങ്ങൾ സംബന്ധിച്ച വിവരങ്ങൾക്ക് ഇമെയിൽ അയയ്ക്കുക."]]},
  ta:{title:"அட்டப்பாடி ஆன்லைனைத் தொடர்புகொள்ள",intro:"செய்திகள், திருத்தங்கள், கருத்துகள், விளம்பரங்கள் தொடர்பாக ஆசிரியர் குழுவைத் தொடர்புகொள்ளலாம்.",sections:[["செய்திகளும் அறிவிப்புகளும்","இடம், தேதி மற்றும் விவரங்களைச் சேர்க்கவும். பயன்படுத்த அனுமதி பெற்ற படங்களை மட்டும் அனுப்பவும். முகப்புப் பக்கத்தில் உள்ள செய்தி சமர்ப்பிப்புப் படிவத்தையும் பயன்படுத்தலாம்."],["திருத்தங்களும் கருத்துகளும்","செய்தியின் இணைப்பையும் சரிபார்க்க வேண்டிய தகவலையும் அனுப்பவும்."],["விளம்பரம்","உள்ளூர் விளம்பரம் தொடர்பான விசாரணைகளுக்கு மின்னஞ்சல் அனுப்பவும்."]]},
 },
 "editorial-policy":{
  en:{title:"Editorial Standards",intro:"The principles guiding Attappadi Online’s news, opinion and community coverage.",sections:[["Accuracy and corrections","We aim to report verified facts, identify recommendations and allegations as such, and correct material inaccuracies when identified. Send correction requests with the article link and supporting information."],["News, opinion and advertising","Editorial commentary and readers’ contributions are distinguished from news. Advertising and promotional placements are identified separately."],["Photography and illustrations","Prefer relevant, permitted photographs from the locality. Illustrations and AI-generated visuals should be identified as illustrative and not presented as actual photographs of an incident."],["Community contributions","Citizen submissions are reviewed before publication. Respect privacy and avoid sharing private details unnecessarily. Bus timing estimates and other changing service information should be checked before travel."]]},
  ml:{title:"എഡിറ്റോറിയൽ നയം",intro:"അട്ടപ്പാടി ഓൺലൈനിലെ വാർത്തകൾക്കും അഭിപ്രായങ്ങൾക്കും പ്രാദേശിക വിവരങ്ങൾക്കും പാലിക്കേണ്ട മാർഗനിർദേശങ്ങൾ.",sections:[["വസ്തുതകളും തിരുത്തലുകളും","വസ്തുതകൾ പരിശോധിച്ച് വാർത്ത നൽകുക, ശുപാർശകളും ആരോപണങ്ങളും അതേ രീതിയിൽ അവതരിപ്പിക്കുക, തെറ്റുകൾ കണ്ടെത്തിയാൽ തിരുത്തുക എന്നിവയാണ് ലക്ഷ്യം. തിരുത്തലുകൾ ആവശ്യപ്പെടുമ്പോൾ വാർത്തയുടെ ലിങ്കും ബന്ധപ്പെട്ട വിവരങ്ങളും നൽകുക."],["വാർത്ത, അഭിപ്രായം, പരസ്യം","എഡിറ്റോറിയൽ ലേഖനങ്ങളും വായനക്കാരുടെ അഭിപ്രായങ്ങളും വാർത്തകളിൽ നിന്ന് വേർതിരിക്കുന്നു. പരസ്യങ്ങളും പ്രമോഷനുകളും പ്രത്യേകം അടയാളപ്പെടുത്തുന്നു."],["ചിത്രങ്ങൾ","ബന്ധപ്പെട്ട സ്ഥലത്തെ ഉപയോഗിക്കാൻ അനുമതിയുള്ള യഥാർഥ ചിത്രങ്ങൾക്ക് മുൻഗണന നൽകുന്നു. ചിത്രീകരണങ്ങളും എഐ ഉപയോഗിച്ച് സൃഷ്ടിച്ച ചിത്രങ്ങളും പ്രതീകാത്മകമാണെന്ന് വ്യക്തമാക്കണം; യഥാർഥ സംഭവത്തിന്റെ ചിത്രമായി അവതരിപ്പിക്കരുത്."],["വായനക്കാരുടെ വിവരങ്ങൾ","വായനക്കാർ അയയ്ക്കുന്ന വിവരങ്ങൾ പ്രസിദ്ധീകരിക്കുന്നതിന് മുമ്പ് എഡിറ്റോറിയൽ പരിശോധനയ്ക്ക് വിധേയമാക്കും. സ്വകാര്യത മാനിക്കുകയും അനാവശ്യ വ്യക്തിഗത വിവരങ്ങൾ ഒഴിവാക്കുകയും വേണം. യാത്രയ്ക്ക് മുമ്പ് ഏകദേശ ബസ് സമയങ്ങളും മാറാവുന്ന സേവന വിവരങ്ങളും പരിശോധിക്കുക."]]},
  ta:{title:"ஆசிரியர் நெறிமுறைகள்",intro:"அட்டப்பாடி ஆன்லைனின் செய்திகள், கருத்துகள் மற்றும் சமூகத் தகவல்களுக்கான வழிகாட்டுதல்கள்.",sections:[["துல்லியமும் திருத்தமும்","சரிபார்க்கப்பட்ட உண்மைகளை வழங்கவும், பரிந்துரைகள் மற்றும் குற்றச்சாட்டுகளை அவ்வாறே குறிப்பிடவும், முக்கியத் தவறுகள் கண்டறியப்பட்டால் திருத்தவும் முயல்கிறோம். திருத்தக் கோரிக்கையுடன் செய்தி இணைப்பையும் தொடர்புடைய தகவலையும் அனுப்பவும்."],["செய்தி, கருத்து, விளம்பரம்","ஆசிரியர் குழுவின் கட்டுரைகளும் வாசகர்களின் கருத்துகளும் செய்திகளிலிருந்து தனியாக வைக்கப்படுகின்றன. விளம்பரங்களும் விளம்பரப் பதிவுகளும் தனியாகக் குறிக்கப்படுகின்றன."],["புகைப்படங்களும் விளக்கப்படங்களும்","பயன்படுத்த அனுமதி பெற்ற தொடர்புடைய உள்ளூர் புகைப்படங்களுக்கு முன்னுரிமை அளிக்கப்படுகிறது. AI மூலம் உருவாக்கப்பட்ட படங்களையும் விளக்கப்படங்களையும் குறியீட்டுப் படங்களாகக் குறிப்பிட வேண்டும்; உண்மை நிகழ்வின் புகைப்படமாகக் காட்டக் கூடாது."],["வாசகர்களின் பங்களிப்பு","வாசகர்களின் தகவல்கள் வெளியீட்டுக்கு முன் பரிசீலிக்கப்படுகின்றன. தனியுரிமையை மதித்து தேவையற்ற தனிப்பட்ட தகவல்களைப் பகிர வேண்டாம். பயணத்துக்கு முன் மதிப்பிடப்பட்ட பேருந்து நேரங்களையும் மாறக்கூடிய சேவைத் தகவல்களையும் சரிபார்க்கவும்."]]},
 },
 privacy:{
  en:{title:"Privacy Information",intro:"How the website uses information and how to contact the editorial desk.",sections:[["Website preferences","The website stores your selected language and saved articles in your browser. Clearing your browser’s site data removes these preferences."],["Information you submit","News, opinions, service listings and other forms may collect the details that you choose to provide for review or publication. Submit only information that is relevant and that you have permission to share."],["External services","Links, maps, images and other third-party services may have their own privacy practices. Review those services directly before sharing information with them."],["Questions and requests","For privacy questions or requests concerning information you submitted, contact the editorial desk by email. Avoid sending sensitive personal information unnecessarily."]]},
  ml:{title:"സ്വകാര്യത സംബന്ധിച്ച വിവരങ്ങൾ",intro:"വെബ്സൈറ്റിൽ വിവരങ്ങൾ എങ്ങനെ ഉപയോഗിക്കുന്നു, എഡിറ്റോറിയൽ ഡെസ്കിനെ എങ്ങനെ ബന്ധപ്പെടാം.",sections:[["സൈറ്റ് ക്രമീകരണങ്ങൾ","നിങ്ങൾ തിരഞ്ഞെടുക്കുന്ന ഭാഷയും സേവ് ചെയ്യുന്ന വാർത്തകളും ബ്രൗസറിൽ സൂക്ഷിക്കുന്നു. ബ്രൗസറിലെ സൈറ്റ് ഡാറ്റ നീക്കിയാൽ ഈ ക്രമീകരണങ്ങൾ ഇല്ലാതാകും."],["നിങ്ങൾ അയയ്ക്കുന്ന വിവരങ്ങൾ","വാർത്ത, അഭിപ്രായം, സേവന വിവരങ്ങൾ തുടങ്ങിയ ഫോമുകളിലൂടെ നിങ്ങൾ അയയ്ക്കുന്ന വിവരങ്ങൾ പരിശോധനയ്ക്കോ പ്രസിദ്ധീകരണത്തിനോ ഉപയോഗിക്കാം. ആവശ്യമായതും പങ്കുവയ്ക്കാൻ അനുമതിയുള്ളതുമായ വിവരങ്ങൾ മാത്രം നൽകുക."],["മറ്റ് സേവനങ്ങൾ","ലിങ്കുകൾ, മാപ്പുകൾ, ചിത്രങ്ങൾ, മറ്റ് സേവനങ്ങൾ എന്നിവയ്ക്ക് അതത് സ്വകാര്യതാ നയങ്ങളുണ്ടാകാം. വിവരങ്ങൾ പങ്കുവയ്ക്കുന്നതിന് മുമ്പ് അവ പരിശോധിക്കുക."],["ചോദ്യങ്ങളും അപേക്ഷകളും","സ്വകാര്യത സംബന്ധിച്ച ചോദ്യങ്ങൾക്കും നിങ്ങൾ അയച്ച വിവരങ്ങൾ സംബന്ധിച്ച അപേക്ഷകൾക്കും എഡിറ്റോറിയൽ ഡെസ്കിലേക്ക് ഇമെയിൽ അയയ്ക്കുക. അനാവശ്യമായി സ്വകാര്യ വിവരങ്ങൾ അയയ്ക്കരുത്."]]},
  ta:{title:"தனியுரிமைத் தகவல்",intro:"இணையதளம் தகவல்களை எவ்வாறு பயன்படுத்துகிறது, ஆசிரியர் குழுவை எவ்வாறு தொடர்புகொள்வது.",sections:[["இணையதள விருப்பங்கள்","தேர்ந்தெடுத்த மொழியும் சேமித்த செய்திகளும் உங்கள் உலாவியில் சேமிக்கப்படுகின்றன. இணையதளத் தரவை நீக்கினால் இந்த விருப்பங்கள் நீங்கும்."],["நீங்கள் அனுப்பும் தகவல்கள்","செய்திகள், கருத்துகள், சேவைகள் மற்றும் பிற படிவங்கள் மூலம் அனுப்பும் தகவல்கள் பரிசீலனைக்காகவோ வெளியீட்டுக்காகவோ பயன்படுத்தப்படலாம். தொடர்புடைய, பகிர அனுமதி பெற்ற தகவல்களை மட்டும் அனுப்பவும்."],["வெளிப்புறச் சேவைகள்","இணைப்புகள், வரைபடங்கள், படங்கள் மற்றும் மூன்றாம் தரப்புச் சேவைகளுக்குத் தனியுரிமை நடைமுறைகள் இருக்கலாம். தகவலைப் பகிரும் முன் அவற்றைச் சரிபார்க்கவும்."],["கேள்விகளும் கோரிக்கைகளும்","தனியுரிமை கேள்விகள் அல்லது அனுப்பிய தகவல் தொடர்பான கோரிக்கைகளுக்கு ஆசிரியர் குழுவை மின்னஞ்சல் மூலம் தொடர்புகொள்ளவும். தேவையற்ற தனிப்பட்ட தகவலை அனுப்ப வேண்டாம்."]]},
 },
 notices:{
   en:{title:"Notices & Alerts",intro:"Current public notices and local alerts for Attappadi.",sections:[]},
   ml:{title:"അറിയിപ്പുകളും മുന്നറിയിപ്പുകളും",intro:"അട്ടപ്പാടിയിലെ നിലവിലെ അറിയിപ്പുകളും പ്രാദേശിക മുന്നറിയിപ്പുകളും.",sections:[]},
   ta:{title:"அறிவிப்புகளும் எச்சரிக்கைகளும்",intro:"அட்டப்பாடியின் தற்போதைய உள்ளூர் அறிவிப்புகளும் எச்சரிக்கைகளும்.",sections:[]},
 }
};

export function infoPath(page:InformationPage,language:ArticleLanguage){return `/${page}/${language}`;}
export function infoPageIsValid(value:unknown):value is InformationPage {return typeof value==="string" && (informationPages as readonly string[]).includes(value);}
const textFor = (item: NoticeItem, lang:ArticleLanguage, field:"title"|"content") => {
 const preferred = lang==="ml"?"Ml":lang==="ta"?"Ta":"En";
 const values = item as unknown as Record<string,unknown>;
 return [preferred,"En","Ml","Ta"].map(s=>values[field+s]).find((v):v is string=>typeof v==="string"&&!!v.trim()) || "";
};
const altPageLinks = (path:(lang:ArticleLanguage)=>string) => languages.map(lang=>`<link rel="alternate" hreflang="${lang}" href="${e(origin+path(lang))}">`).join("\n");
function header(language:ArticleLanguage,path:(lang:ArticleLanguage)=>string) {
 return `<header lang="en" class="bg-[#202020] border-b-4 border-[#94d900] text-white"><div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4"><a class="flex min-h-11 items-center gap-3" href="/"><img src="/attappadi-mark.svg" alt="" class="h-11 w-11 rounded-full bg-white p-1"><span class="ao-brand-wordmark text-2xl font-extrabold">attappadi <span class="text-[#b6e64b]">online</span></span></a><nav aria-label="Content language" class="flex gap-1">${languages.map(lang=>`<a lang="${lang}" href="${e(path(lang))}" ${lang===language?'aria-current="page"':""} class="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-bold ${lang===language?"bg-[#ffe500] text-[#202020]":"text-white hover:bg-white/15"}">${langNames[lang]}</a>`).join("")}</nav></div></header>`;
}
function footer(language:ArticleLanguage) {
 return `<footer lang="en" class="mt-10 border-t border-[#dce7d8] bg-[#202020] p-6 text-sm text-white"><nav class="mx-auto flex max-w-5xl flex-wrap gap-5" aria-label="Publication information"><a class="underline" href="/">Home</a><a class="underline" href="/about/${language}">About</a><a class="underline" href="/contact/${language}">Contact</a><a class="underline" href="/editorial-policy/${language}">Editorial Policy</a><a class="underline" href="/privacy/${language}">Privacy</a><a class="underline" href="/notices/${language}">Notices &amp; Alerts</a></nav></footer>`;
}
function shell(template:string, lang:ArticleLanguage, title:string, description:string, pathname:string, body:string, path:(lang:ArticleLanguage)=>string, staticPage=true, noindex=false) {
 const pageUrl=origin+pathname;const desc=Array.from(description.replace(/\s+/g," ").trim()).slice(0,180).join("");
 const tags = `<link rel="canonical" href="${e(pageUrl)}"><meta name="description" content="${e(desc)}"><meta property="og:type" content="website"><meta property="og:site_name" content="Attappadi Online"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}"><meta property="og:url" content="${e(pageUrl)}"><meta property="og:image" content="${origin}/social-preview.jpg"><meta name="twitter:card" content="summary_large_image">${noindex?'<meta name="robots" content="noindex">':altPageLinks(path)}<script type="application/ld+json">${safeJson({"@context":"https://schema.org","@type":"WebPage",name:title,description:desc,url:pageUrl,inLanguage:lang,isPartOf:{"@type":"WebSite",name:"Attappadi Online",url:origin}})}</script>`;
 const font=lang==="ml"?"font-anek-malayalam":lang==="ta"?"font-anek-tamil":"font-anek-english";
 return stripDefaultSeo(template).replace('<html lang="en">',`<html lang="${lang}">`).replace("<title>Attappadi Online</title>",()=>`<title>${e(title)} | Attappadi Online</title>${tags}`).replace('<div id="root"></div>',()=>`<div id="root"${staticPage?' data-static-public-page=""':""}><div class="min-h-screen bg-[#fcfcfb] text-[#202020] ${font}"><a href="#main-content" class="ao-skip-link">Skip to main content</a>${header(lang,path)}<main id="main-content" lang="${lang}" class="mx-auto w-full max-w-4xl px-5 py-8 sm:px-8 sm:py-12">${body}</main>${footer(lang)}</div></div>`);
}
const pageTitle = (title:string,intro:string) => `<div class="mb-8 border-l-4 border-[#94d900] pl-4"><h1 class="text-3xl font-extrabold leading-[1.3] sm:text-5xl">${e(title)}</h1><p class="mt-3 text-lg text-[#52614c] leading-relaxed">${e(intro)}</p></div>`;
export function publicInfoHtml(template:string,page:InformationPage,lang:ArticleLanguage,notices:NoticeItem[]=[]){
 const copy=publicPageCopy[page][lang];
 const records=notices.filter(n=>n&&n.active!==false&&validStoryId(n.id)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 const extra=page==="notices" ? (records.length ? `<ul class="space-y-3">${records.map(n=>`<li><a class="block min-h-11 rounded-xl border border-[#dce7d8] bg-white p-5 hover:border-[#90c54c]" href="${e(noticePath(n.id,lang))}"><time lang="en" class="text-sm text-[#55614e]">${e(String(n.date||""))}</time><h2 class="mt-1 text-xl font-extrabold leading-snug">${e(textFor(n,lang,"title"))}</h2></a></li>`).join("")}</ul>` : `<p class="rounded-lg border border-[#dce7d8] bg-white p-5">${{en:"No active notices.",ml:"നിലവിൽ അറിയിപ്പുകളില്ല.",ta:"தற்போது அறிவிப்புகள் இல்லை."}[lang]}</p>`) : `<div class="space-y-5">${copy.sections.map(([h,t])=>`<section class="rounded-xl border border-[#dce7d8] bg-white p-5 sm:p-7"><h2 class="mb-2 text-xl font-extrabold">${e(h)}</h2><p class="text-lg leading-relaxed">${e(t)}</p></section>`).join("")}</div><div class="mt-6 rounded-xl bg-[#202020] p-5 text-white"><a lang="en" class="text-lg font-bold break-all text-[#b6e64b] underline" href="mailto:${email}">${email}</a></div>`;
 return shell(template,lang,copy.title,copy.intro,infoPath(page,lang),pageTitle(copy.title,copy.intro)+extra,l=>infoPath(page,l));
}
export function noticePageHtml(template:string,notice:NoticeItem|null,lang:ArticleLanguage,id:string){
 const title=notice?textFor(notice,lang,"title"):{en:"Notice unavailable",ml:"അറിയിപ്പ് ലഭ്യമല്ല",ta:"அறிவிப்பு கிடைக்கவில்லை"}[lang];
 const content=notice?textFor(notice,lang,"content"):"";
 return shell(template,lang,title,content||title,noticePath(id,lang),pageTitle(title,"")+ (content?`<p class="whitespace-pre-line break-words text-lg leading-relaxed">${e(content)}</p>`:"")+ `<a class="mt-5 block underline" href="/notices/${lang}">Notices &amp; Alerts</a>`,l=>noticePath(id,l),false,!notice);
}
export function sitemapXml(news:Pick<NewsPost,"id"|"titleMl"|"titleEn"|"titleTa"|"contentMl"|"contentEn"|"contentTa"|"publishedAt"|"modifiedAt">[], notices:NoticeItem[] = []){
 const urls=new Map<string,string>(); urls.set(origin+"/","");
 for(const page of informationPages) for(const lang of languages) urls.set(origin+infoPath(page,lang),"");
 for(const lang of languages) urls.set(origin+newsArchivePath(lang),"");
 for(const item of news) {
  if(!validStoryId(item.id))continue;
  const date=articleLastmod(item);
  for(const lang of languages) if(lang==="ml"?item.titleMl&&item.contentMl:lang==="ta"?item.titleTa&&item.contentTa:item.titleEn&&item.contentEn) urls.set(articleShareUrl(origin,item.id,lang),date);
 }
 for(const item of notices) if(item.active!==false&&validStoryId(item.id)) for(const lang of languages) urls.set(origin+noticePath(item.id,lang),"");
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...urls].map(([loc,lastmod])=>`<url><loc>${e(loc)}</loc>${lastmod?`<lastmod>${e(lastmod)}</lastmod>`:""}</url>`).join("")+'</urlset>';
}
