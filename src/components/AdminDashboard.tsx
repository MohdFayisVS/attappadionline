import { guidePlaces, guideMatch, type ExplorePlace } from "../utils/explorePlaces";
import { busIdentity, busServiceCode, busStatusLabel, isLocalTownTnstc, normalizeTownTnstcClass } from "../utils/busService";
import { planAnaikkattiTownMove } from "../utils/busTownStationMove";
import { columnSection } from "../utils/columnSection";
import type { ColumnSection, BusServiceStatus } from "../types";
import { articleTopic, articleTopics } from "../utils/articleTopics";
import React, { useState, useEffect, useRef } from "react";
import { groupAdminDates } from "../utils/adminDateFolders";
import { 
  Lock, KeyRound, Globe, FileText, PlusCircle, Check, Trash2, Pencil, XCircle,
  Sparkles, Languages, Eye, ArrowLeft, ArrowUpRight, Calendar, Phone, BookOpen, AlertCircle, Info,
  Upload, Bus, MapPin, Compass, UtensilsCrossed, Hotel, Image as ImageIcon, Clock, Activity, ListOrdered,
  Megaphone, Flame, Truck, Menu, Search, LayoutDashboard, ChevronRight, RefreshCw, LogOut, PanelLeftClose, PanelLeftOpen, FolderOpen, ChevronDown, MessageCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  NewsPost, EventItem, DirectoryItem, OpinionItem, EmergencyContact, 
  DestinationItem, CultureItem, StayItem, TravelogueItem, PhotoItem, BusRouteItem, BusStopTransit,
  NoticeItem, LpgDelivery, LostAndFoundItem
} from "../types";
import SocialCardGenerator from "./SocialCardGenerator";
const AdminCardStudio = React.lazy(()=>import("./AdminCardStudio"));
import NewsQuickArtMaker from "./NewsQuickArtMaker";
import AdMaker from "./AdMaker";
import CitizenReportReview from "./CitizenReportReview";
import AdminNewsComments from "./AdminNewsComments";
import ExploreAttappadi, { DEFAULT_MAP_NODES } from "./ExploreAttappadi";
import ShopManager from "./ShopManager";
import { adminFetch, subscribeAdmin, signInAdmin, signOutAdmin } from "../services/adminAuth";

const SuppliedBusTimetables = React.lazy(()=>import("./SuppliedBusTimetables"));

function dateFolders<T>(items: readonly T[], dateOf: (item: T) => unknown, render: (item: T) => React.ReactNode) {
  return groupAdminDates<T>(items, dateOf).map((group, index) => (
    <details key={group.key} open={index === 0} className="group col-span-full rounded-xl border border-slate-200 bg-white overflow-hidden">
      <summary className="flex cursor-pointer list-none select-none items-center gap-3 bg-[#282828] px-3 py-3 text-white focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#ffe500] [&::-webkit-details-marker]:hidden">
        <FolderOpen className="w-5 h-5 shrink-0 text-[#a7cd65]" aria-hidden="true" />
        <span className="font-anek-latin font-bold text-sm flex-1">{group.label}</span>
        <span className="rounded-full bg-white/15 px-2 py-1 text-xs font-bold">{group.items.length} {group.items.length === 1 ? "item" : "items"}</span>
        <ChevronDown className="w-4 h-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="space-y-2 p-2">{group.items.map(render)}</div>
    </details>
  ));
}

const blankExploreMeta = {guideKey:"",category:"",accessStatus:"check",aliases:"",photoCredit:"",photoSource:"",photoLicense:"",guideSource:"",reviewedOn:"",visitHours:"",entryFee:"",visitDuration:"",facilities:"",latitude:"",longitude:"",locationVerified:false};
export default function AdminDashboard({ onBack }: { onBack: () => void }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [activeTab, setActiveTab] = useState<"news" | "comments" | "opinions" | "events" | "explore" | "buses" | "directory" | "emergency" | "notices" | "lpg" | "ads" | "card-generator" | "tickers" | "lostfound" | "shops">("news");
  const [cardSourceId,setCardSourceId]=useState("");
  const [commentsRefresh,setCommentsRefresh]=useState(0);
  const [legacyCardStudio,setLegacyCardStudio]=useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [navSearch, setNavSearch] = useState("");
  const [exploreSubTab, setExploreSubTab] = useState<"destinations" | "cultures" | "stays" | "travelogues" | "photos">("destinations");
  const [lostFoundList, setLostFoundList] = useState<LostAndFoundItem[]>([]);

  // Success message toaster helper
  const [successMessage, setSuccessMessage] = useState("");

  // DB collection states
  const [newsList, setNewsList] = useState<NewsPost[]>([]);
  const [opinionsList, setOpinionsList] = useState<OpinionItem[]>([]);
  const [eventsList, setEventsList] = useState<EventItem[]>([]);
  const [dirList, setDirList] = useState<DirectoryItem[]>([]);
  const [emergencyList, setEmergencyList] = useState<EmergencyContact[]>([]);
  const [destinationsList, setDestinationsList] = useState<DestinationItem[]>([]);
  const [culturesList, setCulturesList] = useState<CultureItem[]>([]);
  const [staysList, setStaysList] = useState<StayItem[]>([]);
  const [traveloguesList, setTraveloguesList] = useState<TravelogueItem[]>([]);
  const [photosList, setPhotosList] = useState<PhotoItem[]>([]);
  const [busRoutesList, setBusRoutesList] = useState<BusRouteItem[]>([]);
  const [busAdminView, setBusAdminView] = useState<"routes" | "timetables" | "map" | "tourism">("timetables");
  const [busTourismDestinationId, setBusTourismDestinationId] = useState("");
  const [busTourismNearestStop, setBusTourismNearestStop] = useState("");
  const [busTourismSaving, setBusTourismSaving] = useState(false);
  useEffect(() => { setBusTourismNearestStop(destinationsList.find(item=>item.id===busTourismDestinationId)?.nearestStop || ""); }, [busTourismDestinationId, destinationsList]);
  const [busAdminSearch, setBusAdminSearch] = useState("");
  const [busMapRevision, setBusMapRevision] = useState(0);
  const [routesList, setRoutesList] = useState<{ id: string; routeEn: string; routeMl: string; routeTa?: string; }[]>([]);
  const [registeredStops, setRegisteredStops] = useState<{ id: string; nameEn: string; nameMl: string; nameTa?: string }[]>([]);
  const [registeredStopsError, setRegisteredStopsError] = useState("");
  useEffect(() => {
    if (!isAuthenticated || activeTab !== "buses") return;
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch("/api/station-chart", {cache:"no-store"});
        if (!response.ok) throw new Error("Station chart unavailable");
        const data = await response.json();
        if (!cancelled) {
          const savedNodes = Array.isArray(data.nodes) ? data.nodes : null;
          const cachedNodes = (() => { try { const nodes = JSON.parse(localStorage.getItem("attappadi_map_nodes2") || "null"); return Array.isArray(nodes) ? nodes : DEFAULT_MAP_NODES; } catch { return DEFAULT_MAP_NODES; } })();
          const nodes = savedNodes || cachedNodes;
          setRegisteredStops(nodes.filter((n: any, index:number, all:any[]) => n && n.id && (n.nameEn || n.nameMl) && all.findIndex(other=>other?.id===n.id)===index));
          setRegisteredStopsError(savedNodes ? "" : "Station chart is not yet saved in the database. Showing chart stations; save the chart to synchronize devices.");
        }
      } catch {
        if (!cancelled) { setRegisteredStops(DEFAULT_MAP_NODES.filter(n => n.id && (n.nameEn || n.nameMl))); setRegisteredStopsError("Station database unavailable. Showing default chart stops only."); }
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [isAuthenticated, activeTab, busAdminView, busMapRevision]);
  const [noticesList, setNoticesList] = useState<NoticeItem[]>([]);
  const [lpgList, setLpgList] = useState<LpgDelivery[]>([]);

  // Database Diagnostic state
  const [dbDiagnostic, setDbDiagnostic] = useState<{
    status: "connected" | "disconnected" | "error" | "loading";
    provider: string;
    platform: string;
    databaseId: string;
    errorMessage: string | null;
    collections: {
      news: { localCount: number; databaseCount: number; status: string; error: string | null };
      events: { localCount: number; databaseCount: number; status: string; error: string | null };
      notices: { localCount: number; databaseCount: number; status: string; error: string | null };
    };
  }>({
    status: "loading",
    provider: "Checking...",
    platform: "Checking...",
    databaseId: "",
    errorMessage: null,
    collections: {
      news: { localCount: 0, databaseCount: 0, status: "idle", error: null },
      events: { localCount: 0, databaseCount: 0, status: "idle", error: null },
      notices: { localCount: 0, databaseCount: 0, status: "idle", error: null }
    }
  });

  // Editing/Form states
  // 1. News Form
  const [newsForm, setNewsForm] = useState({
    topic: "",
    titleEn: "", titleMl: "", titleTa: "", contentEn: "", contentMl: "", contentTa: "",
    category: "latest" as "breaking" | "latest" | "updates", regions: [] as string[],
    image: "", isSlide: false, isCard: true
  });
  const [imgSourceMode, setImgSourceMode] = useState<"upload" | "url" | "design">("upload");
  const [isDragging, setIsDragging] = useState(false);

  // LPG Form State
  const [lpgForm, setLpgForm] = useState({
    agencyNameEn: "",
    agencyNameMl: "", agencyNameTa: "",
    areasEn: "",
    areasMl: "", areasTa: "",
    date: new Date().toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" }),
    statusEn: "Delivering Today",
    statusMl: "ഇന്ന് വിതരണമുണ്ട്", statusTa: "இன்று விநியோகம்",
    contact: "",
    notesEn: "",
    notesMl: ""
  });

  // Explore Attappadi Image States
  const [destImgSourceMode, setDestImgSourceMode] = useState<"upload" | "url">("upload");
  const [destDragging, setDestDragging] = useState(false);

  const [cultureImgSourceMode, setCultureImgSourceMode] = useState<"upload" | "url">("upload");
  const [cultureDragging, setCultureDragging] = useState(false);

  const [stayImgSourceMode, setStayImgSourceMode] = useState<"upload" | "url">("upload");
  const [stayDragging, setStayDragging] = useState(false);

  const [photoImgSourceMode, setPhotoImgSourceMode] = useState<"upload" | "url">("upload");
  const [photoDragging, setPhotoDragging] = useState(false);
  
  const [noticeImgSourceMode, setNoticeImgSourceMode] = useState<"upload" | "url">("upload");
  const [noticeDragging, setNoticeDragging] = useState(false);
  
  // AI Assist News Help States
  const [aiLoading, setAiLoading] = useState(false);
  const [aiIdea, setAiIdea] = useState("");
  const [aiPoints, setAiPoints] = useState("");

  // 2. Opinions Form
  const [opinionForm, setOpinionForm] = useState({
    authorName: "", titleEn: "", titleMl: "", titleTa: "", contentEn: "", contentMl: "", contentTa: "", approved: true, section: "editorial" as ColumnSection
  });

  // 3. Events Form
  const [eventForm, setEventForm] = useState({
    titleEn: "", titleMl: "", titleTa: "", date: "", time: "", locationEn: "", locationMl: "", locationTa: "", descriptionEn: "", descriptionMl: "", descriptionTa: ""
  });

  // 4. Explore sub-forms
  const [destMeta,setDestMeta] = useState(blankExploreMeta);
  const [destForm, setDestForm] = useState({
    nameEn: "", nameMl: "", nameTa: "", bookingUrl: "", contactPhone: "", nearestStop: "", instructionsEn: "", instructionsMl: "", instructionsTa: "", locationEn: "", locationMl: "", locationTa: "", image: "",
    descriptionEn: "", descriptionMl: "", descriptionTa: "", highlightsEn: "", highlightsMl: "", highlightsTa: ""
  });
  const [cultureForm, setCultureForm] = useState({
    type: "culture", titleEn: "", titleMl: "", titleTa: "", subtitleEn: "", subtitleMl: "", subtitleTa: "", image: "",
    descEn: "", descMl: "", descTa: "", elementEn: "", elementMl: ""
  });
  const [stayForm, setStayForm] = useState({
    nameEn: "", nameMl: "", nameTa: "", typeEn: "", typeMl: "", typeTa: "", locationEn: "", locationMl: "", locationTa: "", image: "",
    priceEn: "", priceMl: "", priceTa: "", bookingUrl: "", contactPhone: "", featuresEn: "", featuresMl: "", featuresTa: ""
  });
  const [travelogueForm, setTravelogueForm] = useState({
    titleEn: "", titleMl: "", titleTa: "", authorEn: "", authorMl: "", authorTa: "", date: "", snippetEn: "", snippetMl: "", snippetTa: "",
    readTimeEn: "", readTimeMl: "", readTimeTa: ""
  });
  const [photoForm, setPhotoForm] = useState({
    url: "", titleEn: "", titleMl: "", titleTa: "", descEn: "", descMl: "", descTa: ""
  });

  // Helper to get standard bus types for selected Authority
  const getStandardBusTypes = (authority: string): Array<{value:string; labelEn:string; labelMl:string; labelTa?:string}> => {
    if (authority === "KSRTC") {
      return [
        { value: "Ordinary", labelEn: "Ordinary", labelMl: "ഓർഡിനറി" },
        { value: "Limited Stop", labelEn: "Limited Stop Ordinary", labelMl: "ലിമിറ്റഡ് സ്റ്റോപ്പ് ഓർഡിനറി" },
        { value: "Fast Passenger", labelEn: "Fast Passenger", labelMl: "ഫാസ്റ്റ് പാസഞ്ചർ" },
        { value: "Superfast", labelEn: "Superfast", labelMl: "സൂപ്പർ ഫാസ്റ്റ്" },
        { value: "Special", labelEn: "Special Service", labelMl: "പ്രത്യേക സർവീസ്" },
        { value: "Budget Tourism", labelEn: "Budget Tourism", labelMl: "ബജറ്റ് ടൂറിസം" },
        { value: "Gramavandi", labelEn: "Gramavandi", labelMl: "ഗ്രാമവണ്ടി" },
        { value: "Interstate", labelEn: "Interstate", labelMl: "അന്തർസംസ്ഥാന സർവീസ്" },
        { value: "Others", labelEn: "Others", labelMl: "മറ്റുള്ളവ" }
      ];
    } else if (authority === "PRIVATE") {
      return [
        { value: "Ordinary", labelEn: "Ordinary Private", labelMl: "ഓർഡിനറി പ്രൈവറ്റ്" },
        { value: "Unconfirmed", labelEn: "Service type unconfirmed", labelMl: "ബസ് കാറ്റഗറി സ്ഥിരീകരിക്കണം" },
        { value: "Limited Stop", labelEn: "Limited Stop", labelMl: "ലിമിറ്റഡ് സ്റ്റോപ്പ്" },
        { value: "City Bus", labelEn: "City Bus", labelMl: "സിറ്റി ബസ്" },
        { value: "Interstate", labelEn: "Interstate Private", labelMl: "അന്തർസംസ്ഥാന സർവീസ്" }
      ];
    } else if (authority === "TNSTC" || authority === "TNRTC") {
      return [
        { value: "Interstate", labelEn: "Interstate", labelMl: "അന്തർസംസ്ഥാന സർവീസ്", labelTa:"மாநிலங்களுக்கு இடையேயான சேவை" },
        { value: "Ordinary", labelEn: "Ordinary", labelMl: "ഓർഡിനറി", labelTa:"சாதாரண பேருந்து" },
        { value: "Interstate Express", labelEn: "Interstate Express", labelMl: "അന്തർസംസ്ഥാന എക്സ്പ്രസ്സ്", labelTa:"மாநிலங்களுக்கு இடையேயான விரைவுப் பேருந்து" }
      ];
    }
    return [];
  };

  // 5. Bus Timings Form
  const [busForm, setBusForm] = useState({
    routeEn: "", routeMl: "", routeTa: "", type: "KSRTC", busTypeEn: "", busTypeMl: "", busTypeTa: "",
    runsEn: "Daily Line", runsMl: "എല്ലാ ദിവസവും", runsTa: "தினசரி", frequencyEn: "", frequencyMl: "", frequencyTa: "",
    timingsEn: "", timingsMl: "", timingsTa: "", privateBusName: "", serviceStatus: "active" as BusServiceStatus
  });
  const [busTransitList, setBusTransitList] = useState<BusStopTransit[]>([]);
  const [routeForm, setRouteForm] = useState({ routeEn: "", routeMl: "", routeTa: "" });
  const [transitInput, setTransitInput] = useState({
    time: "", typeEn: "", typeMl: "", typeTa: "", viaCodeEn: "", viaCodeMl: "", viaCodeTa: ""
  });

  // 6. Directory Form
  const [dirForm, setDirForm] = useState({
    nameEn: "", nameMl: "", nameTa: "", category: "hospital" as any, contact: "", locationEn: "Attappadi", locationMl: "അട്ടപ്പാടി", locationTa: "அட்டப்பாடி"
  });

  // 7. Emergency Contact Form
  const [emergForm, setEmergForm] = useState({
    nameEn: "", nameMl: "", nameTa: "", number: "", type: "hospital" as any
  });

  // 8. Notices Form
  const [noticeForm, setNoticeForm] = useState({
    titleEn: "", titleMl: "", titleTa: "", contentEn: "", contentMl: "", contentTa: "",
    type: "notice",
    severity: "medium",
    date: "",
    active: true,
    image: ""
  });

  const [busInfoItems, setBusInfoItems] = useState<any[]>([]);
  const [busInfoEditId, setBusInfoEditId] = useState<string | null>(null);
  const [busInfoBusy, setBusInfoBusy] = useState(false);
  const [busInfoForm, setBusInfoForm] = useState({ contentMl: "", contentEn: "", contentTa: "", active: true });
  const refreshBusInfo = async () => {
    try { const response = await adminFetch("/api/admin/bus-information"); if (response.ok) setBusInfoItems(await response.json()); } catch (error) { console.error(error); }
  };
  const translateBusInfo = async (source: "ml" | "en" | "ta") => {
    const sourceText = busInfoForm["content" + source[0].toUpperCase() + source.slice(1) as "contentMl" | "contentEn" | "contentTa"].trim();
    if (!sourceText) { alert("Enter text in the selected source language first."); return; }
    setBusInfoBusy(true);
    try {
      const updates: Record<string, string> = {};
      for (const target of (["ml", "en", "ta"] as const)) {
        if (target === source) continue;
        const response = await adminFetch("/api/admin/translate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: sourceText, sourceLang: source, targetLang: target }) });
        const data = await response.json();
        if (!response.ok || data.isFallback || !data.translatedText?.trim()) throw new Error(data.error || "Translation unavailable");
        updates["content" + target[0].toUpperCase() + target.slice(1)] = data.translatedText.trim();
      }
      setBusInfoForm(prev => ({ ...prev, ...updates }));
      triggerToast("Translations filled. Review before publishing.");
    } catch (error: any) { alert(error.message || "Translation failed. Enter translations manually."); }
    finally { setBusInfoBusy(false); }
  };
  const saveBusInfo = async () => {
    if (!busInfoForm.contentMl.trim() || !busInfoForm.contentEn.trim() || !busInfoForm.contentTa.trim()) { alert("Complete all three languages before publishing."); return; }
    setBusInfoBusy(true);
    try {
      const response = await adminFetch(busInfoEditId ? "/api/admin/bus-information/" + encodeURIComponent(busInfoEditId) : "/api/admin/bus-information", {
        method: busInfoEditId ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(busInfoForm)
      });
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.error || "Unable to save"); }
      setBusInfoEditId(null); setBusInfoForm({ contentMl: "", contentEn: "", contentTa: "", active: true });
      await refreshBusInfo(); triggerToast("Bus information ticker saved.");
    } catch (error: any) { alert(error.message || "Save failed"); }
    finally { setBusInfoBusy(false); }
  };
  // 8b. Quick Tickers Form
  const [editingQuickBreakingId, setEditingQuickBreakingId] = useState<string | null>(null);
  const [quickBreakingForm, setQuickBreakingForm] = useState({
    titleEn: "",
    titleMl: "",
    titleTa: "", contentMl: "", contentEn: "", contentTa: ""
  });
  const [quickBreakingItems, setQuickBreakingItems] = useState<any[]>([]);
  const fetchQuickBreaking = async () => { try { const response = await adminFetch("/api/quick-breaking"); if (response.ok) setQuickBreakingItems(await response.json()); } catch (error) { console.error(error); } };
  const [quickNoticeForm, setQuickNoticeForm] = useState({
    titleEn: "",
    titleMl: "", titleTa: "",
    contentEn: "",
    contentMl: "",
    contentTa: "",
    type: "notice",
    severity: "medium",
    date: new Date().toISOString().split("T")[0],
    active: true,
    image: ""
  });

  // 9. Side Banner Advertisements Form State
  const [adForm, setAdForm] = useState({
    leftAd: {
      titleEn: "", titleMl: "", titleTa: "",
      subtitleEn: "", subtitleMl: "", subtitleTa: "",
      contact: "", actionType: "share" as "phone" | "website" | "whatsapp" | "share" | "email",
      externalUrl: "", image: ""
    },
    rightAd: {
      titleEn: "", titleMl: "", titleTa: "",
      subtitleEn: "", subtitleMl: "", subtitleTa: "",
      contact: "", actionType: "phone" as "phone" | "website" | "whatsapp" | "share" | "email",
      externalUrl: "", image: ""
    }
  });

  const blankCarouselSlide = () => ({ type: "text", image: "", titleMl: "", titleEn: "", titleTa: "", subtitleMl: "", subtitleEn: "", subtitleTa: "", actionType: "none", contact: "", externalUrl: "" });
  const [adStudioTab, setAdStudioTab] = useState<"manage" | "maker">("manage");
  const [adMakerTarget, setAdMakerTarget] = useState<"leftSlides" | "rightSlides">("leftSlides");
  const [adSlides, setAdSlides] = useState<{leftSlides: any[]; rightSlides: any[]}>({ leftSlides: [], rightSlides: [] });
  const updateCarouselSlide = (side: "leftSlides" | "rightSlides", index: number, field: string, value: string) => setAdSlides(previous => ({...previous, [side]: previous[side].map((slide, i) => i === index ? {...slide, [field]: value} : slide)}));
  const handleCarouselImage = (side: "leftSlides" | "rightSlides", index: number, file: File) => {
    if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) { alert("Select an image under 2 MB."); return; }
    const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === "string") { setAdSlides(previous => ({...previous, [side]: previous[side].map((slide, i) => i === index ? {...slide, image: reader.result, type: "image"} : slide)})); } }; reader.readAsDataURL(file);
  };
  const [leftAdImgSourceMode, setLeftAdImgSourceMode] = useState<"upload" | "url">("url");
  const [leftAdDragging, setLeftAdDragging] = useState(false);
  const [rightAdImgSourceMode, setRightAdImgSourceMode] = useState<"upload" | "url">("url");
  const [rightAdDragging, setRightAdDragging] = useState(false);

  // Editing active state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingType, setEditingType] = useState<string | null>(null);

  // Custom confirmation modal state
  const [deleteConfirm, setDeleteConfirm] = useState<{
    id: string;
    type: string;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingType(null);
    setNewsForm({
      titleEn: "", titleMl: "", titleTa: "", contentEn: "", contentMl: "", contentTa: "",
      category: "latest", topic: "", regions: [], image: "", isSlide: false, isCard: true
    });
    setOpinionForm({
      authorName: "", titleEn: "", titleMl: "", titleTa: "", contentEn: "", contentMl: "", contentTa: "", approved: true, section: "editorial" as ColumnSection
    });
    setEventForm({
      titleEn: "", titleMl: "", titleTa: "", date: "", time: "", locationEn: "", locationMl: "", locationTa: "", descriptionEn: "", descriptionMl: "", descriptionTa: ""
    });
    setDestMeta(blankExploreMeta);
    setDestForm({
      nameEn: "", nameMl: "", nameTa: "", bookingUrl:"", contactPhone:"", nearestStop: "", instructionsEn: "", instructionsMl: "", instructionsTa: "", locationEn: "", locationMl: "", locationTa: "", image: "",
      descriptionEn: "", descriptionMl: "", descriptionTa:"", highlightsEn: "", highlightsMl: "", highlightsTa:""
    });
    setCultureForm({
      type: "culture", titleEn: "", titleMl: "", titleTa: "", subtitleEn: "", subtitleMl: "", subtitleTa: "", image: "",
      descEn: "", descMl: "", descTa: "", elementEn: "", elementMl: ""
    });
    setStayForm({
      nameEn: "", nameMl: "", nameTa: "", typeEn: "", typeMl: "", typeTa: "", locationEn: "", locationMl: "", locationTa: "", image: "",
      priceEn: "", priceMl: "", priceTa: "", featuresEn: "", featuresMl: ""
    });
    setTravelogueForm({
      titleEn: "", titleMl: "", titleTa: "", authorEn: "", authorMl: "", authorTa: "", date: "", snippetEn: "", snippetMl: "", snippetTa: "",
      readTimeEn: "", readTimeMl: "", readTimeTa: ""
    });
    setPhotoForm({
      url: "", titleEn: "", titleMl: "", titleTa: "", descEn: "", descMl: "", descTa: ""
    });
    setBusForm({
      routeEn: "", routeMl: "", routeTa: "", type: "KSRTC", busTypeEn: "", busTypeMl: "", busTypeTa: "",
      runsEn: "Daily Line", runsMl: "എല്ലാ ദിവസവും", runsTa: "தினசரி", frequencyEn: "", frequencyMl: "", frequencyTa: "",
      timingsEn: "", timingsMl: "", timingsTa: "", privateBusName: "", serviceStatus: "active" as BusServiceStatus
    });
    setBusTransitList([]);
    setDirForm({
      nameEn: "", nameMl: "", nameTa: "", category: "hospital", contact: "", locationEn: "Attappadi", locationMl: "അട്ടപ്പാടി"
    });
    setEmergForm({
      nameEn: "", nameMl: "", nameTa: "", number: "", type: "hospital"
    });
    setLpgForm({
      agencyNameEn: "",
      agencyNameMl: "", agencyNameTa: "",
      areasEn: "",
      areasMl: "", areasTa: "",
      date: new Date().toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" }),
      statusEn: "Delivering Today",
      statusMl: "ഇന്ന് വിതരണമുണ്ട്", statusTa: "இன்று விநியோகம்",
      contact: "",
      notesEn: "",
      notesMl: ""
    });
    triggerToast("Edit session discarded.");
  };

  // Global Auto-Translation Toggle
  const [autoTranslateOnSubmit, setAutoTranslateOnSubmit] = useState(true);
  const [isTranslatingForm, setIsTranslatingForm] = useState(false);

  // Universal Live Debounced Auto Translation
  const liveTranslationTimers = useRef<Record<string, NodeJS.Timeout>>({});
  const [activeLiveTranslationsCount, setActiveLiveTranslationsCount] = useState(0);

  // Debounced three-way translation. Never overwrite a populated destination field.
  // Translate each non-empty line separately so free translation providers cannot
  // silently truncate multiline lists or collapse their line breaks.
  const translatePreservingLines = async (text: string, sourceLang: "en" | "ml" | "ta", targetLang: "en" | "ml" | "ta"): Promise<string> => {
    const lines = text.replace(/\r\n?/g, "\n").split("\n");
    const translated = await Promise.all(lines.map(async line => {
      if (!line.trim()) return line;
      const response = await adminFetch("/api/admin/translate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: line.trim(), sourceLang, targetLang })
      });
      if (!response.ok) throw new Error(`Translation failed for ${targetLang} (HTTP ${response.status})`);
      const data = await response.json();
      if (typeof data.translatedText !== "string" || !data.translatedText.trim()) throw new Error("Translation returned an empty line");
      return data.translatedText.trim();
    }));
    return translated.join("\n");
  };

  const autoTranslateField = (
    text: string, sourceFieldPath: string, targetFieldPath: string,
    setFormState: React.Dispatch<React.SetStateAction<any>>,
    targetLang: "en" | "ml" | "ta"
  ) => {
    if (liveTranslationTimers.current[sourceFieldPath]) clearTimeout(liveTranslationTimers.current[sourceFieldPath]);
    if (!autoTranslateOnSubmit || !text.trim()) return;
    const sourceSuffix = sourceFieldPath.match(/(En|Ml|Ta)$/)?.[1];
    const sourceLang = sourceSuffix === "Ml" ? "ml" : sourceSuffix === "Ta" ? "ta" : "en";
    const targetFields = sourceSuffix
      ? (["en", "ml", "ta"] as const).filter(lang => lang !== sourceLang).map(lang => ({
          lang, path: sourceFieldPath.replace(/(En|Ml|Ta)$/, lang === "en" ? "En" : lang === "ml" ? "Ml" : "Ta")
        }))
      : [{ lang: targetLang, path: targetFieldPath }];
    liveTranslationTimers.current[sourceFieldPath] = setTimeout(async () => {
      setActiveLiveTranslationsCount(prev => prev + 1);
      try {
        await Promise.all(targetFields.map(async ({ lang, path }) => {
          const translatedText = await translatePreservingLines(text.trim(), sourceLang, lang);
          setFormState((previous: any) => {
            const sourceParts = sourceFieldPath.split(".");
            const targetParts = path.split(".");
            if (sourceParts.length === 2 && targetParts.length === 2) {
              const [section, sourceKey] = sourceParts;
              const targetKey = targetParts[1];
              if (previous[section]?.[sourceKey] !== text || previous[section]?.[targetKey]?.trim()) return previous;
              return { ...previous, [section]: { ...previous[section], [targetKey]: translatedText } };
            }
            if (previous[sourceFieldPath] !== text || previous[path]?.trim()) return previous;
            return { ...previous, [path]: translatedText };
          });
        }));
      } catch (error) { console.error("Live translation failed:", error); }
      finally { setActiveLiveTranslationsCount(prev => Math.max(0, prev - 1)); }
    }, /[.!?\n]\s*$/.test(text) ? 650 : 1500);
  };

  // Fill missing translations in all three languages; never replace manually entered values.
  const performAutoTranslationForForm = async <T extends Record<string, any>>(
    formState: T,
    setFormState: React.Dispatch<React.SetStateAction<T>>,
    fields: { en: keyof T; ml: keyof T; label?: string }[],
    force = false
  ): Promise<T> => {
    if (!autoTranslateOnSubmit && !force) return formState;
    const updatedForm = { ...formState };
    const groups = new Map<string, Partial<Record<"en" | "ml" | "ta", keyof T>>>();
    const register = (key: keyof T) => {
      const match = String(key).match(/^(.*)(En|Ml|Ta)$/);
      if (!match) return;
      const language = match[2].toLowerCase() as "en" | "ml" | "ta";
      const group = groups.get(match[1]) || {};
      group[language] = key;
      groups.set(match[1], group);
    };
    Object.keys(formState).forEach(key => register(key as keyof T));
    fields.forEach(pair => { register(pair.en); register(pair.ml); });
    const jobs: { source: keyof T; target: keyof T; sourceLang: "en" | "ml" | "ta"; targetLang: "en" | "ml" | "ta" }[] = [];
    for (const group of groups.values()) {
      const sourceLang = (["en", "ml", "ta"] as const).find(lang => group[lang] && String(formState[group[lang]!] || "").trim());
      if (!sourceLang) continue;
      for (const targetLang of ["en", "ml", "ta"] as const) {
        const target = group[targetLang];
        if (target && targetLang !== sourceLang && !String(formState[target] || "").trim()) {
          jobs.push({ source: group[sourceLang]!, target, sourceLang, targetLang });
        }
      }
    }
    if (!jobs.length) return formState;
    setIsTranslatingForm(true);
    try {
      const results = await Promise.all(jobs.map(async job => {
        try {
          const translatedText = await translatePreservingLines(String(formState[job.source]), job.sourceLang, job.targetLang);
          return translatedText.trim() ? { target: job.target, text: translatedText } : null;
        } catch (error) { console.error("Translation failed", job.target, error); return null; }
      }));
      results.forEach(result => {
        if (result && !String(updatedForm[result.target] || "").trim()) updatedForm[result.target] = result.text as any;
      });
      setFormState(previous => {
        const next = { ...previous };
        results.forEach(result => {
          if (result && !String(previous[result.target] || "").trim()) next[result.target] = result.text as any;
        });
        return next;
      });
      if (results.some(Boolean)) triggerToast("English, Malayalam and Tamil translations updated.");
      if (results.some(result => !result)) triggerToast("Some translations failed. Check all language fields before publishing.");
    } finally { setIsTranslatingForm(false); }
    return updatedForm;
  };

  // Firebase maintains session state; authorization is independently enforced by the API.
  useEffect(() => {
    const unsubscribe = subscribeAdmin(async user => {
      if (!user) { setIsAuthenticated(false); return; }
      try {
        const response = await adminFetch("/api/admin/session");
        setIsAuthenticated(response.ok);
        if (response.status === 403) setLoginError("This account is not authorized as an administrator.");
      } catch { setIsAuthenticated(false); }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (isAuthenticated) refreshPanel();
  }, [isAuthenticated, activeTab, exploreSubTab]);

  const refreshPanel = () => {
    switch (activeTab) {
      case "news": fetchNews(); fetchDbDiagnostic(); break;
      case "comments": fetchNews(); setCommentsRefresh(v=>v+1); break;
      case "tickers": fetchNews(); fetchNotices(); fetchQuickBreaking(); break;
      case "opinions": fetchOpinions(); break;
      case "events": fetchEvents(); break;
      case "directory": fetchDirectory(); break;
      case "emergency": fetchEmergency(); break;
      case "explore":
        if (exploreSubTab === "destinations") fetchExploreDestinations();
        if (exploreSubTab === "cultures") fetchExploreCultures();
        if (exploreSubTab === "stays") fetchExploreStays();
        if (exploreSubTab === "travelogues") fetchExploreTravelogues();
        if (exploreSubTab === "photos") fetchExplorePhotos();
        break;
      case "buses": fetchBusRoutes(); fetchRoutes(); refreshBusInfo(); fetchExploreDestinations(); break;
      case "notices": fetchNotices(); break;
      case "lpg": fetchLpg(); break;
      case "lostfound": fetchLostFound(); break;
      case "ads": fetchAdConfig(); break;
      case "card-generator": fetchNews(); fetchNotices(); fetchEvents(); fetchLpg(); fetchOpinions(); fetchExplorePhotos(); fetchBusRoutes(); break;
    }
  };

  const fetchDbDiagnostic = async () => {
    try {
      const res = await adminFetch("/api/admin/db-diagnostic");
      if (res.ok) {
        const data = await res.json();
        setDbDiagnostic({
          status: data.status,
          provider: data.provider || "Unknown",
          platform: data.platform || "Unknown",
          databaseId: data.databaseId,
          collections: data.collections || {
            news: { localCount: 0, databaseCount: 0, status: "idle", error: null },
            events: { localCount: 0, databaseCount: 0, status: "idle", error: null },
            notices: { localCount: 0, databaseCount: 0, status: "idle", error: null }
          },
          errorMessage: data.errorMessage
        });
      } else {
        setDbDiagnostic(prev => ({ ...prev, status: "error", errorMessage: "Failed to load diagnostic status" }));
      }
    } catch (err: any) {
      setDbDiagnostic(prev => ({ ...prev, status: "error", errorMessage: err.message || String(err) }));
    }
  };

  const triggerToast = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(""), 4000);
  };

  // Auth Handlers
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    try {
      await signInAdmin(username.trim(), password);
      // The API independently checks whether this Firebase UID is an administrator.
      const check = await adminFetch("/api/admin/session");
      if (!check.ok) {
        await signOutAdmin();
        setLoginError(check.status === 403 ? "This account is not authorized as an administrator." : "Administrator verification failed.");
        return;
      }
      setPassword("");
      setIsAuthenticated(true);
    } catch {
      setLoginError("Sign-in failed. Verify your administrator email and password.");
    }
  };

  const handleLogout = async () => {
    await signOutAdmin();
    setIsAuthenticated(false);
  };

  // Fetches
  const fetchNews = () => adminFetch("/api/admin/news").then(async r => { if (r.ok) setNewsList(await r.json()); }).catch(console.error);
  const fetchOpinions = () => adminFetch("/api/admin/opinions").then(r => { if (!r.ok) throw new Error("Opinion moderation unavailable"); return r.json(); }).then(setOpinionsList).catch(console.error);
  const fetchEvents = () => adminFetch("/api/events").then(r => r.json()).then(setEventsList).catch(console.error);
  const fetchDirectory = () => adminFetch("/api/directory").then(r => r.json()).then(setDirList).catch(console.error);
  const fetchEmergency = () => adminFetch("/api/emergency").then(r => r.json()).then(setEmergencyList).catch(console.error);
  const fetchExploreDestinations = () => adminFetch("/api/destinations").then(r => r.json()).then(setDestinationsList).catch(console.error);
  const fetchExploreCultures = () => adminFetch("/api/cultures").then(r => r.json()).then(setCulturesList).catch(console.error);
  const fetchExploreStays = () => adminFetch("/api/stays").then(r => r.json()).then(setStaysList).catch(console.error);
  const fetchExploreTravelogues = () => adminFetch("/api/travelogues").then(r => r.json()).then(setTraveloguesList).catch(console.error);
  const fetchExplorePhotos = () => adminFetch("/api/photos").then(r => r.json()).then(setPhotosList).catch(console.error);
  const fetchBusRoutes = () => adminFetch("/api/busroutes").then(r => r.json()).then((routes:BusRouteItem[])=>setBusRoutesList(routes.map(normalizeTownTnstcClass))).catch(console.error);
  const fetchRoutes = () => adminFetch("/api/routes").then(r => r.json()).then(setRoutesList).catch(console.error);
  const fetchNotices = () => adminFetch("/api/notices").then(r => r.json()).then(setNoticesList).catch(console.error);
  const fetchLpg = () => adminFetch("/api/lpg").then(r => r.json()).then(setLpgList).catch(console.error);
  const fetchLostFound = () => adminFetch("/api/lostfound").then(r => r.json()).then(setLostFoundList).catch(console.error);
  const fetchAdConfig = () => {
    adminFetch("/api/adconfig")
      .then(r => r.json())
      .then(data => {
        if (data) {
          setAdSlides({ leftSlides: Array.isArray(data.leftSlides) ? data.leftSlides : [], rightSlides: Array.isArray(data.rightSlides) ? data.rightSlides : [] });
          setAdForm({
            leftAd: {
              titleEn: data.leftAd?.titleEn || "",
              titleMl: data.leftAd?.titleMl || "",
              titleTa: data.leftAd?.titleTa || "",
              subtitleEn: data.leftAd?.subtitleEn || "",
              subtitleMl: data.leftAd?.subtitleMl || "",
              subtitleTa: data.leftAd?.subtitleTa || "",
              contact: data.leftAd?.contact || "",
              actionType: data.leftAd?.actionType || "share",
              externalUrl: data.leftAd?.externalUrl || "",
              image: data.leftAd?.image || ""
            },
            rightAd: {
              titleEn: data.rightAd?.titleEn || "",
              titleMl: data.rightAd?.titleMl || "",
              titleTa: data.rightAd?.titleTa || "",
              subtitleEn: data.rightAd?.subtitleEn || "",
              subtitleMl: data.rightAd?.subtitleMl || "",
              subtitleTa: data.rightAd?.subtitleTa || "",
              contact: data.rightAd?.contact || "",
              actionType: data.rightAd?.actionType || "phone",
              externalUrl: data.rightAd?.externalUrl || "",
              image: data.rightAd?.image || ""
            }
          });
        }
      })
      .catch(console.error);
  };

  const handleSaveAdConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    let finalAdForm = { ...adForm };

    if (autoTranslateOnSubmit) {
      setIsTranslatingForm(true);
      triggerToast("✨ Gemini AI is generating translations for empty ad text labels...");
      try {
        // Translation for left ad
        if (adForm.leftAd.titleEn && !adForm.leftAd.titleMl) {
          const res = await adminFetch("/api/admin/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: adForm.leftAd.titleEn, targetLang: "ml" })
          });
          const d = await res.json();
          if (res.ok && d.translatedText) finalAdForm.leftAd.titleMl = d.translatedText;
        } else if (adForm.leftAd.titleMl && !adForm.leftAd.titleEn) {
          const res = await adminFetch("/api/admin/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: adForm.leftAd.titleMl, targetLang: "en" })
          });
          const d = await res.json();
          if (res.ok && d.translatedText) finalAdForm.leftAd.titleEn = d.translatedText;
        }

        if (adForm.leftAd.subtitleEn && !adForm.leftAd.subtitleMl) {
          const res = await adminFetch("/api/admin/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: adForm.leftAd.subtitleEn, targetLang: "ml" })
          });
          const d = await res.json();
          if (res.ok && d.translatedText) finalAdForm.leftAd.subtitleMl = d.translatedText;
        }

        // Translation for right ad
        if (adForm.rightAd.titleEn && !adForm.rightAd.titleMl) {
          const res = await adminFetch("/api/admin/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: adForm.rightAd.titleEn, targetLang: "ml" })
          });
          const d = await res.json();
          if (res.ok && d.translatedText) finalAdForm.rightAd.titleMl = d.translatedText;
        } else if (adForm.rightAd.titleMl && !adForm.rightAd.titleEn) {
          const res = await adminFetch("/api/admin/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: adForm.rightAd.titleMl, targetLang: "en" })
          });
          const d = await res.json();
          if (res.ok && d.translatedText) finalAdForm.rightAd.titleEn = d.translatedText;
        }

        if (adForm.rightAd.subtitleEn && !adForm.rightAd.subtitleMl) {
          const res = await adminFetch("/api/admin/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: adForm.rightAd.subtitleEn, targetLang: "ml" })
          });
          const d = await res.json();
          if (res.ok && d.translatedText) finalAdForm.rightAd.subtitleMl = d.translatedText;
        }

        setAdForm(finalAdForm);
      } catch (err) {
        console.error("Ad auto translate error", err);
      } finally {
        setIsTranslatingForm(false);
      }
    }

    if (["leftAd", "rightAd"].some(side => !adSlides[side === "leftAd" ? "leftSlides" : "rightSlides"].length && (!finalAdForm[side as "leftAd" | "rightAd"].titleTa?.trim() || !finalAdForm[side as "leftAd" | "rightAd"].subtitleTa?.trim()))) {
      alert("Both advertisements require Tamil titles and subtitles.");
      return;
    }
    try {
      const response = await adminFetch("/api/adconfig", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...finalAdForm, ...adSlides })
      });
      if (response.ok) {
        triggerToast("📢 Side Banner Ads config saved successfully to server!");
      } else {
        alert("Failed to save Ads config");
      }
    } catch (err: any) {
      alert("Error saving Ads config: " + err.message);
    }
  };

  const handleLeftAdFileProcess = (file: File) => {
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      alert("Image exceeds 12MB limit.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result && typeof e.target.result === "string") {
        setAdForm(prev => ({
          ...prev,
          leftAd: { ...prev.leftAd, image: e.target!.result as string }
        }));
        triggerToast("Left promo block image uploaded successfully!");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRightAdFileProcess = (file: File) => {
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      alert("Image exceeds 12MB limit.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result && typeof e.target.result === "string") {
        setAdForm(prev => ({
          ...prev,
          rightAd: { ...prev.rightAd, image: e.target!.result as string }
        }));
        triggerToast("Right promo block image uploaded successfully!");
      }
    };
    reader.readAsDataURL(file);
  };

  // NEWS ACTIONS
  const handleStartEditNews = (item: any) => {
    setNewsForm({
      titleEn: item.titleEn,
      titleMl: item.titleMl,
      titleTa: item.titleTa || "",
      contentEn: item.contentEn || "",
      contentMl: item.contentMl || "",
      contentTa: item.contentTa || "",
      category: item.category,
      topic: articleTopic(item),
      regions: item.regions || [],
      image: item.image || "",
      isSlide: !!item.isSlide,
      isCard: item.isCard !== undefined ? !!item.isCard : true
    });
    setEditingId(item.id);
    setEditingType("news");
    setImgSourceMode("url");
    triggerToast("✏️ Loaded article into form for editing.");
  };

  const handleCreateNews = async (e: React.FormEvent) => {
    e.preventDefault();
    const translatedNews = await performAutoTranslationForForm(newsForm, setNewsForm, [
      { en: "titleEn", ml: "titleMl" },
      { en: "contentEn", ml: "contentMl" }
    ]);
    if (!translatedNews.titleEn || !translatedNews.titleMl || !translatedNews.contentEn || !translatedNews.contentMl) {
      alert("Please fill in headline and content in English or Malayalam!");
      return;
    }

    if (!translatedNews.titleTa?.trim() || !translatedNews.contentTa?.trim()) {
      alert("Tamil headline and article content are required before publishing.");
      return;
    }

    const isEdit = typeof editingId === "string" && editingType === "news";
    const url = isEdit ? `/api/news/${editingId}` : "/api/news";
    const method = isEdit ? "PUT" : "POST";

    const response = await adminFetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(translatedNews)
    });
    if (response.ok) {
      triggerToast(isEdit ? "News article updated successfully!" : "News article published successfully! (വാർത്ത പ്രസിദ്ധീകരിച്ചു)");
      setNewsForm({
        titleEn: "", titleMl: "", titleTa: "", contentEn: "", contentMl: "", contentTa: "",
        category: "latest", topic: "", regions: [], image: "", isSlide: false, isCard: true
      });
      setEditingId(null);
      setEditingType(null);
      fetchNews();
    }
  };

  const handleDeleteNews = async (id: string) => {
    setDeleteConfirm({
      id,
      type: "news",
      title: "Delete News Article",
      message: "Are you sure you want to permanently delete this news article?",
      onConfirm: async () => {
        const response = await adminFetch(`/api/news/${id}`, { method: "DELETE" });
        if (response.ok) {
          triggerToast("News article removed successfully.");
          fetchNews();
        }
        setDeleteConfirm(null);
      }
    });
  };

  const handleDeleteLostFound = async (id: string) => {
    setDeleteConfirm({
      id,
      type: "lostfound",
      title: "Delete Lost & Found Report",
      message: "Are you sure you want to permanently delete this reported item?",
      onConfirm: async () => {
        const response = await adminFetch(`/api/lostfound/${id}`, { method: "DELETE" });
        if (response.ok) {
          triggerToast("Reported item removed successfully.");
          fetchLostFound();
        }
        setDeleteConfirm(null);
      }
    });
  };

  // FILE UPLOAD PROCESSOR
  const handleFileProcess = (file: File) => {
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      alert("Image exceeds 12MB limit. Please upload a smaller image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result && typeof e.target.result === "string") {
        setNewsForm(prev => ({ ...prev, image: e.target!.result as string }));
        triggerToast("Photo chemical processing completed!");
      }
    };
    reader.readAsDataURL(file);
  };

  // EXPLORE IMAGE FILE UPLOAD PROCESSORS
  const handleDestFileProcess = (file: File) => {
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      alert("Image exceeds 12MB limit. Please upload a smaller image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result && typeof e.target.result === "string") {
        setDestForm(prev => ({ ...prev, image: e.target!.result as string }));
        triggerToast("Destination photo loaded!");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCultureFileProcess = (file: File) => {
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      alert("Image exceeds 12MB limit. Please upload a smaller image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result && typeof e.target.result === "string") {
        setCultureForm(prev => ({ ...prev, image: e.target!.result as string }));
        triggerToast("Culture photo loaded!");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleStayFileProcess = (file: File) => {
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      alert("Image exceeds 12MB limit. Please upload a smaller image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result && typeof e.target.result === "string") {
        setStayForm(prev => ({ ...prev, image: e.target!.result as string }));
        triggerToast("Stay option photo loaded!");
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePhotoHubFileProcess = (file: File) => {
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      alert("Image exceeds 12MB limit. Please upload a smaller image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result && typeof e.target.result === "string") {
        setPhotoForm(prev => ({ ...prev, url: e.target!.result as string }));
        triggerToast("Gallery frame photo loaded!");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleNoticeFileProcess = (file: File) => {
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      alert("Image exceeds 12MB limit. Please upload a smaller image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result && typeof e.target.result === "string") {
        setNoticeForm(prev => ({ ...prev, image: e.target!.result as string }));
        triggerToast("Notice board attachment image processed!");
      }
    };
    reader.readAsDataURL(file);
  };

  // AI JOURNALIST reporting generator
  const handleAIGenerateNews = async () => {
    if (!aiIdea) {
      alert("Please enter a concept outline or headline first.");
      return;
    }
    setAiLoading(true);
    try {
      const response = await adminFetch("/api/admin/ai-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titleSuggest: aiIdea, mainPoints: aiPoints })
      });
      const data = await response.json();
      if (response.ok) {
        setNewsForm(prev => ({
          ...prev,
          titleEn: data.titleEn || "",
          titleMl: data.titleMl || "",
          titleTa: data.titleTa || "",
          contentEn: data.contentEn || "",
          contentMl: data.contentMl || "",
          contentTa: data.contentTa || ""
        }));
        triggerToast("AI news draft generated in English, Malayalam and Tamil.");
      } else {
        alert(data.error || "AI Generation error");
      }
    } catch (e: any) {
      alert("Failed to communicate with AI Assistant: " + e.message);
    } finally {
      setAiLoading(false);
    }
  };

  // Explicit translation controls for every news language, including Tamil.
  const handleTranslateBlock = async (
    text: string, target: "ml" | "en" | "ta", field: "title" | "content" = "content"
  ) => {
    if (!text.trim()) { alert("Please enter source text first."); return; }
    setIsTranslatingForm(true);
    try {
      const response = await adminFetch("/api/admin/translate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, targetLang: target })
      });
      const data = await response.json();
      if (!response.ok || !data.translatedText?.trim()) throw new Error(data.error || "Translation service returned no text.");
      const key = (field + target[0].toUpperCase() + target.slice(1)) as keyof typeof newsForm;
      setNewsForm(prev => ({ ...prev, [key]: data.translatedText.trim() }));
      triggerToast("Translation into " + ({ en: "English", ml: "Malayalam", ta: "Tamil" }[target]) + " completed.");
    } catch (error: any) { alert("Translation failed: " + (error.message || "Please retry.")); }
    finally { setIsTranslatingForm(false); }
  };

  // OPINION BOARD ACTIONS
  const handleStartEditOpinion = (item: any) => {
    setOpinionForm({
      authorName: item.authorName,
      titleEn: item.titleEn,
      titleMl: item.titleMl,
      titleTa: item.titleTa || "",
      contentEn: item.contentEn,
      contentMl: item.contentMl || "",
      contentTa: item.contentTa || "",
      approved: item.approved !== undefined ? item.approved : true,
      section: columnSection(item)
    });
    setEditingId(item.id);
    setEditingType("opinions");
    triggerToast("✏️ Loaded opinion for editing.");
  };

  const handleCreateOpinion = async (e: React.FormEvent) => {
    e.preventDefault();
    const translatedOpinion = await performAutoTranslationForForm(opinionForm, setOpinionForm, [
      { en: "titleEn", ml: "titleMl" },
      { en: "contentEn", ml: "contentMl" }
    ]);
    if (!opinionForm.authorName || !translatedOpinion.titleEn || !translatedOpinion.contentEn) {
      alert("Missing required fields for Opinion post.");
      return;
    }

    if (!translatedOpinion.titleTa?.trim() || !translatedOpinion.contentTa?.trim()) {
      alert("Tamil opinion title and content are required.");
      return;
    }

    const isEdit = typeof editingId === "string" && editingType === "opinions";
    const url = isEdit ? `/api/opinions/${editingId}` : "/api/opinions";
    const method = isEdit ? "PUT" : "POST";

    const response = await adminFetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(translatedOpinion)
    });
    if (response.ok) {
      triggerToast(isEdit ? "Opinion column updated successfully." : "Opinion column published successfully.");
      setOpinionForm({ authorName: "", titleEn: "", titleMl: "", titleTa: "", contentEn: "", contentMl: "", contentTa: "", approved: true, section: "editorial" as ColumnSection });
      setEditingId(null);
      setEditingType(null);
      fetchOpinions();
    } else {
      alert("Column could not be saved. Please try again.");
    }
  };

  const handleApproveOpinion = async (id: string) => {
    const response = await adminFetch(`/api/opinions/approve/${id}`, { method: "POST" });
    if (response.ok) {
      triggerToast("Opinion entry approved live!");
      fetchOpinions();
    }
  };

  const handleDeleteOpinion = async (id: string) => {
    setDeleteConfirm({
      id,
      type: "opinions",
      title: "Delete Opinion",
      message: "Are you sure you want to permanently delete this opinion column?",
      onConfirm: async () => {
        const response = await adminFetch(`/api/opinions/delete/${id}`, { method: "POST" });
        if (response.ok) {
          triggerToast("Opinion entry removed.");
          fetchOpinions();
        }
        setDeleteConfirm(null);
      }
    });
  };

  // EVENTS ACTIONS
  const handleStartEditEvent = (item: any) => {
    setEventForm({
      titleEn: item.titleEn,
      titleMl: item.titleMl,
      titleTa: item.titleTa || "",
      date: item.date,
      time: item.time || "",
      locationEn: item.locationEn,
      locationMl: item.locationMl,
      locationTa: item.locationTa || "",
      descriptionEn: item.descriptionEn || "",
      descriptionMl: item.descriptionMl || "",
      descriptionTa: item.descriptionTa || ""
    });
    setEditingId(item.id);
    setEditingType("events");
    triggerToast("✏️ Loaded event details for editing.");
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const translatedEvent = await performAutoTranslationForForm(eventForm, setEventForm, [
      { en: "titleEn", ml: "titleMl" },
      { en: "locationEn", ml: "locationMl" },
      { en: "descriptionEn", ml: "descriptionMl" }
    ]);
    if (!translatedEvent.titleEn || !translatedEvent.titleMl || !translatedEvent.date || !translatedEvent.locationEn) {
      alert("Please provide at least Name, Date and Location!");
      return;
    }

    if (!translatedEvent.titleTa?.trim() || !translatedEvent.locationTa?.trim()) {
      alert("Tamil event name and venue are required.");
      return;
    }

    const isEdit = typeof editingId === "string" && editingType === "events";
    const url = isEdit ? `/api/events/${editingId}` : "/api/events";
    const method = isEdit ? "PUT" : "POST";

    const response = await adminFetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(translatedEvent)
    });
    if (response.ok) {
      triggerToast(isEdit ? "Community event updated successfully." : "Community event scheduled successfully.");
      setEventForm({ titleEn: "", titleMl: "", titleTa: "", date: "", time: "", locationEn: "", locationMl: "", locationTa: "", descriptionEn: "", descriptionMl: "", descriptionTa: "" });
      setEditingId(null);
      setEditingType(null);
      fetchEvents();
    }
  };

  const handleDeleteEvent = async (id: string) => {
    setDeleteConfirm({
      id,
      type: "events",
      title: "Cancel Event",
      message: "Are you sure you want to permanently delete/cancel this community event?",
      onConfirm: async () => {
        const response = await adminFetch(`/api/events/${id}`, { method: "DELETE" });
        if (response.ok) {
          triggerToast("Event removed.");
          fetchEvents();
        }
        setDeleteConfirm(null);
      }
    });
  };

  // EXPLORE DESTINATIONS ACTIONS
  const handleStartEditDestination = (item: any) => {
    const imported = guideMatch(item);
    if(imported && !item.guideKey) item = {...item,...imported,id:item.id,nearestStop:item.nearestStop||imported.nearestStop};
    setDestMeta({guideKey:item.guideKey||"",category:item.category||"",accessStatus:item.accessStatus||"check",aliases:item.aliases||"",photoCredit:item.photoCredit||"",photoSource:item.photoSource||"",photoLicense:item.photoLicense||"",guideSource:item.guideSource||"",reviewedOn:item.reviewedOn||"",visitHours:item.visitHours||"",entryFee:item.entryFee||"",visitDuration:item.visitDuration||"",facilities:item.facilities||"",latitude:String(item.latitude??""),longitude:String(item.longitude??""),locationVerified:item.locationVerified===true});
    setDestForm({
      nameEn: item.nameEn,
      nameMl: item.nameMl,
      nameTa: item.nameTa || "",
      bookingUrl: item.bookingUrl || "",
      contactPhone: item.contactPhone || "",
      nearestStop: item.nearestStop || "",
      instructionsEn: item.instructionsEn || "", instructionsMl: item.instructionsMl || "", instructionsTa: item.instructionsTa || "",
      locationEn: item.locationEn,
      locationMl: item.locationMl,
      locationTa: item.locationTa || "",
      image: item.image || "",
      descriptionEn: item.descriptionEn || "",
      descriptionMl: item.descriptionMl || "",
      descriptionTa: item.descriptionTa || "",
      highlightsTa: Array.isArray(item.highlightsTa) ? item.highlightsTa.join(", ") : (item.highlightsTa || ""),
      highlightsEn: Array.isArray(item.highlightsEn) ? item.highlightsEn.join(", ") : (item.highlightsEn || ""),
      highlightsMl: Array.isArray(item.highlightsMl) ? item.highlightsMl.join(", ") : (item.highlightsMl || "")
    });
    setEditingId(item.id);
    setEditingType("destinations");
    setDestImgSourceMode("url");
    triggerToast("✏️ Loaded destination for editing.");
  };
  const loadGuideDraft=(key:string)=>{const guide=guidePlaces.find(g=>g.guideKey===key);if(!guide)return;const existing=destinationsList.find(d=>guideMatch(d)?.guideKey===key);handleStartEditDestination(existing?{...guide,id:existing.id,nearestStop:existing.nearestStop||guide.nearestStop}:guide);if(!existing){setEditingId(null);setEditingType(null);}triggerToast("Guide loaded. Review facts, access and original photo before saving.");};

  const handleCreateDestination = async (e: React.FormEvent) => {
    e.preventDefault();
    const translatedDestForm = await performAutoTranslationForForm(destForm, setDestForm, [
      { en: "nameEn", ml: "nameMl" },
      { en: "locationEn", ml: "locationMl" },
      { en: "descriptionEn", ml: "descriptionMl" },
      { en: "highlightsEn", ml: "highlightsMl" },
      { en: "instructionsEn", ml: "instructionsMl" }
    ]);

    for (const [label, value] of [["Booking URL", translatedDestForm.bookingUrl], ["Contact number", translatedDestForm.contactPhone]] as const) {
      if (label === "Booking URL" && value?.trim()) {
        try { const url = new URL(value.trim()); if (!["http:", "https:"].includes(url.protocol)) throw new Error("Invalid protocol"); }
        catch { alert("Enter a valid http:// or https:// booking URL."); return; }
      }
      if (label === "Contact number" && value?.trim() && !/^\+?[0-9 ()-]{6,24}$/.test(value.trim())) {
        alert("Enter a valid phone number including country code, for example +919876543210."); return;
      }
    }
    if(destMeta.locationVerified && (!destMeta.latitude.trim()||!destMeta.longitude.trim()||!Number.isFinite(Number(destMeta.latitude))||!Number.isFinite(Number(destMeta.longitude))||Math.abs(Number(destMeta.latitude))>90||Math.abs(Number(destMeta.longitude))>180||!destMeta.guideSource.trim())){alert("A verified public access pin needs valid coordinates and a source.");return;}
    const highlightsEnArr = translatedDestForm.highlightsEn.split(",").map(x => x.trim()).filter(Boolean);
    const highlightsMlArr = translatedDestForm.highlightsMl.split(",").map(x => x.trim()).filter(Boolean);
    const highlightsTaArr = translatedDestForm.highlightsTa.split(",").map(x => x.trim()).filter(Boolean);
    
    if (!translatedDestForm.nameTa?.trim() || !translatedDestForm.locationTa?.trim() || !translatedDestForm.descriptionTa?.trim()) {
      alert("Tamil destination name, location and description are required.");
      return;
    }
    const isEdit = typeof editingId === "string" && editingType === "destinations";
    const url = isEdit ? `/api/destinations/${editingId}` : "/api/destinations";
    const method = isEdit ? "PUT" : "POST";

    const response = await adminFetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...translatedDestForm,
        ...destMeta,
        highlightsEn: highlightsEnArr,
        highlightsMl: highlightsMlArr,
        highlightsTa: highlightsTaArr
      })
    });
    if (response.ok) {
      triggerToast(isEdit ? "Tourist destination updated!" : "New Tourist destination added!");
      setDestMeta(blankExploreMeta);
      setDestForm({ nameEn: "", nameMl: "", nameTa: "", bookingUrl:"", contactPhone:"", nearestStop: "", instructionsEn: "", instructionsMl: "", instructionsTa: "", locationEn: "", locationMl: "", locationTa: "", image: "", descriptionEn: "", descriptionMl: "", descriptionTa: "", highlightsEn: "", highlightsMl: "", highlightsTa: "" });
      setEditingId(null);
      setEditingType(null);
      fetchExploreDestinations();
    }
  };

  const handleDeleteDestination = async (id: string) => {
    setDeleteConfirm({
      id,
      type: "destinations",
      title: "Delete Destination",
      message: "Are you sure you want to permanently delete this destination listing?",
      onConfirm: async () => {
        const response = await adminFetch(`/api/destinations/${id}`, { method: "DELETE" });
        if (response.ok) {
          triggerToast("Destination removed from Explore list.");
          fetchExploreDestinations();
        }
        setDeleteConfirm(null);
      }
    });
  };

  // EXPLORE CULTURE ACTIONS
  const handleStartEditCulture = (item: any) => {
    setCultureForm({
      type: item.type || "culture",
      titleEn: item.titleEn,
      titleMl: item.titleMl,
      titleTa: item.titleTa || "",
      subtitleEn: item.subtitleEn || "",
      subtitleMl: item.subtitleMl || "",
      subtitleTa: item.subtitleTa || "",
      image: item.image || "",
      descEn: item.descEn || "",
      descMl: item.descMl || "",
      descTa: item.descTa || "",
      elementEn: item.elementEn || "",
      elementMl: item.elementMl || ""
    });
    setEditingId(item.id);
    setEditingType("cultures");
    setCultureImgSourceMode("url");
    triggerToast("✏️ Loaded culture item for editing.");
  };

  const handleCreateCulture = async (e: React.FormEvent) => {
    e.preventDefault();
    const translatedCulture = await performAutoTranslationForForm(cultureForm, setCultureForm, [
      { en: "titleEn", ml: "titleMl" },
      { en: "subtitleEn", ml: "subtitleMl" },
      { en: "descEn", ml: "descMl" },
      { en: "elementEn", ml: "elementMl" }
    ]);

    if (!translatedCulture.titleTa?.trim() || !translatedCulture.descTa?.trim()) {
      alert("Tamil culture title and description are required.");
      return;
    }
    const isEdit = typeof editingId === "string" && editingType === "cultures";
    const url = isEdit ? `/api/cultures/${editingId}` : "/api/cultures";
    const method = isEdit ? "PUT" : "POST";

    const response = await adminFetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(translatedCulture)
    });
    if (response.ok) {
      triggerToast(isEdit ? "Culture item updated!" : "Culture item added!");
      setCultureForm({ type: "culture", titleEn: "", titleMl: "", titleTa: "", subtitleEn: "", subtitleMl: "", subtitleTa: "", image: "", descEn: "", descMl: "", descTa: "", elementEn: "", elementMl: "" });
      setEditingId(null);
      setEditingType(null);
      fetchExploreCultures();
    }
  };

  const handleDeleteCulture = async (id: string) => {
    setDeleteConfirm({
      id,
      type: "cultures",
      title: "Delete Culture Item",
      message: "Are you sure you want to permanently delete this heritage/culture card?",
      onConfirm: async () => {
        const response = await adminFetch(`/api/cultures/${id}`, { method: "DELETE" });
        if (response.ok) {
          triggerToast("Culture removed.");
          fetchExploreCultures();
        }
        setDeleteConfirm(null);
      }
    });
  };

  // EXPLORE STAYS ACTIONS
  const handleStartEditStay = (item: any) => {
    setStayForm({
      nameEn: item.nameEn,
      nameMl: item.nameMl,
      nameTa: item.nameTa || "",
      typeEn: item.typeEn || "",
      typeMl: item.typeMl || "",
      typeTa: item.typeTa || "",
      locationEn: item.locationEn,
      locationMl: item.locationMl,
      locationTa: item.locationTa || "",
      image: item.image || "",
      bookingUrl: item.bookingUrl || "",
      contactPhone: item.contactPhone || "",
      priceEn: item.priceEn || "",
      priceMl: item.priceMl || "",
      priceTa: item.priceTa || "",
      featuresEn: Array.isArray(item.featuresEn) ? item.featuresEn.join(", ") : (item.featuresEn || ""),
      featuresMl: Array.isArray(item.featuresMl) ? item.featuresMl.join(", ") : (item.featuresMl || ""),
      featuresTa: Array.isArray(item.featuresTa) ? item.featuresTa.join(", ") : (item.featuresTa || "")
    });
    setEditingId(item.id);
    setEditingType("stays");
    setStayImgSourceMode("url");
    triggerToast("✏️ Loaded stay lodging listing for editing.");
  };

  const handleCreateStay = async (e: React.FormEvent) => {
    e.preventDefault();
    const translatedStay = await performAutoTranslationForForm(stayForm, setStayForm, [
      { en: "nameEn", ml: "nameMl" },
      { en: "typeEn", ml: "typeMl" },
      { en: "locationEn", ml: "locationMl" },
      { en: "priceEn", ml: "priceMl" },
      { en: "featuresEn", ml: "featuresMl" }
    ]);
    if (translatedStay.bookingUrl?.trim()) {
      try { const url = new URL(translatedStay.bookingUrl.trim()); if (!["https:", "http:"].includes(url.protocol)) throw new Error("Invalid protocol"); }
      catch { alert("Enter a valid http:// or https:// booking URL, or leave the field empty."); return; }
    }
    if (translatedStay.contactPhone?.trim() && !/^\+?[0-9 ()-]{6,24}$/.test(translatedStay.contactPhone.trim())) {
      alert("Enter a valid contact number including country code, for example +919876543210."); return;
    }
    const featsEn = translatedStay.featuresEn.split(",").map(x => x.trim()).filter(Boolean);
    const featsMl = translatedStay.featuresMl.split(",").map(x => x.trim()).filter(Boolean);
    const featsTa = translatedStay.featuresTa.split(",").map(x => x.trim()).filter(Boolean);

    if (!translatedStay.nameTa?.trim() || !translatedStay.locationTa?.trim()) {
      alert("Tamil accommodation name and location are required.");
      return;
    }
    const isEdit = typeof editingId === "string" && editingType === "stays";
    const url = isEdit ? `/api/stays/${editingId}` : "/api/stays";
    const method = isEdit ? "PUT" : "POST";

    const response = await adminFetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...translatedStay,
        featuresEn: featsEn,
        featuresMl: featsMl,
        featuresTa: featsTa
      })
    });
    if (response.ok) {
      triggerToast(isEdit ? "Lodging option updated!" : "Nature lodging option saved!");
      setStayForm({ nameEn: "", nameMl: "", nameTa: "", typeEn: "", typeMl: "", typeTa: "", locationEn: "", locationMl: "", locationTa: "", image: "", priceEn: "", priceMl: "", priceTa: "", bookingUrl: "", contactPhone: "", featuresEn: "", featuresMl: "", featuresTa: "" });
      setEditingId(null);
      setEditingType(null);
      fetchExploreStays();
    }
  };

  const handleDeleteStay = async (id: string) => {
    setDeleteConfirm({
      id,
      type: "stays",
      title: "Delete Lodging Option",
      message: "Are you sure you want to permanently delete this lodging/stay listing?",
      onConfirm: async () => {
        const response = await adminFetch(`/api/stays/${id}`, { method: "DELETE" });
        if (response.ok) {
          triggerToast("Stay option deleted.");
          fetchExploreStays();
        }
        setDeleteConfirm(null);
      }
    });
  };

  // EXPLORE TRAVELOGUES ACTIONS
  const handleStartEditTravelogue = (item: any) => {
    setTravelogueForm({
      titleEn: item.titleEn,
      titleMl: item.titleMl,
      titleTa: item.titleTa || "",
      authorEn: item.authorEn || "",
      authorMl: item.authorMl || "",
      authorTa: item.authorTa || "",
      date: item.date || "June 2026",
      snippetEn: item.snippetEn || "",
      snippetMl: item.snippetMl || "",
      snippetTa: item.snippetTa || "",
      readTimeEn: item.readTimeEn || "5 min read",
      readTimeMl: item.readTimeMl || "5 മിനുട്ട് വായന",
      readTimeTa: item.readTimeTa || ""
    });
    setEditingId(item.id);
    setEditingType("travelogues");
    triggerToast("✏️ Loaded travelogue details for editing.");
  };

  const handleCreateTravelogue = async (e: React.FormEvent) => {
    e.preventDefault();
    const translatedTravelogue = await performAutoTranslationForForm(travelogueForm, setTravelogueForm, [
      { en: "titleEn", ml: "titleMl" },
      { en: "authorEn", ml: "authorMl" },
      { en: "snippetEn", ml: "snippetMl" },
      { en: "readTimeEn", ml: "readTimeMl" }
    ]);

    if (!translatedTravelogue.titleTa?.trim() || !translatedTravelogue.snippetTa?.trim()) {
      alert("Tamil translation is required before publishing.");
      return;
    }
    const isEdit = typeof editingId === "string" && editingType === "travelogues";
    const url = isEdit ? `/api/travelogues/${editingId}` : "/api/travelogues";
    const method = isEdit ? "PUT" : "POST";

    const response = await adminFetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(translatedTravelogue)
    });
    if (response.ok) {
      triggerToast(isEdit ? "Travelogue narrative updated!" : "Travelogue narrative shared!");
      setTravelogueForm({ titleEn: "", titleMl: "", titleTa: "", authorEn: "", authorMl: "", date: "June 2026", snippetEn: "", snippetMl: "", readTimeEn: "5 min read", readTimeMl: "5 മിനുട്ട് വായന" });
      setEditingId(null);
      setEditingType(null);
      fetchExploreTravelogues();
    }
  };

  const handleDeleteTravelogue = async (id: string) => {
    setDeleteConfirm({
      id,
      type: "travelogues",
      title: "Remove Travelogue",
      message: "Are you sure you want to permanently delete this travelogue narrations snippet?",
      onConfirm: async () => {
        const response = await adminFetch(`/api/travelogues/${id}`, { method: "DELETE" });
        if (response.ok) {
          triggerToast("Travelogue deleted.");
          fetchExploreTravelogues();
        }
        setDeleteConfirm(null);
      }
    });
  };

  // EXPLORE PHOTOS ACTIONS
  const handleStartEditPhoto = (item: any) => {
    setPhotoForm({
      url: item.url,
      titleEn: item.titleEn,
      titleMl: item.titleMl,
      titleTa: item.titleTa || "",
      descEn: item.descEn || "",
      descMl: item.descMl || "",
      descTa: item.descTa || ""
    });
    setEditingId(item.id);
    setEditingType("photos");
    triggerToast("✏️ Loaded photo details for editing.");
  };

  const handleCreatePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    const translatedPhoto = await performAutoTranslationForForm(photoForm, setPhotoForm, [
      { en: "titleEn", ml: "titleMl" },
      { en: "descEn", ml: "descMl" }
    ]);

    if (!translatedPhoto.titleTa?.trim() || !translatedPhoto.descTa?.trim()) {
      alert("Tamil translation is required before publishing.");
      return;
    }
    const isEdit = typeof editingId === "string" && editingType === "photos";
    const url = isEdit ? `/api/photos/${editingId}` : "/api/photos";
    const method = isEdit ? "PUT" : "POST";

    const response = await adminFetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(translatedPhoto)
    });
    if (response.ok) {
      triggerToast(isEdit ? "Gallery frame updated!" : "Gallery frame registered!");
      setPhotoForm({ url: "", titleEn: "", titleMl: "", titleTa: "", descEn: "", descMl: "", descTa: "" });
      setEditingId(null);
      setEditingType(null);
      fetchExplorePhotos();
    }
  };

  const handleDeletePhoto = async (id: string) => {
    setDeleteConfirm({
      id,
      type: "photos",
      title: "Delete Gallery Photo",
      message: "Are you sure you want to permanently delete this gallery photo frame?",
      onConfirm: async () => {
        const response = await adminFetch(`/api/photos/${id}`, { method: "DELETE" });
        if (response.ok) {
          triggerToast("Frame deleted.");
          fetchExplorePhotos();
        }
        setDeleteConfirm(null);
      }
    });
  };

  // BUS ROUTE TIMINGS ACTIONS
  const handleStartEditBusRoute = (item: any) => {
    setBusForm({
      routeEn: item.routeEn,
      routeMl: item.routeMl,
      routeTa: item.routeTa || "",
      type: item.type || "KSRTC",
      busTypeEn: item.busTypeEn || "",
      busTypeMl: item.busTypeMl || "",
      busTypeTa: item.busTypeTa || "",
      runsEn: item.runsEn || "Daily Line",
      runsMl: item.runsMl || "എല്ലാ ദിവസവും",
      runsTa: item.runsTa || "",
      frequencyEn: item.frequencyEn || "",
      frequencyMl: item.frequencyMl || "",
      frequencyTa: item.frequencyTa || "",
      timingsEn: item.timingsEn || "",
      timingsMl: item.timingsMl || "",
      timingsTa: item.timingsTa || "",
      privateBusName: item.privateBusName || "", serviceStatus: item.serviceStatus || "active"
    });
    setBusTransitList(item.list || []);
    setEditingTransitStopIndex(null);
    setBusEditorNotice(`Editing ${item.routeEn || "bus timetable"}. Update its stops below, then save changes.`);
    setBusAdminView("timetables");
    setEditingId(item.id);
    setEditingType("busroutes");
    triggerToast("✏️ Loaded bus route scheduling into designer board.");
  };

  const [editingTransitStopIndex, setEditingTransitStopIndex] = useState<number | null>(null);
  const [busEditorNotice, setBusEditorNotice] = useState("");

  const handleAddTransitStop = () => {
    if (!transitInput.time || !transitInput.typeEn || !transitInput.typeMl || !transitInput.typeTa) {
      alert("Transit stop requires Time, Service type, and Via stops info.");
      return;
    }
    setBusTransitList(prev => editingTransitStopIndex === null ? [...prev, { ...transitInput }] : prev.map((stop, index) => index === editingTransitStopIndex ? { ...transitInput } : stop));
    setEditingTransitStopIndex(null);
    setTransitInput({ time: "", typeEn: "", typeMl: "", typeTa: "", viaCodeEn: "", viaCodeMl: "", viaCodeTa: "" });
  };

  const handleCreateBusRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busTransitList.length === 0) {
      alert("Please add at least one schedule transit stop timing on the route list.");
      return;
    }
    if (busTransitList.some(stop => !stop.typeTa?.trim())) {
      alert("Every scheduled bus stop needs a Tamil name.");
      return;
    }
    const translatedBus = await performAutoTranslationForForm(busForm, setBusForm, [
      { en: "routeEn", ml: "routeMl" },
      { en: "busTypeEn", ml: "busTypeMl" },
      { en: "runsEn", ml: "runsMl" },
      { en: "frequencyEn", ml: "frequencyMl" },
      { en: "timingsEn", ml: "timingsMl" }
    ]);

    if (!translatedBus.routeTa?.trim() || !translatedBus.busTypeTa?.trim() || !translatedBus.runsTa?.trim()) {
      alert("Tamil route, bus type and operating days are required.");
      return;
    }
    const isEdit = typeof editingId === "string" && editingType === "busroutes";
    const url = isEdit ? `/api/busroutes/${editingId}` : "/api/busroutes";
    const method = isEdit ? "PUT" : "POST";

    const response = await adminFetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...translatedBus,
        list: busTransitList
      })
    });
    if (response.ok) {
      triggerToast(isEdit ? "Trans-valley bus timetable updated!" : "Trans-valley bus timetable registered!");
      setBusForm({ routeEn: "", routeMl: "", routeTa: "", type: "KSRTC", busTypeEn: "", busTypeMl: "", busTypeTa: "", runsEn: "Daily Line", runsMl: "എല്ലാ ദിവസവും", runsTa: "தினசரி", frequencyEn: "", frequencyMl: "", frequencyTa: "", timingsEn: "", timingsMl: "", timingsTa: "", privateBusName: "", serviceStatus: "active" as BusServiceStatus });
      setBusTransitList([]);
      setEditingTransitStopIndex(null);
      setBusEditorNotice("");
      setEditingId(null);
      setEditingType(null);
      fetchBusRoutes();
    }
  };

  const [townMoveBusy,setTownMoveBusy]=useState(false);
  const [townMoveStatus,setTownMoveStatus]=useState("");
  const moveAnaikkattiTownServices=async()=>{
    setTownMoveBusy(true);
    try {
      const [stationResponse,routeResponse,scheduleResponse]=await Promise.all([
        fetch("/api/station-chart",{cache:"no-store"}),adminFetch("/api/routes",{cache:"no-store"}),adminFetch("/api/busroutes",{cache:"no-store"})
      ]);
      if(!stationResponse.ok||!routeResponse.ok||!scheduleResponse.ok)throw new Error("Could not refresh station, route and schedule data. No changes made.");
      const [chart,registry,schedules]=await Promise.all([stationResponse.json(),routeResponse.json(),scheduleResponse.json()]);
      if(!Array.isArray(chart.nodes)||!Array.isArray(registry)||!Array.isArray(schedules))throw new Error("Missing station, route or schedule data. No changes made.");
      const plan=planAnaikkattiTownMove(schedules,registry,chart.nodes);
      const outbound=plan.updates.filter(item=>item.direction==="outbound").length;
      const inbound=plan.updates.length-outbound;
      const summary=`${outbound} departures from Anaikkatti and ${inbound} arrivals at Anaikkatti; ${plan.blocked.length} blocked records.`;
      setTownMoveStatus(summary+(plan.blocked.length?" "+plan.blocked.slice(0,5).join("; "):""));
      if(!plan.updates.length)return;
      if(!window.confirm("Move "+summary+" Only direct TNSTC/private services will change. Times, service types, IDs and intermediate stops stay unchanged. Continue?"))return;
      let done=0;const failures:string[]=[];
      for(const item of plan.updates) {
        try {
          const response=await adminFetch("/api/busroutes/"+encodeURIComponent(item.id),{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(item.patch)});
          if(!response.ok)throw new Error("HTTP "+response.status);
          done++;
        } catch(error:any) { failures.push(item.id+": "+(error.message||"failed")); }
        setTownMoveStatus(`Updated ${done}/${plan.updates.length}; ${failures.length} failed; ${plan.blocked.length} skipped.`);
      }
      setTownMoveStatus(`Updated ${done}/${plan.updates.length}; ${failures.length} failed; ${plan.blocked.length} skipped.`+[...failures,...plan.blocked].slice(0,5).map(message=>" "+message).join(";"));
      await fetchBusRoutes();setBusMapRevision(prev=>prev+1);
    } catch(error:any) {setTownMoveStatus(error.message||"Unable to move services.");}
    finally {setTownMoveBusy(false);}
  };

  const handleDeleteBusRoute = async (id: string) => {
    setDeleteConfirm({
      id,
      type: "busroutes",
      title: "Remove Bus Timetable",
      message: "Are you sure you want to suspend this route transit schedule from public timetables?",
      onConfirm: async () => {
        const response = await adminFetch(`/api/busroutes/${id}`, { method: "DELETE" });
        if (response.ok) {
          triggerToast("Bus timetable deleted. Public station departures will update.");
          await fetchBusRoutes();
          setBusMapRevision(prev => prev + 1);
        } else {
          const result = await response.json().catch(() => ({}));
          triggerToast(result.error || "Delete failed. The timetable has not been removed.");
        }
        setDeleteConfirm(null);
      }
    });
  };

  const handleCreateRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!routeForm.routeEn && !routeForm.routeMl && !routeForm.routeTa) {
      alert("Please provide at least one route description.");
      return;
    }
    const translated = await performAutoTranslationForForm(routeForm, setRouteForm, [
      { en: "routeEn", ml: "routeMl" }
    ]);

    try {
      const response = await adminFetch("/api/routes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(translated)
      });
      if (response.ok) {
        triggerToast("🗺️ Route added to independent registry!");
        setRouteForm({ routeEn: "", routeMl: "", routeTa: "" });
        fetchRoutes();
      }
    } catch (err) {
      console.error(err);
      triggerToast("Error saving route to registry.");
    }
  };

  const handleDeleteRoute = async (id: string) => {
    setDeleteConfirm({
      id,
      type: "routes",
      title: "Remove Registered Route",
      message: "Are you sure you want to delete this route? Disconnecting it will not affect already registered schedules, but future entries won't find it.",
      onConfirm: async () => {
        const response = await adminFetch(`/api/routes/${id}`, { method: "DELETE" });
        if (response.ok) {
          triggerToast("Route deleted from registry.");
          fetchRoutes();
        }
        setDeleteConfirm(null);
      }
    });
  };

  // DIRECTORY ACTIONS
  const handleStartEditDirectory = (item: any) => {
    setDirForm({
      nameEn: item.nameEn,
      nameMl: item.nameMl,
      nameTa: item.nameTa || "",
      category: item.category || "hospital",
      contact: item.contact || "",
      locationEn: item.locationEn || "Attappadi",
      locationMl: item.locationMl || "അട്ടപ്പാടി",
      locationTa: item.locationTa || ""
    });
    setEditingId(item.id);
    setEditingType("directory");
    triggerToast("✏️ Loaded directory details for editing.");
  };

  const handleCreateDirectory = async (e: React.FormEvent) => {
    e.preventDefault();
    const translatedDir = await performAutoTranslationForForm(dirForm, setDirForm, [
      { en: "nameEn", ml: "nameMl" },
      { en: "locationEn", ml: "locationMl" }
    ]);

    if (!translatedDir.nameTa?.trim() || !translatedDir.locationTa?.trim()) {
      alert("Tamil translation fields are required before publishing.");
      return;
    }
    const isEdit = typeof editingId === "string" && editingType === "directory";
    const url = isEdit ? `/api/directory/${editingId}` : "/api/directory";
    const method = isEdit ? "PUT" : "POST";

    const response = await adminFetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(translatedDir)
    });
    if (response.ok) {
      triggerToast(isEdit ? "Local business phone listing updated!" : "Local business phone listing saved!");
      setDirForm({ nameEn: "", nameMl: "", nameTa: "", category: "hospital", contact: "", locationEn: "Attappadi", locationMl: "അട്ടപ്പാടി" });
      setEditingId(null);
      setEditingType(null);
      fetchDirectory();
    }
  };

  const handleDeleteDirectory = async (id: string) => {
    setDeleteConfirm({
      id,
      type: "directory",
      title: "Remove Listing",
      message: "Are you sure you want to permanently delete this local directory element?",
      onConfirm: async () => {
        const response = await adminFetch(`/api/directory/${id}`, { method: "DELETE" });
        if (response.ok) {
          triggerToast("Directory entry removed.");
          fetchDirectory();
        }
        setDeleteConfirm(null);
      }
    });
  };

  // EMERGENCY ACTIONS
  const handleStartEditEmergency = (item: any) => {
    setEmergForm({
      nameEn: item.nameEn,
      nameMl: item.nameMl,
      nameTa: item.nameTa || "",
      number: item.number || "",
      type: item.type || "hospital"
    });
    setEditingId(item.id);
    setEditingType("emergency");
    triggerToast("✏️ Loaded hotline details for editing.");
  };

  const handleCreateEmergency = async (e: React.FormEvent) => {
    e.preventDefault();
    const translatedEmerg = await performAutoTranslationForForm(emergForm, setEmergForm, [
      { en: "nameEn", ml: "nameMl" }
    ]);

    if (!translatedEmerg.nameTa?.trim()) {
      alert("Tamil translation fields are required before publishing.");
      return;
    }
    const isEdit = typeof editingId === "string" && editingType === "emergency";
    const url = isEdit ? `/api/emergency/${editingId}` : "/api/emergency";
    const method = isEdit ? "PUT" : "POST";

    const response = await adminFetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(translatedEmerg)
    });
    if (response.ok) {
      triggerToast(isEdit ? "Critical hazard contact updated." : "Critical hazard contact saved.");
      setEmergForm({ nameEn: "", nameMl: "", nameTa: "", number: "", type: "hospital" });
      setEditingId(null);
      setEditingType(null);
      fetchEmergency();
    }
  };

  const handleDeleteEmergency = async (id: string) => {
    setDeleteConfirm({
      id,
      type: "emergency",
      title: "Remove Emergency Line",
      message: "Are you sure you want to permanently delete this critical safety/rescue hotline?",
      onConfirm: async () => {
        const response = await adminFetch(`/api/emergency/${id}`, { method: "DELETE" });
        if (response.ok) {
          triggerToast("Critical line removed.");
          fetchEmergency();
        }
        setDeleteConfirm(null);
      }
    });
  };

  // NOTICES ACTIONS
  const handleStartEditNotice = (item: any) => {
    setNoticeForm({
      titleEn: item.titleEn,
      titleMl: item.titleMl,
      titleTa: item.titleTa || "",
      contentEn: item.contentEn || "",
      contentMl: item.contentMl || "",
      contentTa: item.contentTa || "",
      type: item.type || "notice",
      severity: item.severity || "medium",
      date: item.date || new Date().toISOString().split("T")[0],
      active: item.active !== false,
      image: item.image || ""
    });
    setEditingId(item.id);
    setEditingType("notice");
    triggerToast("✏️ Loaded notice details for editing.");
  };

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    const translatedNotice = await performAutoTranslationForForm(noticeForm, setNoticeForm, [
      { en: "titleEn", ml: "titleMl" },
      { en: "contentEn", ml: "contentMl" }
    ]);

    if (["titleMl", "titleEn", "titleTa", "contentMl", "contentEn", "contentTa"].some(key => !String((translatedNotice as any)[key] || "").trim())) {
      alert("Complete all three languages, or enable automatic translation.");
      return;
    }
    const isEdit = typeof editingId === "string" && editingType === "notice";
    const url = isEdit ? `/api/notices/${editingId}` : "/api/notices";
    const method = isEdit ? "PUT" : "POST";

    const response = await adminFetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(translatedNotice)
    });
    if (response.ok) {
      triggerToast(isEdit ? "Notice details updated successfully." : "New announcement notice published.");
      setNoticeForm({ titleEn: "", titleMl: "", titleTa: "", contentEn: "", contentMl: "", contentTa: "", type: "notice", severity: "medium", date: "", active: true, image: "" });
      setEditingId(null);
      setEditingType(null);
      fetchNotices();
    }
  };

  const handleDeleteNotice = async (id: string) => {
    setDeleteConfirm({
      id,
      type: "notice",
      title: "Delete Notice Announcement",
      message: "Are you sure you want to permanently delete this notice? This action is irreversible.",
      onConfirm: async () => {
        const response = await adminFetch(`/api/notices/${id}`, { method: "DELETE" });
        if (response.ok) {
          triggerToast("Notice announcement deleted.");
          fetchNotices();
        }
        setDeleteConfirm(null);
      }
    });
  };

  // ==================== CUSTOM TICKER CONTROL HANDLERS ====================
  const handleQuickCreateBreaking = async (e: React.FormEvent) => {
    e.preventDefault();
    const translated = await performAutoTranslationForForm(quickBreakingForm, setQuickBreakingForm, [
      { en: "titleEn", ml: "titleMl" }, { en: "contentEn", ml: "contentMl" }
    ]);
    if (["titleEn","titleMl","titleTa","contentEn","contentMl","contentTa"].some(key => !String((translated as any)[key] || "").trim())) {
      alert("Complete all three languages, or enable automatic translation."); return;
    }
    if (["contentEn","contentMl","contentTa"].some(key => String((translated as any)[key]).replace(/\r/g,"").split("\n").length > 4)) {
      alert("Ticker content is limited to four lines per language."); return;
    }
    const response = await adminFetch(editingQuickBreakingId ? "/api/quick-breaking/" + encodeURIComponent(editingQuickBreakingId) : "/api/quick-breaking", { method: editingQuickBreakingId ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(translated) });
    if (!response.ok) { const error = await response.json().catch(() => ({})); alert(error.error || "Ticker publishing failed"); return; }
    triggerToast(editingQuickBreakingId ? "Running ticker alert updated." : "Ticker-only breaking alert published; no news article created.");
    setEditingQuickBreakingId(null);
    setQuickBreakingForm({ titleMl:"", titleEn:"", titleTa:"", contentMl:"", contentEn:"", contentTa:"" });
    fetchQuickBreaking();
  };
  const handleRemoveQuickBreaking = async (id: string) => {
    if (!window.confirm("Remove this ticker-only alert?")) return;
    const response = await adminFetch("/api/quick-breaking/" + encodeURIComponent(id), { method: "DELETE" });
    if (response.ok) { triggerToast("Ticker alert removed."); fetchQuickBreaking(); }
  };

  const handleToggleNewsBreaking = async (item: NewsPost, makeBreaking: boolean) => {
    const payload = {
      titleEn: item.titleEn,
      titleMl: item.titleMl,
      titleTa: item.titleTa || "",
      contentEn: item.contentEn || "",
      contentMl: item.contentMl || "",
      contentTa: item.contentTa || "",
      category: makeBreaking ? "breaking" : "latest",
      regions: item.regions || [],
      image: item.image || "",
      isSlide: !!item.isSlide,
      isCard: item.isCard !== undefined ? !!item.isCard : true
    };

    const res = await adminFetch(`/api/news/${item.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      triggerToast(makeBreaking ? "⚡ Item is now scrolling on Breaking Ticker" : "🛑 Item removed from Breaking Ticker");
      fetchNews();
    }
  };

  const handleQuickCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickNoticeForm.titleEn && !quickNoticeForm.titleMl) {
      triggerToast("⚠️ Please provide at least one title field.");
      return;
    }

    const translatedForm = await performAutoTranslationForForm(quickNoticeForm, setQuickNoticeForm, [
      { en: "titleEn", ml: "titleMl" },
      { en: "contentEn", ml: "contentMl" }
    ]);
    if (!translatedForm.titleMl?.trim() || !translatedForm.titleEn?.trim() || !translatedForm.titleTa?.trim()) {
      triggerToast("Complete all three notice titles or enable Auto Translate.");
      return;
    }
    if ((translatedForm.contentMl?.trim() || translatedForm.contentEn?.trim() || translatedForm.contentTa?.trim()) &&
      (!translatedForm.contentMl?.trim() || !translatedForm.contentEn?.trim() || !translatedForm.contentTa?.trim())) {
      triggerToast("Complete all three notice details or enable Auto Translate.");
      return;
    }
    const res = await adminFetch("/api/notices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...translatedForm,
        titleEn: translatedForm.titleEn || "Notice Alert",
        titleMl: translatedForm.titleMl || "അറിയിപ്പ്",
        contentEn: translatedForm.contentEn || "Official Notice Details",
        contentMl: translatedForm.contentMl || "ഔദ്യോഗിക അറിയിപ്പ് വിവരങ്ങൾ"
      })
    });

    if (res.ok) {
      triggerToast("📢 New Notice ticker announcement published live!");
      setQuickNoticeForm({
        titleEn: "",
        titleMl: "", titleTa: "",
        contentEn: "",
        contentMl: "", contentTa: "",
        type: "notice",
        severity: "medium",
        date: new Date().toISOString().split("T")[0],
        active: true,
        image: ""
      });
      fetchNotices();
    }
  };

  const handleToggleNoticeActiveState = async (item: NoticeItem, activeState: boolean) => {
    const payload = {
      titleEn: item.titleEn,
      titleMl: item.titleMl,
      titleTa: item.titleTa || "",
      contentEn: item.contentEn || "",
      contentMl: item.contentMl || "",
      contentTa: item.contentTa || "",
      type: item.type || "notice",
      severity: item.severity || "medium",
      date: item.date || "",
      active: activeState,
      image: item.image || ""
    };

    const res = await adminFetch(`/api/notices/${item.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      triggerToast(activeState ? "📢 Notice is now active on Announcements Ticker" : "🛑 Notice is now hidden/inactive");
      fetchNotices();
    }
  };

  // LPG ACTIONS
  const handleStartEditLpg = (item: any) => {
    setLpgForm({
      agencyNameEn: item.agencyNameEn,
      agencyNameMl: item.agencyNameMl,
      agencyNameTa: item.agencyNameTa || "",
      areasEn: item.areasEn || "",
      areasMl: item.areasMl || "",
      areasTa: item.areasTa || "",
      date: item.date || "",
      statusEn: item.statusEn || "Delivering Today",
      statusMl: item.statusMl || "ഇന്ന് വിതരണമുണ്ട്",
      contact: item.contact || "",
      notesEn: item.notesEn || "",
      notesMl: item.notesMl || "", notesTa: item.notesTa || ""
    });
    setEditingId(item.id);
    setEditingType("lpg");
    triggerToast("✏️ Loaded LPG schedule details for editing.");
  };

  const handleCreateLpg = async (e: React.FormEvent) => {
    e.preventDefault();
    const translatedLpg = await performAutoTranslationForForm(lpgForm, setLpgForm, [
      { en: "agencyNameEn", ml: "agencyNameMl" },
      { en: "areasEn", ml: "areasMl" },
      { en: "notesEn", ml: "notesMl" }
    ]);

    if (!translatedLpg.agencyNameTa?.trim() || !translatedLpg.areasTa?.trim() || !translatedLpg.statusTa?.trim()) {
      alert("Tamil LPG agency, area and delivery status are required.");
      return;
    }
    const isEdit = typeof editingId === "string" && editingType === "lpg";
    const url = isEdit ? `/api/lpg/${editingId}` : "/api/lpg";
    const method = isEdit ? "PUT" : "POST";

    const response = await adminFetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(translatedLpg)
    });
    if (response.ok) {
      triggerToast(isEdit ? "LPG schedule updated successfully." : "New LPG delivery schedule added.");
      setLpgForm({
        agencyNameEn: "",
        agencyNameMl: "", agencyNameTa: "",
        areasEn: "",
        areasMl: "", areasTa: "",
        date: new Date().toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" }),
        statusEn: "Delivering Today",
        statusMl: "ഇന്ന് വിതരണമുണ്ട്", statusTa: "இன்று விநியோகம்",
        contact: "",
        notesEn: "",
        notesMl: ""
      });
      setEditingId(null);
      setEditingType(null);
      fetchLpg();
    } else {
      const error = await response.json().catch(() => null);
      alert(error?.error || "Could not save the LPG schedule.");
    }
  };

  const handleDeleteLpg = async (id: string) => {
    setDeleteConfirm({
      id,
      type: "lpg",
      title: "Delete LPG Delivery Schedule",
      message: "Are you sure you want to permanently delete this LPG routing schedule? This action is irreversible.",
      onConfirm: async () => {
        const response = await adminFetch(`/api/lpg/${id}`, { method: "DELETE" });
        if (response.ok) {
          triggerToast("LPG schedule deleted successfully.");
          fetchLpg();
        }
        setDeleteConfirm(null);
      }
    });
  };

  // LOGIN SCREEN
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#202020] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden font-anek-english">
        <div className="sm:mx-auto sm:w-full sm:max-w-md space-y-4">
          <div className="flex justify-center">
            <span className="p-3 bg-[#ffe500] rounded-full text-slate-950 shadow-lg">
              <Lock className="w-8 h-8" />
            </span>
          </div>
          <h2 className="text-center font-anek-english text-3xl font-extrabold text-white tracking-tight">
            Attappadi Online Command Desk
          </h2>
          <p className="text-center text-xs text-slate-400">
            Secure Administrator verification portal.
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-9 px-6 shadow-2xl rounded-2xl sm:px-10 border border-white/30">
            <form className="space-y-6" onSubmit={handleLogin}>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Administrator Email
                </label>
                <div className="mt-1 relative rounded-md shadow-xs">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <KeyRound className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="email"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="block w-full pl-10 text-sm py-3 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl focus:ring-2 focus:ring-amber-400 focus:border-amber-400 focus:outline-none"
                    placeholder="admin@example.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Command Password
                </label>
                <div className="mt-1 relative rounded-md shadow-xs">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-10 text-sm py-3 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl focus:ring-2 focus:ring-amber-400 focus:border-amber-400 focus:outline-none"
                    placeholder="••••••••••••"
                  />
                </div>
              </div>

              {loginError && (
                <div className="rounded-md bg-red-900/30 p-3 border border-red-500/20 text-xs text-red-300">
                  {loginError}
                </div>
              )}

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={onBack}
                  className="text-xs text-[#3a3a3a] hover:underline font-bold"
                >
                  ← Leave Command
                </button>
              </div>

              <div>
                <button
                  type="submit"
                  className="w-full py-3.5 px-4 bg-[#ffe500] hover:bg-[#ffd500] text-slate-950 font-bold rounded-xl text-sm transition duration-200 shadow-sm hover:shadow-md"
                >
                  Verify Administrator Credential
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // MAIN AUTHENTICATED PANEL
  const standardTypes = getStandardBusTypes(busForm.type);
  const matchedOption = standardTypes.find(opt => 
    opt.labelEn.toLowerCase() === busForm.busTypeEn.toLowerCase() || 
    opt.value.toLowerCase() === busForm.busTypeEn.toLowerCase()
  );

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row relative">
      
      {/* Toast Success Alert */}
      <AnimatePresence>
        {successMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            role="status" aria-live="polite" className="fixed top-5 left-1/2 -translate-x-1/2 z-[999] max-w-[calc(100vw-2rem)] bg-[#202020] text-emerald-300 border border-emerald-500/40 px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 text-sm font-semibold"
          >
            <Check className="w-5 h-5 text-emerald-400" />
            <span>{successMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile navigation scrim */}
      {sidebarOpen && <button aria-label="Close navigation" className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden" onClick={() => setSidebarOpen(false)} />}
      {/* Command center navigation: retains every existing module */}
      <aside className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#202020] text-white shadow-2xl transition-all duration-300 lg:sticky lg:top-0 lg:h-screen ${sidebarCollapsed ? "lg:w-[76px]" : "lg:w-[280px]"} w-[280px] ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-5">
          <div className={`min-w-0 ${sidebarCollapsed ? "lg:hidden" : ""}`}>
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#ffe500]">ATTAPPADI ONLINE</span>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight font-anek-english">Admin Studio</h1>
            <p className="mt-1 text-xs text-slate-400">Content management workspace</p>
          </div>
          <button type="button" className="hidden lg:flex rounded-lg p-2 text-slate-300 hover:bg-white/10" aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setSidebarCollapsed(v => !v)}>{sidebarCollapsed ? <PanelLeftOpen size={19}/> : <PanelLeftClose size={19}/>}</button>
          <button type="button" className="lg:hidden rounded-lg p-2 hover:bg-white/10" aria-label="Close menu" onClick={() => setSidebarOpen(false)}><XCircle size={20}/></button>
        </div>
        <div className={`px-4 pt-5 ${sidebarCollapsed ? "lg:hidden" : ""}`}>
          <label className="relative block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16}/>
            <input value={navSearch} onChange={e => setNavSearch(e.target.value)} placeholder="Find a module..." aria-label="Search admin modules" className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-slate-400 outline-none focus:border-[#ffe500]"/>
          </label>
        </div>
        <nav aria-label="Admin modules" className="mt-4 flex-1 space-y-5 overflow-y-auto px-3 pb-5">
          {[
            { group: "Publishing", items: [{id:"news",label:"Newsroom",icon:FileText},{id:"comments",label:"Reader Comments",icon:MessageCircle},{id:"tickers",label:"Breaking & Live Tickers",icon:Activity},{id:"opinions",label:"Opinions & Columns",icon:BookOpen},{id:"notices",label:"Notices & Alerts",icon:Megaphone},{id:"events",label:"Events Calendar",icon:Calendar}] },
            { group: "Community", items: [{id:"explore",label:"Explore Attappadi",icon:Compass},{id:"buses",label:"Bus Timetable",icon:Bus},{id:"directory",label:"Phone Directory",icon:Phone},{id:"emergency",label:"Emergency Numbers",icon:AlertCircle},{id:"lpg",label:"LPG Delivery",icon:Truck},{id:"lostfound",label:"Lost & Found",icon:Search},{id:"shops",label:"Local Shopping",icon:UtensilsCrossed}] },
            { group: "Creative & Revenue", items: [{id:"ads",label:"Advertising",icon:Megaphone},{id:"card-generator",label:"Card Studio",icon:ImageIcon}] }
          ].map(section => {
            const items = section.items.filter(item => (item.label + " " + item.id).toLowerCase().includes(navSearch.toLowerCase()));
            if (!items.length) return null;
            return <div key={section.group}>
              <p className={`mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 ${sidebarCollapsed ? "lg:hidden" : ""}`}>{section.group}</p>
              <div className="space-y-1">{items.map(item => {const Icon = item.icon; return <button type="button" key={item.id} title={item.label} onClick={() => {setActiveTab(item.id as typeof activeTab);if(item.id==="card-generator"){setCardSourceId("");setLegacyCardStudio(false);}setSidebarOpen(false);}} aria-current={activeTab === item.id ? "page" : undefined} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffe500] ${activeTab === item.id ? "bg-[#ffe500] text-[#202020] shadow-md" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}><Icon className="h-[18px] w-[18px] shrink-0"/><span className={`flex-1 ${sidebarCollapsed ? "lg:hidden" : ""}`}>{item.label}</span>{activeTab === item.id && <ChevronRight className={`h-4 w-4 ${sidebarCollapsed ? "lg:hidden" : ""}`}/>}</button>})}</div>
            </div>;
          })}
        </nav>
        <div className="border-t border-white/10 p-3 space-y-1">
          <button onClick={onBack} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 hover:bg-white/10"><ArrowLeft size={17}/><span className={sidebarCollapsed ? "lg:hidden" : ""}>View website</span></button>
          <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-rose-300 hover:bg-rose-500/10"><LogOut size={17}/><span className={sidebarCollapsed ? "lg:hidden" : ""}>Sign out securely</span></button>
        </div>
      </aside>

      {/* Workspace: all existing module forms and operations remain unchanged */}
      <main className="min-w-0 flex-1 overflow-y-auto bg-[#f5f7fb] px-4 py-5 sm:px-7 lg:h-screen lg:px-10 lg:py-8">
        <header className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <button type="button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation" className="rounded-xl border border-slate-200 p-2.5 text-slate-700 lg:hidden"><Menu size={21}/></button>
              <div><p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-[#3a3a3a]">Admin Studio / Workspace</p><h2 className="text-2xl font-extrabold tracking-tight text-[#202020] sm:text-3xl font-anek-english">{({news:"Newsroom",comments:"Reader Comments",tickers:"Breaking & Live Tickers",opinions:"Opinions & Columns",events:"Events Calendar",explore:"Explore Attappadi",buses:"Bus Timetable",directory:"Phone Directory",emergency:"Emergency Numbers",notices:"Notices & Alerts",lpg:"LPG Delivery",lostfound:"Lost & Found",shops:"Local Shopping",ads:"Advertising", "card-generator":"Card Studio"} as Record<typeof activeTab,string>)[activeTab]}</h2><p className="mt-2 text-sm text-slate-500">Manage and publish content to Attappadi Online.</p></div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={refreshPanel} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"><RefreshCw size={15}/> Refresh data</button>
              <button type="button" onClick={onBack} className="inline-flex items-center gap-2 rounded-xl bg-[#202020] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#3a3a3a]"><Globe size={15}/> View site <ArrowUpRight size={14}/></button>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4 text-xs">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 font-bold text-emerald-700"><Check size={13}/> Authenticated session</span>
            <span className="text-slate-500">Automatic translation (EN / ML / TA)</span>
            <button type="button" role="switch" aria-checked={autoTranslateOnSubmit} onClick={() => setAutoTranslateOnSubmit(v => !v)} className={`rounded-full px-3 py-1.5 font-bold ${autoTranslateOnSubmit ? "bg-[#ffe500] text-[#202020]" : "bg-slate-200 text-slate-600"}`}>{autoTranslateOnSubmit ? "Enabled" : "Disabled"}</button>
            {activeLiveTranslationsCount > 0 && <span className="font-bold text-blue-700">Translating {activeLiveTranslationsCount} item(s)…</span>}
          </div>
        </header>

        {/* TAB CONTENTS */}
        {activeTab === "comments" && <AdminNewsComments newsList={newsList} refreshKey={commentsRefresh} />}
        
        {/* ==================== 1a. UNIFIED TICKERS CONTROL DESK ==================== */}
        {activeTab === "tickers" && (
          <div className="space-y-6 animate-fade-in text-xs">
            <div className="border-b pb-4 bg-white p-5 rounded-xl shadow-xs border">
              <div>
                <span className="text-[10px] bg-red-650 text-white font-extrabold px-2.5 py-0.5 rounded uppercase tracking-wider">
                  Real-time Display Center
                </span>
                <h2 className="font-serif font-extrabold text-[#202020] text-xl mt-1">
                  Scrolling Ticker Control Desk (സ്ക്രോളിങ് ടിക്കറുകൾ)
                </h2>
                <p className="text-[11.5px] text-slate-500 mt-1">
                  Manage the contents displaying on the two persistent scrolling banner strips at the very top of the homepage.
                </p>
              </div>

              {/* Status Visual Reference Cards */}
              <div className="grid grid-cols-1 md:grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <div className="p-3 bg-[#c70000] text-white rounded-lg flex items-center justify-between shadow-2xs">
                  <div>
                    <h4 className="font-bold text-xs flex items-center gap-1">🔴 BREAKING NOW Ticker</h4>
                    <p className="text-[10px] text-red-100 mt-0.5">Displays urgent local alerts from the "Breaking News" post category.</p>
                  </div>
                  <span className="bg-white text-red-700 px-2 py-0.5 text-[9px] font-black rounded uppercase animate-ping">
                    Live
                  </span>
                </div>

                <div className="p-3 bg-[#f0fdf4] text-[#047857] border border-[#d1fae5] rounded-lg flex items-center justify-between shadow-2xs">
                  <div>
                    <h4 className="font-bold text-xs text-[#047857] flex items-center gap-1">📢 ANNOUNCEMENTS Ticker</h4>
                    <p className="text-[10px] text-emerald-800 dark:text-emerald-300 mt-0.5">Displays official notice alerts, administrative warnings, and bulletins.</p>
                  </div>
                  <span className="bg-emerald-600 text-white px-2 py-0.5 text-[9px] font-black rounded uppercase">
                    Active
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* ==================== PANEL A: BREAKING NEWS TICKER ==================== */}
              <div className="space-y-6">
                
                {/* A1. Quick Add Breaking Item */}
                <div className="bg-white p-5 rounded-xl border shadow-xs space-y-4">
                  <h3 className="font-serif font-bold text-red-700 text-sm border-b pb-2 flex items-center gap-2">
                    <span className="bg-red-100 text-red-700 px-1.5 py-0.5 rounded text-[10px]">🔴</span>
                    Quick Add Breaking Ticker Item
                  </h3>
                  
                  <form onSubmit={handleQuickCreateBreaking} className="space-y-4">
                    <p className="text-xs text-slate-600">{editingQuickBreakingId ? "Editing existing ticker alert. Changes will update the running item without creating a duplicate." : "Ticker-only alert: one headline slide followed by up to two content slides. No news article is created."}</p>
                    <div className="grid grid-cols-1 gap-3"><div className="min-w-0 space-y-2 rounded-lg border border-slate-200 p-3 bg-white">
  <label className="block text-sm font-bold text-slate-700" htmlFor="quick-breaking-title-ml">Headline (Malayalam)</label>
  <input id="quick-breaking-title-ml" lang="ml" value={quickBreakingForm.titleMl}
    onChange={e => { const value=e.target.value; setQuickBreakingForm(prev=>({...prev,titleMl:value})); autoTranslateField(value,"titleMl","titleMl",setQuickBreakingForm,"ml"); }}
    className="w-full min-w-0 rounded border border-slate-300 p-2 text-sm font-anek-malayalam" />
  <label className="block text-sm font-bold text-slate-700" htmlFor="quick-breaking-content-ml">Ticker Content (Malayalam) · max 4 lines</label>
  <textarea id="quick-breaking-content-ml" lang="ml" rows={4} value={quickBreakingForm.contentMl}
    onChange={e => { const value=e.target.value; setQuickBreakingForm(prev=>({...prev,contentMl:value})); autoTranslateField(value,"contentMl","contentMl",setQuickBreakingForm,"ml"); }}
    className="w-full min-w-0 rounded border border-slate-300 p-2 text-sm font-anek-malayalam" />
</div>
<div className="min-w-0 space-y-2 rounded-lg border border-slate-200 p-3 bg-white">
  <label className="block text-sm font-bold text-slate-700" htmlFor="quick-breaking-title-en">Headline (English)</label>
  <input id="quick-breaking-title-en" lang="en" value={quickBreakingForm.titleEn}
    onChange={e => { const value=e.target.value; setQuickBreakingForm(prev=>({...prev,titleEn:value})); autoTranslateField(value,"titleEn","titleEn",setQuickBreakingForm,"en"); }}
    className="w-full min-w-0 rounded border border-slate-300 p-2 text-sm font-anek-english" />
  <label className="block text-sm font-bold text-slate-700" htmlFor="quick-breaking-content-en">Ticker Content (English) · max 4 lines</label>
  <textarea id="quick-breaking-content-en" lang="en" rows={4} value={quickBreakingForm.contentEn}
    onChange={e => { const value=e.target.value; setQuickBreakingForm(prev=>({...prev,contentEn:value})); autoTranslateField(value,"contentEn","contentEn",setQuickBreakingForm,"en"); }}
    className="w-full min-w-0 rounded border border-slate-300 p-2 text-sm font-anek-english" />
</div>
<div className="min-w-0 space-y-2 rounded-lg border border-slate-200 p-3 bg-white">
  <label className="block text-sm font-bold text-slate-700" htmlFor="quick-breaking-title-ta">Headline (Tamil)</label>
  <input id="quick-breaking-title-ta" lang="ta" value={quickBreakingForm.titleTa}
    onChange={e => { const value=e.target.value; setQuickBreakingForm(prev=>({...prev,titleTa:value})); autoTranslateField(value,"titleTa","titleTa",setQuickBreakingForm,"ta"); }}
    className="w-full min-w-0 rounded border border-slate-300 p-2 text-sm font-anek-tamil" />
  <label className="block text-sm font-bold text-slate-700" htmlFor="quick-breaking-content-ta">Ticker Content (Tamil) · max 4 lines</label>
  <textarea id="quick-breaking-content-ta" lang="ta" rows={4} value={quickBreakingForm.contentTa}
    onChange={e => { const value=e.target.value; setQuickBreakingForm(prev=>({...prev,contentTa:value})); autoTranslateField(value,"contentTa","contentTa",setQuickBreakingForm,"ta"); }}
    className="w-full min-w-0 rounded border border-slate-300 p-2 text-sm font-anek-tamil" />
</div></div>
                    <div className="flex flex-wrap gap-2"><button type="submit" disabled={isTranslatingForm} className="flex-1 rounded-lg bg-red-700 px-4 py-3 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-50">{editingQuickBreakingId ? "Save Ticker Changes" : "Publish Ticker-Only Breaking Alert"}</button>{editingQuickBreakingId && <button type="button" onClick={() => {setEditingQuickBreakingId(null);setQuickBreakingForm({titleMl:"",titleEn:"",titleTa:"",contentMl:"",contentEn:"",contentTa:""});}} className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-bold">Cancel Edit</button>}</div>
                  </form>
                </div>

                {/* A2. Currently Scrolling Breaking Posts */}
                <div className="bg-white p-5 rounded-xl border shadow-xs space-y-3">
                  <h3 className="font-serif font-bold text-slate-800 text-sm border-b pb-2 flex items-center gap-1.5">
                    <span>🎬</span> Running Ticker Items ({newsList.filter(n => n.category === "breaking").length})
                  </h3>

                  <div className="space-y-2">
                    <p className="text-xs font-bold text-red-700">Ticker-only alerts ({quickBreakingItems.length})</p>
                    {dateFolders<any>(quickBreakingItems, record => record.publishedAt || record.createdAt, item => (
                      <div key={item.id} className="flex items-center justify-between gap-3 rounded border border-red-100 bg-red-50 p-2">
                        <div className="min-w-0"><p className="truncate font-semibold">{item.titleMl || item.titleEn}</p><p className="truncate text-xs text-slate-500">{item.contentMl || item.contentEn}</p></div>
                        <div className="flex shrink-0 gap-2"><button type="button" onClick={() => {setEditingQuickBreakingId(item.id);setQuickBreakingForm({titleMl:item.titleMl || "",titleEn:item.titleEn || "",titleTa:item.titleTa || "",contentMl:item.contentMl || "",contentEn:item.contentEn || "",contentTa:item.contentTa || ""});document.getElementById("quick-breaking-title-ml")?.scrollIntoView({behavior:"smooth",block:"center"});}} className="rounded border border-blue-300 bg-white px-3 py-2 text-xs font-bold text-blue-800">Edit</button><button type="button" onClick={() => handleRemoveQuickBreaking(item.id)} className="rounded border border-red-300 px-3 py-2 text-xs font-semibold text-red-700">Remove</button></div>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {newsList.filter(n => n.category === "breaking").length === 0 ? (
                      <p className="text-slate-400 italic text-center py-4">No news articles with the "breaking" badge are currently scrolling.</p>
                    ) : (
                      newsList.filter(n => n.category === "breaking").map((item) => (
                        <div key={item.id} className="p-3 border-l-4 border-red-500 bg-slate-50 rounded-r-lg flex items-center justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-slate-800 truncate">{item.titleEn}</h4>
                            <p className="font-anek-malayalam text-gray-500 font-bold truncate mt-0.5">{item.titleMl}</p>
                            <span className="text-[9px] text-slate-400 block mt-1">{new Date(item.publishedAt).toLocaleDateString()}</span>
                          </div>
                          <button
                            onClick={() => handleToggleNewsBreaking(item, false)}
                            className="px-2 py-1 bg-white border border-red-200 text-red-650 hover:bg-red-50 rounded font-bold text-[10px] shrink-0 cursor-pointer transition shadow-2xs"
                          >
                            🛑 Stop Ticker
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* A3. Quick Upgrade standard post */}
                <div className="bg-white p-5 rounded-xl border shadow-xs space-y-3">
                  <h3 className="font-serif font-bold text-slate-700 text-sm border-b pb-2">
                    ⚡ Fast Upgrade Standard News Post to Ticker
                  </h3>
                  <p className="text-[10px] text-slate-450">Select a recently published standard news article to push onto the live top breaking banner instantly.</p>
                  
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {newsList.filter(n => n.category !== "breaking").slice(0, 7).map((item) => (
                      <div key={item.id} className="p-2.5 border rounded bg-slate-50/65 flex items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h4 className="font-bold text-slate-750 truncate">{item.titleEn}</h4>
                          <span className="text-[9px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-1.5 rounded uppercase mt-1 inline-block">{item.category}</span>
                        </div>
                        <button
                          onClick={() => handleToggleNewsBreaking(item, true)}
                          className="px-2.5 py-1 bg-white border text-emerald-700 hover:bg-emerald-50 rounded font-black text-[10px] shrink-0 cursor-pointer transition shadow-3xs"
                        >
                          ⚡ Add to Ticker
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* ==================== PANEL B: ANNOUNCEMENTS TICKER ==================== */}
              <div className="space-y-6">
                
                {/* B1. Quick Add Notice / Warning Item */}
                <div className="bg-white p-5 rounded-xl border shadow-xs space-y-4">
                  <h3 className="font-anek-latin font-extrabold text-emerald-800 text-lg border-b pb-3 flex items-center gap-2">
                    <span className="bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded text-[10px]">📢</span>
                    Quick Add Official Notice Announcement
                  </h3>

                  <form onSubmit={handleQuickCreateNotice} className="space-y-4">
                    

<div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold text-emerald-900">Malayalam → English → Tamil · Anek fonts</p>
                        <button type="button" role="switch" aria-checked={autoTranslateOnSubmit} onClick={() => setAutoTranslateOnSubmit(v => !v)} className={`rounded-lg px-3 py-1.5 text-xs font-extrabold ${autoTranslateOnSubmit ? "bg-emerald-700 text-white" : "bg-slate-200 text-slate-700"}`}>Auto Translate: {autoTranslateOnSubmit ? "ON" : "OFF"}</button>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">Write in any language. Missing translations are generated when you publish; manually entered text is preserved.</p>
                    </div>
                    {([{heading:"Notice headline",prefix:"title",multiline:false},{heading:"Announcement details",prefix:"content",multiline:true}] as const).map(group => (
                      <section key={group.prefix} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <h4 className="text-sm font-extrabold text-[#242424]">{group.heading}</h4>
                        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                          {([{suffix:"Ml",lang:"ml",label:"Malayalam",font:"font-anek-malayalam"},{suffix:"En",lang:"en",label:"English",font:"font-anek-latin"},{suffix:"Ta",lang:"ta",label:"Tamil",font:"font-anek-tamil"}] as const).map(item => {
                            const key = `${group.prefix}${item.suffix}` as const;
                            return <label key={item.lang} className="block min-w-0 text-xs font-bold text-slate-600">{item.label}
                              {group.multiline ? <textarea lang={item.lang} rows={4} value={String(quickNoticeForm[key] || "")} onChange={e => { const value=e.target.value; setQuickNoticeForm(prev=>({...prev,[key]:value})); autoTranslateField(value,key,key,setQuickNoticeForm,item.lang); }} placeholder={`Enter details in ${item.label}`} className={`mt-1 block w-full min-w-0 resize-y rounded-lg border border-slate-300 bg-white p-3 text-sm focus:border-emerald-500 focus:outline-none ${item.font}`} /> : <input lang={item.lang} value={String(quickNoticeForm[key] || "")} onChange={e => { const value=e.target.value; setQuickNoticeForm(prev=>({...prev,[key]:value})); autoTranslateField(value,key,key,setQuickNoticeForm,item.lang); }} placeholder={`Enter headline in ${item.label}`} className={`mt-1 block h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-emerald-500 focus:outline-none ${item.font}`} />}
                            </label>;
                          })}
                        </div>
                      </section>
                    ))}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-500 font-semibold mb-0.5">Notice Severity</label>
                        <select
                          value={quickNoticeForm.severity}
                          onChange={(e) => setQuickNoticeForm({ ...quickNoticeForm, severity: e.target.value })}
                          className="w-full border rounded p-1.5 text-xs bg-white cursor-pointer"
                        >
                          <option value="low">Standard Bulletin (കുറഞ്ഞ അറിയിപ്പ്)</option>
                          <option value="medium">Important Directive (പ്രധാനപ്പെട്ടത്)</option>
                          <option value="high">🚨 Urgent Warning / Caution (അടിയന്തിരം)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-500 font-semibold mb-0.5">Symbolic Prefix Type</label>
                        <select
                          value={quickNoticeForm.type}
                          onChange={(e) => setQuickNoticeForm({ ...quickNoticeForm, type: e.target.value })}
                          className="w-full border rounded p-1.5 text-xs bg-white cursor-pointer"
                        >
                          <option value="notice">📌 Standard Notice (സാധാരണ അറിയിപ്പ്)</option>
                          <option value="caution">⚠️ Warning / Caution (അപായക്കളി / ജാഗ്രത)</option>
                          <option value="attention">💥 Emergency Alert (അടിയന്തിര ജാഗ്രത)</option>
                        </select>
                      </div>
                    </div>

                    <div className="text-[10px] text-emerald-800 bg-emerald-50 p-2 rounded">
                      💡 Auto Translate fills missing Malayalam, English and Tamil fields when enabled. Review translations before publication.
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white font-black text-xs rounded-lg shadow-xs hover:from-emerald-700 hover:to-emerald-800 cursor-pointer transition"
                    >
                      🚀 Publish Announcement Ticker Alert
                    </button>
                  </form>
                </div>

                {/* B2. List of Official Notices / Alerts */}
                <div className="bg-white p-5 rounded-xl border shadow-xs space-y-3">
                  <h3 className="font-serif font-bold text-slate-800 text-sm border-b pb-2 flex items-center gap-1.5">
                    <span>📜</span> Active Announcements ({noticesList.length})
                  </h3>

                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {noticesList.length === 0 ? (
                      <p className="text-slate-400 italic text-center py-4">No admin notices published yet.</p>
                    ) : (
                      dateFolders<NoticeItem>(noticesList, record => record.date, (item) => (
                        <div key={item.id} className={`p-3 border-l-4 rounded-r-lg flex items-center justify-between gap-4 bg-slate-50 ${item.active !== false ? "border-emerald-500 bg-emerald-50/10" : "border-slate-300"}`}>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              {item.active !== false ? (
                                <span className="bg-emerald-600 text-white px-1.5 py-0.2 text-[8px] font-black rounded uppercase">Active</span>
                              ) : (
                                <span className="bg-slate-350 text-slate-600 px-1.5 py-0.2 text-[8px] font-bold rounded uppercase">Hidden</span>
                              )}
                              <span className="text-[9px] bg-slate-200 text-slate-700 px-1.5 py-0.1 rounded">{item.type}</span>
                            </div>
                            <h4 className="font-bold text-slate-800 truncate mt-1">{item.titleEn}</h4>
                            <p className="font-anek-malayalam text-gray-500 font-bold truncate">{item.titleMl}</p>
                            <span className="text-[9px] text-slate-400 block mt-1">{item.date}</span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {item.active !== false ? (
                              <button
                                onClick={() => handleToggleNoticeActiveState(item, false)}
                                className="px-2 py-1 bg-white border border-slate-200 hover:bg-slate-50 text-slate-650 rounded font-bold text-[10px] cursor-pointer transition shadow-3xs"
                                title="Hide from scrolling banner"
                              >
                                Hide
                              </button>
                            ) : (
                              <button
                                onClick={() => handleToggleNoticeActiveState(item, true)}
                                className="px-2 py-1 bg-[#047857]/10 text-[#047857] hover:bg-[#047857]/20 rounded font-bold text-[10px] cursor-pointer transition shadow-3xs"
                                title="Scroll on top banner"
                              >
                                Scroll
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteNotice(item.id)}
                              className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded cursor-pointer transition"
                              title="Delete announcement"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>

            </div>
          </div>
        )}

        {/* ==================== 1. NEWS TAB ==================== */}
        {activeTab === "news" && (
          <div className="space-y-8 animate-fade-in text-xs">
            
            {/* Database Diagnostic & Sync Panel */}
            <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b pb-3 border-gray-100 gap-2">
                <div>
                  <h3 className="font-serif font-black text-slate-800 text-sm flex items-center gap-2">
                    <Activity className={`w-4 h-4 ${dbDiagnostic.status === "connected" ? "text-emerald-500 animate-pulse" : "text-amber-500"}`} />
                    Database Integration & Sync Diagnostics
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Check the active database connection and record counts.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={fetchDbDiagnostic}
                    className="px-2.5 py-1 bg-slate-50 border hover:bg-slate-100 text-slate-700 font-bold rounded text-[10px] transition cursor-pointer flex items-center gap-1"
                  >
                    🔄 Re-validate Connection
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Left Column: Connection & Metadata */}
                <div className="lg:col-span-1 space-y-4">
                  {/* Status Card */}
                  <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 flex flex-col justify-between h-28">
                    <div>
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-gray-400 block mb-1">
                        Connection Status
                      </span>
                      <div className="flex items-center gap-2 mt-1">
                        {dbDiagnostic.status === "loading" ? (
                          <>
                            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-ping"></span>
                            <span className="font-bold text-slate-700 text-xs">Checking Connection...</span>
                          </>
                        ) : dbDiagnostic.status === "connected" ? (
                          <>
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span className="font-black text-emerald-700 text-xs uppercase tracking-wider">Database Connected</span>
                          </>
                        ) : (
                          <>
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                            <span className="font-black text-amber-700 text-xs uppercase tracking-wider">{dbDiagnostic.status === "error" ? "Connection Error" : "Database Unavailable"}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 text-[10px] text-gray-500 font-medium">
                      {dbDiagnostic.status === "connected" 
                        ? `Connected to ${dbDiagnostic.provider}.`
                        : "Database connection not verified."}
                    </div>
                  </div>

                  {/* Configuration Details */}
                  <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 flex flex-col justify-between h-28">
                    <div>
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-gray-400 block mb-1">
                        System Metadata
                      </span>
                      <div className="space-y-1 mt-1 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Database ID:</span>
                          <span className="font-mono text-slate-700 truncate max-w-[120px]" title={dbDiagnostic.databaseId}>
                            {dbDiagnostic.databaseId || "None"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Provider:</span>
                          <span className="text-slate-700 font-bold">
                            {dbDiagnostic.provider}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 text-[10px] text-gray-500 truncate">
                      Platform: {dbDiagnostic.platform}
                    </div>
                  </div>
                </div>

                {/* Right Column: Collection-level Diagnostics */}
                <div className="lg:col-span-2 bg-slate-50 p-4 rounded-lg border border-slate-100 space-y-4">
                  <div className="flex justify-between items-center border-b pb-2 border-gray-200">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600 block">
                      Live Collection Diagnostics
                    </span>
                    <span className="text-[9px] font-mono text-slate-400">Collections Tracked: 3</span>
                  </div>

                  <div className="space-y-3">
                    {(Object.entries(dbDiagnostic.collections || {}) as [string, { localCount: number; databaseCount: number; status: string; error: string | null }][]).map(([key, col]) => {
                      // Visual indicators
                      let dotColor = "bg-gray-400";
                      let statusText = "Local/Unchecked";
                      let warningMessage = null;

                      if (dbDiagnostic.status === "connected" || dbDiagnostic.status === "error") {
                        if (col.status === "healthy") {
                          dotColor = "bg-emerald-500 animate-pulse";
                          statusText = "Healthy";
                        } else if (col.status === "warning_empty") {
                          dotColor = "bg-amber-400 animate-pulse";
                          statusText = "No records";
                          warningMessage = null;
                        } else if (col.status === "error") {
                          dotColor = "bg-red-500";
                          statusText = "Read Error / Locked";
                          warningMessage = `Could not read '${key}'. Check database availability and connection permissions.`;
                        }
                      } else {
                        dotColor = "bg-slate-400";
                        statusText = "Not verified";
                      }

                      return (
                        <div key={key} className="bg-white border border-gray-200 rounded-lg p-3 space-y-2 hover:shadow-xs transition">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className={`w-2.5 h-2.5 rounded-full ${dotColor}`}></span>
                              <span className="font-serif font-black text-slate-800 text-xs capitalize">
                                '{key}' Collection
                              </span>
                            </div>
                            <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold">
                              {statusText}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-4 text-[11px] pt-1">
                            <div className="border-r border-dashed border-gray-100">
                              <span className="text-gray-400 block text-[9px] uppercase tracking-wider font-extrabold">Server cache count</span>
                              <span className="text-slate-700 font-bold text-xs">{col.localCount} records</span>
                            </div>
                            <div>
                              <span className="text-gray-400 block text-[9px] uppercase tracking-wider font-extrabold">Database count</span>
                              <span className="text-slate-700 font-bold text-xs">
                                {(col.status === "healthy" || col.status === "warning_empty") 
                                  ? `${col.databaseCount} records` 
                                  : "N/A"}
                              </span>
                            </div>
                          </div>

                          {warningMessage && (
                            <div className="mt-2 bg-amber-50/75 border border-amber-200/50 text-amber-800 text-[10px] p-2 rounded flex items-start gap-1.5 leading-relaxed">
                              <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <div>
                                <span className="font-extrabold block">Contextual Database Alert:</span>
                                {warningMessage}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Error log expander if any */}
              {dbDiagnostic.errorMessage && (
                <div className="p-3 bg-red-50 border border-red-200/50 rounded-lg text-[10.5px] text-red-700 font-mono mt-2">
                  <div className="font-bold flex items-center gap-1 mb-1">
                    <AlertCircle className="w-3.5 h-3.5 text-red-600" />
                    Last Connection Error Diagnostic Log:
                  </div>
                  <div className="bg-white p-2 rounded border border-red-100 break-words max-h-24 overflow-y-auto">
                    {dbDiagnostic.errorMessage}
                  </div>
                </div>
              )}
            </div>
            
            {/* AI assisted reporting desk block */}
            <section className="bg-amber-50 rounded-lg border border-amber-200 p-5 space-y-4">
              <h3 className="font-serif font-bold text-slate-800 text-sm flex items-center gap-1.5">
                <Sparkles className="w-4.5 h-4.5 text-amber-500 animate-pulse" />
                AI Reporting Assistant (Gemini Smart journalist)
              </h3>
              <p className="text-[11px] text-slate-500">
                Type the topic headline or core clues. Gemini will draft cohesive paragraphs in both languages under standard news layout structure!
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-600 font-bold mb-1">Article Headline Idea or Slag</label>
                  <input 
                    type="text" 
                    value={aiIdea}
                    onChange={(e) => setAiIdea(e.target.value)}
                    placeholder="e.g. Attappadi Block organizes millet food festival next monday" 
                    className="w-full bg-white border rounded p-2 focus:ring-1 focus:ring-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-bold mb-1">Core Facts Clues (Optional)</label>
                  <input 
                    type="text" 
                    value={aiPoints}
                    onChange={(e) => setAiPoints(e.target.value)}
                    placeholder="e.g. MLA will inaugurate, 15 tribal community self-help units participating, 10 millet varieties" 
                    className="w-full bg-white border rounded p-2 focus:ring-1 focus:ring-amber-400"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleAIGenerateNews}
                  className="px-5 py-2 bg-slate-900 text-[#ffe500] font-black rounded hover:bg-slate-800 transition flex items-center gap-1.5 cursor-pointer"
                >
                  {aiLoading ? "AI Reporter is typing draft..." : "✨ AI Compose Full News Story"}
                </button>
              </div>
            </section>

            {/* News composition Form */}
            <section className="bg-white rounded-lg shadow-xs p-6 space-y-4 border border-slate-200/50">
              <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-2 flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-[#3a3a3a]" /> {editingId && editingType === "news" ? "Edit News Article" : "Publish Live News Article (വാർത്ത നൽകുക)"}
              </h3>

              {editingId && editingType === "news" && (
                <div className="bg-amber-50 border border-amber-200 text-amber-950 rounded p-3 text-xs flex items-center justify-between mb-2">
                  <span>✏️ You are currently editing article: <b>{newsForm.titleEn || "Untitled"}</b></span>
                  <button onClick={handleCancelEdit} type="button" className="text-amber-800 font-bold hover:underline py-0.5 px-2 bg-amber-100 hover:bg-amber-200 rounded flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> Cancel Edit
                  </button>
                </div>
              )}

              <form onSubmit={handleCreateNews} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Category Group</label>
                    <select
                      value={newsForm.category}
                      onChange={(e) => setNewsForm({...newsForm, category: e.target.value as any})}
                      className="w-full border rounded p-2 focus:ring-1 focus:ring-[#3a3a3a] bg-white cursor-pointer"
                    >
                      <option value="breaking">Breaking News</option>
                      <option value="latest">Latest News</option>
                      <option value="updates">Updates List</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="news-article-topic" className="block text-slate-500 font-semibold mb-1">Article Topic</label>
                    <select id="news-article-topic" value={newsForm.topic}
                      onChange={(e) => setNewsForm({ ...newsForm, topic: e.target.value })}
                      className="w-full border rounded p-2 focus:ring-1 focus:ring-[#3a3a3a] bg-white cursor-pointer">
                      <option value="">Use news section</option>
                      {Object.entries(articleTopics).map(([key, label]) => <option key={key} value={key}>{label.en}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Layout Presentation Toggle</label>
                    <div className="flex items-center gap-4 pt-2.5">
                      <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={newsForm.isSlide} 
                          onChange={(e) => setNewsForm({...newsForm, isSlide: e.target.checked})}
                          className="rounded text-[#202020]"
                        />
                        <span>Slide-carousel Showcase</span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Geotagging Regions */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                  <span className="block text-xs font-bold text-[#282828] uppercase tracking-wider">Geotag News Regions (വാർത്താ മേഖലകൾ തരംതിരിക്കുക)</span>
                  <div className="flex flex-wrap gap-x-5 gap-y-2.5">
                    {[
                      { key: "agali", name: "Agali (അഗളി)" },
                      { key: "mukkali", name: "Mukkali (മുക്കാലി)" },
                      { key: "thavalam", name: "Thavalam (താവളം)" },
                      { key: "kottathara", name: "Kottathara (കോട്ടത്തറ)" },
                      { key: "sholayur", name: "Sholayur (ഷോളയൂർ)" },
                      { key: "pudur", name: "Pudur (പുതൂർ)" },
                      { key: "anaikkatty", name: "Anaikatty (ആനക്കട്ടി)" },
                      { key: "jellippara", name: "Jellippara (ജെല്ലിപ്പാറ)" },
                      { key: "chittur", name: "Chittur (ചിറ്റൂർ)" }
                    ].map(reg => {
                      const isChecked = newsForm.regions?.includes(reg.key) || false;
                      return (
                        <label key={reg.key} className="inline-flex items-center gap-1.5 cursor-pointer text-xs select-none">
                          <input 
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              const currentRegs = newsForm.regions || [];
                              const updatedRegs = isChecked
                                ? currentRegs.filter(r => r !== reg.key)
                                : [...currentRegs, reg.key];
                              setNewsForm({ ...newsForm, regions: updatedRegs });
                            }}
                            className="rounded text-[#202020] cursor-pointer focus:ring-[#202020]"
                          />
                          <span className={isChecked ? "text-[#202020] font-black" : "text-slate-600 font-semibold"}>{reg.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#282828]">News Headlines</h3>
                    <span className="text-xs text-slate-500">Malayalam → English → Tamil · Auto-translate ${autoTranslateOnSubmit ? 'ON' : 'OFF'}</span>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="news-title-ml" className="font-bold text-sm text-slate-800">1. Headline (Malayalam)</label>
                      <div className="flex flex-wrap gap-2"><button type="button" disabled={isTranslatingForm} onClick={() => handleTranslateBlock(newsForm.titleEn, "ml", "title")} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50">English → Malayalam</button>
                    <button type="button" disabled={isTranslatingForm} onClick={() => handleTranslateBlock(newsForm.titleTa, "ml", "title")} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50">Tamil → Malayalam</button></div>
                    </div>
                    <input id="news-title-ml" lang="ml" type="text" value={newsForm.titleMl}
                      onChange={e => { const value = e.target.value; setNewsForm(prev => ({ ...prev, titleMl: value })); autoTranslateField(value, "titleMl", "titleMl", setNewsForm, "ml"); }}
                      placeholder="മലയാളത്തിൽ വാർത്താ തലക്കെട്ട് എഴുതുക" className="w-full rounded-md border border-slate-300 p-3 font-semibold font-anek-malayalam" />
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="news-title-en" className="font-bold text-sm text-slate-800">2. Headline (English)</label>
                      <div className="flex flex-wrap gap-2"><button type="button" disabled={isTranslatingForm} onClick={() => handleTranslateBlock(newsForm.titleMl, "en", "title")} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50">Malayalam → English</button>
                    <button type="button" disabled={isTranslatingForm} onClick={() => handleTranslateBlock(newsForm.titleTa, "en", "title")} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50">Tamil → English</button></div>
                    </div>
                    <input id="news-title-en" lang="en" type="text" value={newsForm.titleEn}
                      onChange={e => { const value = e.target.value; setNewsForm(prev => ({ ...prev, titleEn: value })); autoTranslateField(value, "titleEn", "titleEn", setNewsForm, "en"); }}
                      placeholder="Enter the news headline" className="w-full rounded-md border border-slate-300 p-3 font-semibold font-anek-latin" />
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="news-title-ta" className="font-bold text-sm text-slate-800">3. Headline (Tamil)</label>
                      <div className="flex flex-wrap gap-2"><button type="button" disabled={isTranslatingForm} onClick={() => handleTranslateBlock(newsForm.titleMl, "ta", "title")} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50">Malayalam → Tamil</button>
                    <button type="button" disabled={isTranslatingForm} onClick={() => handleTranslateBlock(newsForm.titleEn, "ta", "title")} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50">English → Tamil</button></div>
                    </div>
                    <input id="news-title-ta" lang="ta" type="text" value={newsForm.titleTa}
                      onChange={e => { const value = e.target.value; setNewsForm(prev => ({ ...prev, titleTa: value })); autoTranslateField(value, "titleTa", "titleTa", setNewsForm, "ta"); }}
                      placeholder="தமிழில் செய்தித் தலைப்பை எழுதவும்" className="w-full rounded-md border border-slate-300 p-3 font-semibold font-anek-tamil" />
                  </div>
                </section>

                {/* News Photo Upload Selection directly targeting local files */}
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-200/50 space-y-3.5">
                  <p className="rounded-lg border border-[#dce7d8] bg-[#f4f8ef] p-3 text-sm leading-relaxed text-[#202020]"><strong>Photo guidance:</strong> Prefer a relevant, permission-cleared local photograph. For illustrative or AI-generated images, add a separate final photo note in each language (Image: Illustration / ചിത്രം: പ്രതീകാത്മകം / படம்: விளக்கப்படம்). The article displays these below the image, not as part of the report.</p>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-[#282828] uppercase tracking-wider flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-[#3a3a3a]" /> News Photo Selection (വാർത്ത ചിത്രം)
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setImgSourceMode("upload")}
                        className={`px-3 py-1 text-[10px] font-black rounded transition ${
                          imgSourceMode === "upload" 
                            ? "bg-[#282828] text-white"
                            : "bg-white text-slate-650 border hover:bg-slate-100"
                        }`}
                      >
                        Upload Local File
                      </button>
                      <button
                        type="button"
                        onClick={() => setImgSourceMode("url")}
                        className={`px-3 py-1 text-[10px] font-black rounded transition ${
                          imgSourceMode === "url" 
                            ? "bg-[#282828] text-white"
                            : "bg-white text-slate-650 border hover:bg-slate-100"
                        }`}
                      >
                        Provide Web Link URL
                      </button>
                      <button type="button" onClick={() => setImgSourceMode("design")} className={`px-3 py-1 text-[10px] font-black rounded transition ${imgSourceMode === "design" ? "bg-[#282828] text-white" : "bg-white text-slate-650 border hover:bg-slate-100"}`}>Design Quick Image</button>
                    </div>
                  </div>

                  {imgSourceMode === "design" ? <NewsQuickArtMaker defaultHeadline={newsForm.titleMl || newsForm.titleEn || newsForm.titleTa} onApply={image => { setNewsForm(prev => ({ ...prev, image })); triggerToast("Custom news image ready to publish"); }} /> : imgSourceMode === "upload" ? (
                    <div 
                      className={`border-2 border-dashed rounded-lg p-5 flex flex-col items-center justify-center transition ${
                        isDragging ? "border-amber-400 bg-amber-50" : "border-slate-300 bg-white hover:bg-slate-50"
                      }`}
                      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={(e) => { e.preventDefault(); setIsDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFileProcess(f); }}
                    >
                      <Upload className="w-8 h-8 text-[#3a3a3a] shrink-0 mb-2 animate-bounce" />
                      <p className="text-[11px] font-bold text-slate-700">Drag & Drop photo here, or select click link</p>
                      <p className="text-[9px] text-slate-400 mt-1">JPEG/PNG/WebP format supported, up to 12MB size limit</p>
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={(e) => { if (e.target.files?.[0]) handleFileProcess(e.target.files[0]); }}
                        className="mt-3 text-xs w-full max-w-xs block text-slate-500 file:mr-4 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-[10px] file:font-semibold file:bg-[#282828]/10 file:text-[#282828] hover:file:bg-[#282828]/20 cursor-pointer"
                      />
                    </div>
                  ) : (
                    <div>
                      <input 
                        type="text" 
                        value={newsForm.image}
                        onChange={(e) => setNewsForm({...newsForm, image: e.target.value})}
                        placeholder="https://images.unsplash.com/photo-... or custom site link url" 
                        className="w-full border rounded p-2 focus:ring-1 focus:ring-[#3a3a3a]"
                      />
                    </div>
                  )}

                  {newsForm.image && (
                    <div className="flex items-center gap-3 bg-white p-2 rounded border border-slate-150">
                      <img 
                        src={newsForm.image} 
                        alt="News thumbnail preview" 
                        className="w-16 h-12 object-cover rounded border"
                        referrerPolicy="no-referrer"
                      />
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <p className="text-[10px] font-bold text-emerald-800 flex items-center gap-0.5">✓ Picture loaded ready</p>
                        <p className="text-[8px] text-slate-400 text-ellipsis overflow-hidden shrink-0 block">{newsForm.image.substring(0, 100)}...</p>
                      </div>
                      <button 
                        type="button" 
                        onClick={() => setNewsForm(prev => ({ ...prev, image: "" }))}
                        className="p-1 text-red-700 hover:bg-red-50 rounded"
                        title="Remove loaded image"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>

                <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#282828]">News Article Content</h3>
                    <span className="text-xs text-slate-500">Write in any language; translate to the other two</span>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="news-content-ml" className="font-bold text-sm text-slate-800">1. Article Content (Malayalam)</label>
                      <div className="flex flex-wrap gap-2"><button type="button" disabled={isTranslatingForm} onClick={() => handleTranslateBlock(newsForm.contentEn, "ml", "content")} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50">English → Malayalam</button>
                    <button type="button" disabled={isTranslatingForm} onClick={() => handleTranslateBlock(newsForm.contentTa, "ml", "content")} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50">Tamil → Malayalam</button></div>
                    </div>
                    <textarea id="news-content-ml" lang="ml" rows={6} value={newsForm.contentMl}
                      onChange={e => { const value = e.target.value; setNewsForm(prev => ({ ...prev, contentMl: value })); autoTranslateField(value, "contentMl", "contentMl", setNewsForm, "ml"); }}
                      placeholder="മലയാളത്തിൽ വാർത്തയുടെ ഉള്ളടക്കം എഴുതുക"
                      className="w-full rounded-md border border-slate-300 p-3 leading-relaxed font-anek-malayalam" />
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="news-content-en" className="font-bold text-sm text-slate-800">2. Article Content (English)</label>
                      <div className="flex flex-wrap gap-2"><button type="button" disabled={isTranslatingForm} onClick={() => handleTranslateBlock(newsForm.contentMl, "en", "content")} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50">Malayalam → English</button>
                    <button type="button" disabled={isTranslatingForm} onClick={() => handleTranslateBlock(newsForm.contentTa, "en", "content")} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50">Tamil → English</button></div>
                    </div>
                    <textarea id="news-content-en" lang="en" rows={6} value={newsForm.contentEn}
                      onChange={e => { const value = e.target.value; setNewsForm(prev => ({ ...prev, contentEn: value })); autoTranslateField(value, "contentEn", "contentEn", setNewsForm, "en"); }}
                      placeholder="Write the news article in English"
                      className="w-full rounded-md border border-slate-300 p-3 leading-relaxed font-anek-latin" />
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="news-content-ta" className="font-bold text-sm text-slate-800">3. Article Content (Tamil)</label>
                      <div className="flex flex-wrap gap-2"><button type="button" disabled={isTranslatingForm} onClick={() => handleTranslateBlock(newsForm.contentMl, "ta", "content")} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50">Malayalam → Tamil</button>
                    <button type="button" disabled={isTranslatingForm} onClick={() => handleTranslateBlock(newsForm.contentEn, "ta", "content")} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50">English → Tamil</button></div>
                    </div>
                    <textarea id="news-content-ta" lang="ta" rows={6} value={newsForm.contentTa}
                      onChange={e => { const value = e.target.value; setNewsForm(prev => ({ ...prev, contentTa: value })); autoTranslateField(value, "contentTa", "contentTa", setNewsForm, "ta"); }}
                      placeholder="தமிழில் செய்தி உள்ளடக்கத்தை எழுதவும்"
                      className="w-full rounded-md border border-slate-300 p-3 leading-relaxed font-anek-tamil" />
                  </div>
                </section>

                <div className="pt-2 flex justify-end gap-2">
                  {editingId && editingType === "news" && (
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded text-sm transition"
                    >
                      Cancel Edit
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-8 py-3 bg-[#282828] hover:bg-[#3a3a3a] text-white font-bold rounded text-sm transition shadow-md flex items-center gap-2 cursor-pointer"
                  >
                    <Check className="w-5 h-5 text-[#ffe500]" /> 
                    {editingId && editingType === "news" ? "Save Changes (സേവ് ചെയ്യുക)" : "Publish News Story (വാർത്ത പ്രസിദ്ധീകരിക്കുക)"}
                  </button>
                </div>
              </form>
            </section>

            {/* Published list */}
            <section className="bg-white rounded-lg shadow-xs p-6 space-y-4 border">
              <h3 className="font-serif font-bold text-[#282828] text-sm flex items-center gap-1.5">
                <FileText className="w-5 h-5 text-[#3a3a3a]" /> Published News Articles ({newsList.length})
              </h3>
              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                {newsList.length === 0 ? (
                  <div className="p-8 text-center text-slate-400">No news articles published on database.</div>
                ) : (
                  dateFolders<NewsPost>(newsList, record => record.publishedAt, (item) => (
                    <div key={item.id} className="p-3 bg-slate-50 rounded-xl border hover:border-slate-300 transition flex flex-wrap sm:flex-nowrap items-center gap-3">
                      <img 
                        src={item.image} 
                        alt="News listing item" 
                        className="w-16 h-12 object-cover rounded shrink-0 border bg-white"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[8px] font-bold text-white bg-red-650 px-1.5 py-0.5 rounded uppercase">
                            {item.category}
                          </span>
                          <span className="text-[10px] text-gray-400">{new Date(item.publishedAt).toLocaleDateString()} • {item.views || 0} views</span>
                        </div>
                        <h4 className="font-bold text-slate-800 text-sm truncate">{item.titleEn}</h4>
                        <p className="text-[10px] text-[#3a3a3a] truncate font-anek-malayalam font-bold">{item.titleMl}</p>
                      </div>
                      <div className="flex w-full sm:w-auto flex-wrap items-center justify-end gap-2 shrink-0">
                        <button type="button" onClick={()=>{setCardSourceId("news-"+item.id);setLegacyCardStudio(false);setActiveTab("card-generator");}} className="inline-flex items-center gap-1.5 rounded-lg bg-[#202020] px-3 py-2 font-bold text-white" aria-label={"Design card: "+item.titleEn}><ImageIcon className="w-4 h-4"/> Card</button>
                        <button
                          onClick={() => handleStartEditNews(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg transition font-bold"
                          title="Edit article" aria-label={`Edit article: ${item.titleEn}`}
                        >
                          <Pencil className="w-4 h-4" /> <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDeleteNews(item.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-white bg-red-700 hover:bg-red-800 rounded-lg transition font-bold"
                          title="Delete article" aria-label={`Delete article: ${item.titleEn}`}
                        >
                          <Trash2 className="w-4 h-4" /> <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}

        {/* ==================== 2. OPINIONS / COLUMNS TAB ==================== */}
        {activeTab === "opinions" && (
          <div className="space-y-6 animate-fade-in text-xs">
            <CitizenReportReview />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Creator block */}
              <div className="bg-white rounded-lg p-6 border shadow-xs space-y-4">
                <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-2 flex items-center gap-1.5">
                  <PlusCircle className="w-5 h-5 text-[#3a3a3a]" /> {editingId && editingType === "opinions" ? "Edit Opinion Column" : "Publish Column / Readers’ Opinion"}
                </h3>

                {editingId && editingType === "opinions" && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-950 rounded p-3 text-xs flex items-center justify-between">
                    <span>✏️ You are currently editing column by: <b>{opinionForm.authorName || "Someone"}</b></span>
                    <button onClick={handleCancelEdit} type="button" className="text-amber-800 font-bold hover:underline py-0.5 px-2 bg-amber-100 hover:bg-amber-200 rounded flex items-center gap-1">
                      <XCircle className="w-3.5 h-3.5" /> Cancel Edit
                    </button>
                  </div>
                )}

                <form onSubmit={handleCreateOpinion} className="space-y-3.5">
                  <label className="block font-bold text-slate-700">Publish to
                    <select value={opinionForm.section} onChange={e => setOpinionForm(prev => ({...prev, section: e.target.value as ColumnSection}))} className="mt-1 block w-full rounded-md border border-slate-300 bg-white p-2 text-sm">
                      <option value="editorial">Column (Editorial)</option>
                      <option value="readers">Readers' Column</option>
                    </select>
                  </label>
                  
                  
                  <div>
                    <label className="block text-slate-500 font-bold mb-1">Author Name / Expert credentials</label>
                    <input 
                      type="text" 
                      value={opinionForm.authorName}
                      onChange={(e) => setOpinionForm({...opinionForm, authorName: e.target.value})}
                      placeholder="e.g. Fayis Mohammed, Local Historian"
                      className="w-full border rounded p-1.5 focus:ring-1 font-semibold"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={autoTranslateOnSubmit} onChange={e => setAutoTranslateOnSubmit(e.target.checked)} /> Auto Translate missing languages (Malayalam / English / Tamil)</label>
                  <p className="text-xs text-slate-500">Enter text in any language. Empty translations are generated automatically; existing entries are preserved.</p>
                  <div className="space-y-3"><h4 className="text-sm font-bold text-[#282828]">Column title</h4>
                    <div><label className="block mb-1 font-semibold text-slate-600">Malayalam</label><input type="text" lang="ml" value={opinionForm.titleMl} onChange={e => { const value=e.target.value; setOpinionForm(prev => ({...prev, titleMl:value})); autoTranslateField(value,"titleMl","titleMl",setOpinionForm,"ml"); }} className="w-full min-w-0 rounded-md border border-slate-300 p-3 text-sm font-anek-malayalam focus:ring-2 focus:ring-blue-500" /> </div>
                    <div><label className="block mb-1 font-semibold text-slate-600">English</label><input type="text" lang="en" value={opinionForm.titleEn} onChange={e => { const value=e.target.value; setOpinionForm(prev => ({...prev, titleEn:value})); autoTranslateField(value,"titleEn","titleEn",setOpinionForm,"en"); }} className="w-full min-w-0 rounded-md border border-slate-300 p-3 text-sm font-anek-latin focus:ring-2 focus:ring-blue-500" /> </div>
                    <div><label className="block mb-1 font-semibold text-slate-600">Tamil</label><input type="text" lang="ta" value={opinionForm.titleTa} onChange={e => { const value=e.target.value; setOpinionForm(prev => ({...prev, titleTa:value})); autoTranslateField(value,"titleTa","titleTa",setOpinionForm,"ta"); }} className="w-full min-w-0 rounded-md border border-slate-300 p-3 text-sm font-anek-tamil focus:ring-2 focus:ring-blue-500" /> </div>
                  </div>
                  <div className="space-y-3"><h4 className="text-sm font-bold text-[#282828]">Column narrative</h4>
                    <div><label className="block mb-1 font-semibold text-slate-600">Malayalam</label><textarea rows={5} lang="ml" value={opinionForm.contentMl} onChange={e => { const value=e.target.value; setOpinionForm(prev => ({...prev, contentMl:value})); autoTranslateField(value,"contentMl","contentMl",setOpinionForm,"ml"); }} className="w-full min-w-0 rounded-md border border-slate-300 p-3 text-sm font-anek-malayalam focus:ring-2 focus:ring-blue-500" /> </div>
                    <div><label className="block mb-1 font-semibold text-slate-600">English</label><textarea rows={5} lang="en" value={opinionForm.contentEn} onChange={e => { const value=e.target.value; setOpinionForm(prev => ({...prev, contentEn:value})); autoTranslateField(value,"contentEn","contentEn",setOpinionForm,"en"); }} className="w-full min-w-0 rounded-md border border-slate-300 p-3 text-sm font-anek-latin focus:ring-2 focus:ring-blue-500" /> </div>
                    <div><label className="block mb-1 font-semibold text-slate-600">Tamil</label><textarea rows={5} lang="ta" value={opinionForm.contentTa} onChange={e => { const value=e.target.value; setOpinionForm(prev => ({...prev, contentTa:value})); autoTranslateField(value,"contentTa","contentTa",setOpinionForm,"ta"); }} className="w-full min-w-0 rounded-md border border-slate-300 p-3 text-sm font-anek-tamil focus:ring-2 focus:ring-blue-500" /> </div>
                  </div>
                  <div className="flex gap-2">
                    {editingId && editingType === "opinions" && (
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="w-1/3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded transition shadow cursor-pointer text-center"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      className={`py-2 text-white font-bold rounded transition shadow cursor-pointer text-center ${
                        editingId && editingType === "opinions" ? "w-2/3 bg-amber-600 hover:bg-amber-700" : "w-full bg-[#3a3a3a] hover:bg-[#282828]"
                      }`}
                    >
                      {editingId && editingType === "opinions" ? "Save Column Changes" : "Publish live Column (പ്രസിദ്ധീകരിക്കുക)"}
                    </button>
                  </div>
                </form>
              </div>

              {/* Review and Moderation block */}
              <div className="bg-white rounded-lg p-6 border shadow-xs space-y-4">
                <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-2 flex items-center gap-1.5">
                  <BookOpen className="w-5 h-5 text-[#3a3a3a]" /> Opinion Moderations ({opinionsList.length})
                </h3>
                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                  {dateFolders<OpinionItem>(opinionsList, record => record.createdAt, (op) => (
                    <div key={op.id} className="p-3 border rounded bg-slate-50 space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-[#282828]">{op.authorName}</span>
                        <div className="flex gap-1 items-center">
                          {!op.approved && (
                            <button
                              onClick={() => handleApproveOpinion(op.id)}
                              className="px-2 py-0.5 bg-emerald-700 hover:bg-emerald-600 text-white text-[9px] font-bold rounded cursor-pointer"
                            >
                              Approve
                            </button>
                          )}
                          {op.approved&&<button type="button" onClick={()=>{setCardSourceId("opinion-"+op.id);setLegacyCardStudio(false);setActiveTab("card-generator");}} className="inline-flex items-center gap-1 rounded bg-[#202020] px-2 py-1.5 font-bold text-white" title="Design column card" aria-label="Design column card"><ImageIcon className="h-3.5 w-3.5"/> Card</button>}<button
                            onClick={() => handleStartEditOpinion(op)}
                            className="p-1.5 bg-amber-100 text-slate-800 hover:bg-amber-200 rounded cursor-pointer transition"
                            title="Edit opinion column"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteOpinion(op.id)}
                            className="p-1.5 bg-red-800 text-white hover:bg-red-650 rounded cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <span className="inline-block rounded bg-slate-200 px-2 py-0.5 font-bold">{columnSection(op) === "editorial" ? "Editorial Column" : "Readers’ Column"}</span>
                      <p className="font-bold text-slate-800">{op.titleEn}</p>
                      <p className="text-slate-500 leading-normal line-clamp-3 italic">"{op.contentEn}"</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ==================== 3. EVENTS TAB ==================== */}
        {activeTab === "events" && (
          <div className="space-y-6 animate-fade-in text-xs">
            <div className="grid grid-cols-1 lg:grid-cols-1 md:grid-cols-3 gap-8">
              
              {/* Creator block */}
              <div className="bg-white rounded-lg p-6 border shadow-xs space-y-4">
                <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-2 flex items-center gap-1.5">
                  <Calendar className="w-5 h-5 text-[#3a3a3a]" /> Register/Schedule Event
                </h3>
                <form onSubmit={handleCreateEvent} className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-100 bg-blue-50/60 p-3">
                    <label className="flex items-center gap-2 text-xs font-bold text-[#202020]"><input type="checkbox" checked={autoTranslateOnSubmit} onChange={e => setAutoTranslateOnSubmit(e.target.checked)} /> Auto Translate · Malayalam / English / Tamil</label><button type="button" disabled={isTranslatingForm} onClick={()=>void performAutoTranslationForForm(eventForm, setEventForm, [], true)} className="rounded-md border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold text-[#202020] hover:bg-blue-100 disabled:opacity-50">{isTranslatingForm ? "Translating…" : "↻ Translate Now"}</button>
                    <span className="text-xs text-slate-500">{activeLiveTranslationsCount ? "Translating…" : "Enter any language; existing text is preserved."}</span>
                  </div>
                  <section className="space-y-2"><h4 className="text-sm font-bold text-[#202020]">Event Name</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input lang="ml" type="text" required={!autoTranslateOnSubmit} value={eventForm.titleMl} onChange={e => { const value = e.target.value; setEventForm(prev => ({...prev, titleMl: value})); autoTranslateField(value, "titleMl", "titleMl", setEventForm, "ml"); }} className="block mt-1 w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam focus:ring-2 focus:ring-blue-500" /></label>
                    <label className="block min-w-0 text-xs font-bold text-slate-600">English<input lang="en" type="text" required={!autoTranslateOnSubmit} value={eventForm.titleEn} onChange={e => { const value = e.target.value; setEventForm(prev => ({...prev, titleEn: value})); autoTranslateField(value, "titleEn", "titleEn", setEventForm, "en"); }} className="block mt-1 w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin focus:ring-2 focus:ring-blue-500" /></label>
                    <label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input lang="ta" type="text" required={!autoTranslateOnSubmit} value={eventForm.titleTa} onChange={e => { const value = e.target.value; setEventForm(prev => ({...prev, titleTa: value})); autoTranslateField(value, "titleTa", "titleTa", setEventForm, "ta"); }} className="block mt-1 w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil focus:ring-2 focus:ring-blue-500" /></label>
                  </div></section>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block text-xs font-bold text-slate-600">Event Date<input type="date" required value={eventForm.date} onChange={e => setEventForm(prev => ({...prev, date:e.target.value}))} className="block w-full mt-1 rounded-md border border-slate-300 p-2 text-sm font-anek-latin" /></label>
                    <label className="block text-xs font-bold text-slate-600">Scheduled Time<input type="text" value={eventForm.time} onChange={e => setEventForm(prev => ({...prev, time:e.target.value}))} placeholder="11:00 AM - 04:00 PM" className="block w-full mt-1 rounded-md border border-slate-300 p-2 text-sm font-anek-latin" /></label>
                  </div>
                  <section className="space-y-2"><h4 className="text-sm font-bold text-[#202020]">Event Venue</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input lang="ml" type="text" required={!autoTranslateOnSubmit} value={eventForm.locationMl} onChange={e => { const value = e.target.value; setEventForm(prev => ({...prev, locationMl: value})); autoTranslateField(value, "locationMl", "locationMl", setEventForm, "ml"); }} className="block mt-1 w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam focus:ring-2 focus:ring-blue-500" /></label>
                    <label className="block min-w-0 text-xs font-bold text-slate-600">English<input lang="en" type="text" required={!autoTranslateOnSubmit} value={eventForm.locationEn} onChange={e => { const value = e.target.value; setEventForm(prev => ({...prev, locationEn: value})); autoTranslateField(value, "locationEn", "locationEn", setEventForm, "en"); }} className="block mt-1 w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin focus:ring-2 focus:ring-blue-500" /></label>
                    <label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input lang="ta" type="text" required={!autoTranslateOnSubmit} value={eventForm.locationTa} onChange={e => { const value = e.target.value; setEventForm(prev => ({...prev, locationTa: value})); autoTranslateField(value, "locationTa", "locationTa", setEventForm, "ta"); }} className="block mt-1 w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil focus:ring-2 focus:ring-blue-500" /></label>
                  </div></section>
                  <section className="space-y-2"><h4 className="text-sm font-bold text-[#202020]">Event Description</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<textarea lang="ml" rows={4} required={false} value={eventForm.descriptionMl} onChange={e => { const value = e.target.value; setEventForm(prev => ({...prev, descriptionMl: value})); autoTranslateField(value, "descriptionMl", "descriptionMl", setEventForm, "ml"); }} className="block mt-1 w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam focus:ring-2 focus:ring-blue-500" ></textarea></label>
                    <label className="block min-w-0 text-xs font-bold text-slate-600">English<textarea lang="en" rows={4} required={false} value={eventForm.descriptionEn} onChange={e => { const value = e.target.value; setEventForm(prev => ({...prev, descriptionEn: value})); autoTranslateField(value, "descriptionEn", "descriptionEn", setEventForm, "en"); }} className="block mt-1 w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin focus:ring-2 focus:ring-blue-500" ></textarea></label>
                    <label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<textarea lang="ta" rows={4} required={false} value={eventForm.descriptionTa} onChange={e => { const value = e.target.value; setEventForm(prev => ({...prev, descriptionTa: value})); autoTranslateField(value, "descriptionTa", "descriptionTa", setEventForm, "ta"); }} className="block mt-1 w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil focus:ring-2 focus:ring-blue-500" ></textarea></label>
                  </div></section>
                  <button type="submit" className="w-full rounded-md bg-[#3a3a3a] px-4 py-3 font-bold text-white hover:bg-[#282828]">Schedule Live Event</button>
                </form>
              </div>

              {/* Event grid list */}
              <div className="bg-white rounded-lg p-6 border shadow-xs space-y-4">
                <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-2 flex items-center gap-1.5">
                  <Calendar className="w-5 h-5 text-[#3a3a3a]" /> Active scheduled calendar events ({eventsList.length})
                </h3>
                <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-2">
                  {dateFolders<EventItem>(eventsList, record => record.date, (ev) => (
                    <div key={ev.id} className="p-3 border rounded-xl bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <span className="text-[9px] font-mono font-bold bg-amber-100 text-slate-800 px-1.5 py-0.5 rounded">
                          {ev.date}
                        </span>
                        <h4 className="font-bold text-slate-800 pt-0.5">{ev.titleEn}</h4>
                        <p className="text-[10px] text-gray-500 font-semibold font-anek-malayalam">{ev.titleMl}</p>
                      </div>
                      <button type="button" onClick={()=>{setCardSourceId("event-"+ev.id);setLegacyCardStudio(false);setActiveTab("card-generator");}} className="inline-flex items-center gap-1 rounded bg-[#202020] px-2 py-1.5 font-bold text-white" title="Design event card" aria-label="Design event card"><ImageIcon className="h-3.5 w-3.5"/> Card</button><button type="button" onClick={() => handleStartEditEvent(ev)} title="Edit event" aria-label="Edit event" className="rounded bg-blue-700 px-2 py-1.5 text-xs font-bold text-white hover:bg-blue-800">Edit</button>
                      <button onClick={() => handleDeleteEvent(ev.id)}
                        className="p-1.5 bg-red-800 text-white rounded hover:bg-red-650 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ==================== 4. EXPLORE ATTAPPADI TAB ==================== */}
        {activeTab === "explore" && (
          <div className="space-y-6 animate-fade-in text-xs">
            
            {/* Explore sub tabs navigator */}
            <div className="flex border-b border-gray-200">
              {[
                { id: "destinations", label: "📍 Tourist Destinations" },
                { id: "cultures", label: "🍲 Culture & Food" },
                { id: "stays", label: "🏡 Nature Stays" },
                { id: "travelogues", label: "✍️ Stories" },
                { id: "photos", label: "📸 Photos Hub" }
              ].map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => setExploreSubTab(sub.id as any)}
                  className={`px-4 py-2 border-b-2 font-bold cursor-pointer text-xs ${
                    exploreSubTab === sub.id 
                      ? "border-[#282828] text-[#282828]"
                      : "border-transparent text-gray-400 hover:text-gray-700"
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {/* Sub-tab 1: DESTINATIONS */}
            {exploreSubTab === "destinations" && (
              <div className="grid grid-cols-1 lg:grid-cols-1 md:grid-cols-3 gap-8">
                <form onSubmit={handleCreateDestination} className="bg-white p-6 border rounded-lg shadow-xs space-y-3.5"><div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-100 bg-blue-50/60 p-3"><label className="flex items-center gap-2 text-xs font-bold text-[#202020]"><input type="checkbox" checked={autoTranslateOnSubmit} onChange={e=>setAutoTranslateOnSubmit(e.target.checked)} /> Auto Translate · Malayalam / English / Tamil</label><button type="button" disabled={isTranslatingForm} onClick={()=>void performAutoTranslationForForm(destForm, setDestForm, [], true)} className="rounded-md border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold text-[#202020] hover:bg-blue-100 disabled:opacity-50">{isTranslatingForm ? "Translating…" : "↻ Translate Now"}</button><span className="text-xs text-slate-500">{isTranslatingForm ? "Translating…" : "Fill missing translations automatically"}</span></div>
                  



                  <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-1.5 flex items-center gap-1.1">
                    <PlusCircle className="w-4 h-4 text-[#3a3a3a]" /> {editingType === "destinations" ? "Edit Tourist Destination" : "Add Tourist Destination"}
                  </h3>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Destination Name</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input lang="ml" type="text" value={destForm.nameMl} onChange={e => { const value=e.target.value; setDestForm(prev=>({...prev,nameMl:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"nameMl","nameMl",setDestForm,"ml"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">English<input lang="en" type="text" value={destForm.nameEn} onChange={e => { const value=e.target.value; setDestForm(prev=>({...prev,nameEn:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"nameEn","nameEn",setDestForm,"en"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input lang="ta" type="text" value={destForm.nameTa} onChange={e => { const value=e.target.value; setDestForm(prev=>({...prev,nameTa:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"nameTa","nameTa",setDestForm,"ta"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /> </label></div></section>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Location</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input lang="ml" type="text" value={destForm.locationMl} onChange={e => { const value=e.target.value; setDestForm(prev=>({...prev,locationMl:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"locationMl","locationMl",setDestForm,"ml"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">English<input lang="en" type="text" value={destForm.locationEn} onChange={e => { const value=e.target.value; setDestForm(prev=>({...prev,locationEn:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"locationEn","locationEn",setDestForm,"en"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input lang="ta" type="text" value={destForm.locationTa} onChange={e => { const value=e.target.value; setDestForm(prev=>({...prev,locationTa:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"locationTa","locationTa",setDestForm,"ta"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /> </label></div></section>
                  <section className="space-y-3 rounded-lg border border-blue-100 bg-blue-50/40 p-3">
                    <label className="block text-sm font-bold text-[#202020]">Booking URL (optional)
                      <input type="url" placeholder="https://property-website.com/book" value={destForm.bookingUrl} onChange={e=>setDestForm(prev=>({...prev,bookingUrl:e.target.value}))} className="mt-1 w-full rounded-md border border-slate-300 bg-white p-2 text-sm" />
                    </label>
                    <label className="block text-sm font-bold text-[#202020]">Contact mobile number (optional)
                      <input type="tel" placeholder="+919876543210" value={destForm.contactPhone} onChange={e=>setDestForm(prev=>({...prev,contactPhone:e.target.value}))} className="mt-1 w-full rounded-md border border-slate-300 bg-white p-2 text-sm" />
                    </label>
                    <p className="text-xs text-slate-500">The contact button calls this number. Booking opens the external URL in a new tab. Each button appears only when its field is filled.</p>
                  </section>
<section className="space-y-3 rounded-xl border border-[#dce4d7] bg-[#f0f5ec] p-4">
 <h4 className="font-bold text-sm text-[#202020]">Explore visitor information</h4>
 <label className="block text-xs font-bold">Load researched destination draft<select className="block w-full rounded-md border bg-white p-2 mt-1 text-sm" value="" onChange={e=>loadGuideDraft(e.target.value)}><option value="">Choose a draft</option>{guidePlaces.map(g=><option key={g.id} value={g.guideKey}>{g.nameEn}</option>)}</select></label>
 <p className="text-xs text-slate-600">Review the real location, permitted access and photo rights before publishing. Leave unknown details blank; never guess a map pin.</p>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <label className="text-xs font-bold">Category<select className="block w-full rounded-md border bg-white p-2 mt-1" value={destMeta.category} onChange={e=>setDestMeta(p=>({...p,category:e.target.value}))}><option value="">Automatic</option>{["Nature","Viewpoints","Rivers","Heritage","Scenic drives","Other"].map(v=><option key={v}>{v}</option>)}</select></label>
 <label className="text-xs font-bold">Access<select className="block w-full rounded-md border bg-white p-2 mt-1" value={destMeta.accessStatus} onChange={e=>setDestMeta(p=>({...p,accessStatus:e.target.value}))}><option value="check">Check locally</option><option value="public">Public access</option><option value="permit">Permit required</option><option value="view-only">View only</option><option value="restricted">Restricted / not a tourist access point</option></select></label>
 {([["aliases","Search aliases"],["photoCredit","Photo creator and licence"],["photoSource","Photo source URL"],["photoLicense","Photo licence URL"],["guideSource","Visitor information / pin source URL"],["reviewedOn","Date reviewed (YYYY-MM-DD)"],["visitHours","Verified opening hours"],["entryFee","Verified fees"],["visitDuration","Expected visit duration"],["facilities","Verified visitor facilities"],["latitude","Verified public entry latitude"],["longitude","Verified public entry longitude"]] as const).map(([key,label])=><label className="text-xs font-bold" key={key}>{label}<input className="block w-full rounded-md border bg-white p-2 mt-1" value={destMeta[key]} onChange={e=>setDestMeta(p=>({...p,[key]:e.target.value}))}/></label>)}
 </div><label className="flex gap-2 items-center text-xs font-bold"><input type="checkbox" checked={destMeta.locationVerified} onChange={e=>setDestMeta(p=>({...p,locationVerified:e.target.checked}))}/> Confirmed public access point (not a viewpoint photographed from elsewhere)</label></section>
                  {/* Photo selection targeting local files or links */}
                  <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-[#282828] uppercase tracking-wider flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-[#3a3a3a]" /> Cover Photo Selection
                      </label>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDestImgSourceMode("upload")}
                          className={`px-2 py-0.5 text-[9px] font-black rounded transition ${
                            destImgSourceMode === "upload" 
                              ? "bg-[#282828] text-white"
                              : "bg-white text-slate-600 border hover:bg-slate-100"
                          }`}
                        >
                          Upload File
                        </button>
                        <button
                          type="button"
                          onClick={() => setDestImgSourceMode("url")}
                          className={`px-2 py-0.5 text-[9px] font-black rounded transition ${
                            destImgSourceMode === "url" 
                              ? "bg-[#282828] text-white"
                              : "bg-white text-slate-600 border hover:bg-slate-100"
                          }`}
                        >
                          Web URL
                        </button>
                      </div>
                    </div>

                    {destImgSourceMode === "upload" ? (
                      <div 
                        className={`border-2 border-dashed rounded-lg p-3.5 flex flex-col items-center justify-center transition ${
                          destDragging ? "border-amber-400 bg-amber-50" : "border-slate-300 bg-white hover:bg-slate-50"
                        }`}
                        onDragOver={(e) => { e.preventDefault(); setDestDragging(true); }}
                        onDragLeave={() => setDestDragging(false)}
                        onDrop={(e) => { e.preventDefault(); setDestDragging(false); const f = e.dataTransfer.files[0]; if (f) handleDestFileProcess(f); }}
                      >
                        <Upload className="w-6 h-6 text-[#3a3a3a] shrink-0 mb-1 animate-bounce" />
                        <p className="text-[10px] font-bold text-slate-700">Drag & Drop photo, or click to upload</p>
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={(e) => { if (e.target.files?.[0]) handleDestFileProcess(e.target.files[0]); }}
                          className="mt-2 text-[10px] w-full max-w-xs block text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[9px] file:font-semibold file:bg-[#282828]/10 file:text-[#282828] hover:file:bg-[#282828]/20 cursor-pointer"
                        />
                      </div>
                    ) : (
                      <div>
                        <input 
                          type="text" 
                          value={destForm.image}
                          onChange={(e) => setDestForm({...destForm, image: e.target.value})}
                          placeholder="https://images.unsplash.com/photo-... absolute link" 
                          className="w-full border rounded p-1.5 focus:ring-1 focus:ring-[#3a3a3a] bg-white text-xs"
                        />
                      </div>
                    )}

                    {destForm.image && (
                      <div className="flex items-center gap-2 bg-white p-1.5 rounded border">
                        <img 
                          src={destForm.image} 
                          alt="Destination thumbnail" 
                          className="w-12 h-9 object-cover rounded border"
                          referrerPolicy="no-referrer"
                        />
                        <div className="space-y-0.5 truncate flex-1 leading-tight">
                          <p className="text-[9px] font-bold text-emerald-800">✓ Destination photo loaded</p>
                          <p className="text-[8px] text-slate-400 truncate">{destForm.image.substring(0, 80)}...</p>
                        </div>
                        <button 
                          type="button" 
                          onClick={() => setDestForm(prev => ({ ...prev, image: "" }))}
                          className="p-1 text-red-500 hover:bg-red-50 rounded"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </div>
                  <section className="space-y-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
                    <h4 className="font-bold text-sm text-[#202020]">Special Instructions (Malayalam / English / Tamil)</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">{(["ml","en","ta"] as const).map(code=>{const field=(`instructions${code[0].toUpperCase()}${code.slice(1)}`) as "instructionsMl"|"instructionsEn"|"instructionsTa";return <label key={code} className="text-xs font-bold">{code==="ml"?"Malayalam":code==="en"?"English":"Tamil"}<textarea lang={code} rows={3} value={destForm[field]} onChange={ev=>setDestForm(prev=>({...prev,[field]:ev.target.value}))} className="mt-1 w-full rounded-lg border p-2 text-sm"/></label>})}</div>
                    <button type="button" disabled={isTranslatingForm} onClick={()=>void performAutoTranslationForForm(destForm,setDestForm,[],true)} className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white">Translate missing text</button>
                  </section>
                  <section className="space-y-2"><h4 className="text-sm font-bold text-[#202020]">Description</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<textarea lang="ml" rows={4} value={destForm.descriptionMl} onChange={e=>{const value=e.target.value;setDestForm(prev=>({...prev,descriptionMl:value}));if(autoTranslateOnSubmit)autoTranslateField(value,"descriptionMl","descriptionMl",setDestForm,"ml");}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 p-2 text-sm font-anek-malayalam" /></label><label className="block min-w-0 text-xs font-bold text-slate-600">English<textarea lang="en" rows={4} value={destForm.descriptionEn} onChange={e=>{const value=e.target.value;setDestForm(prev=>({...prev,descriptionEn:value}));if(autoTranslateOnSubmit)autoTranslateField(value,"descriptionEn","descriptionEn",setDestForm,"en");}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 p-2 text-sm font-anek-latin" /></label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<textarea lang="ta" rows={4} value={destForm.descriptionTa} onChange={e=>{const value=e.target.value;setDestForm(prev=>({...prev,descriptionTa:value}));if(autoTranslateOnSubmit)autoTranslateField(value,"descriptionTa","descriptionTa",setDestForm,"ta");}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 p-2 text-sm font-anek-tamil" /></label></div></section>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Highlights</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<textarea lang="ml" rows={4} value={destForm.highlightsMl} onChange={e => { const value=e.target.value; setDestForm(prev=>({...prev,highlightsMl:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"highlightsMl","highlightsMl",setDestForm,"ml"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" ></textarea> </label><label className="block min-w-0 text-xs font-bold text-slate-600">English<textarea lang="en" rows={4} value={destForm.highlightsEn} onChange={e => { const value=e.target.value; setDestForm(prev=>({...prev,highlightsEn:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"highlightsEn","highlightsEn",setDestForm,"en"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" ></textarea> </label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<textarea lang="ta" rows={4} value={destForm.highlightsTa} onChange={e => { const value=e.target.value; setDestForm(prev=>({...prev,highlightsTa:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"highlightsTa","highlightsTa",setDestForm,"ta"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" ></textarea> </label></div></section>
                  <button type="submit" className="w-full py-2 bg-slate-900 hover:bg-[#282828] text-[#ffe500] font-bold rounded cursor-pointer">Register Destination</button>
                </form>

                <div className="bg-white p-6 border rounded-lg shadow-xs space-y-4">
                  <h3 className="font-serif font-bold text-[#282828] text-sm flex items-center gap-1.5">
                    <Compass className="w-5 h-5 text-[#3a3a3a]" /> Registered places ({destinationsList.length})
                  </h3>
                  <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                    {destinationsList.map((dest) => (
                      <div key={dest.id} className="p-3 border rounded bg-slate-50 flex items-center gap-3">
                        <img src={dest.image} alt={dest.nameEn} className="w-12 h-10 object-cover rounded border bg-slate-200 shrink-0" referrerPolicy="no-referrer" />
                        <div className="flex-1 truncate">
                          <h4 className="font-bold text-slate-800">{dest.nameEn}</h4>
                          <p className="text-[10px] text-slate-400 font-anek-malayalam font-semibold">{dest.nameMl}</p>
                        </div>
                        <button type="button" onClick={() => handleStartEditDestination(dest)} className="rounded bg-blue-700 px-2 py-1.5 text-xs font-bold text-white">Edit</button><button onClick={() => handleDeleteDestination(dest.id)} className="p-1.5 bg-red-800 text-white rounded hover:bg-red-650 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}


            {/* Explore tab modules */}
            
            {/* Sub-tab 2: CULTURE & HERITAGE */}
            {exploreSubTab === "cultures" && (
              <div className="grid grid-cols-1 lg:grid-cols-1 md:grid-cols-3 gap-8">
                <form onSubmit={handleCreateCulture} className="bg-white p-6 border rounded-lg shadow-xs space-y-3.5"><div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-100 bg-blue-50/60 p-3"><label className="flex items-center gap-2 text-xs font-bold text-[#202020]"><input type="checkbox" checked={autoTranslateOnSubmit} onChange={e=>setAutoTranslateOnSubmit(e.target.checked)} /> Auto Translate · Malayalam / English / Tamil</label><button type="button" disabled={isTranslatingForm} onClick={()=>void performAutoTranslationForForm(cultureForm, setCultureForm, [], true)} className="rounded-md border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold text-[#202020] hover:bg-blue-100 disabled:opacity-50">{isTranslatingForm ? "Translating…" : "↻ Translate Now"}</button><span className="text-xs text-slate-500">{isTranslatingForm ? "Translating…" : "Fill missing translations automatically"}</span></div>
                  



                  <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-1.5 flex items-center gap-1.1">
                    <PlusCircle className="w-4 h-4 text-[#3a3a3a]" /> Add Culture / Food Entry
                  </h3>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-0.5">Category Type</label>
                    <select value={cultureForm.type} onChange={e => setCultureForm({...cultureForm, type: e.target.value})} className="w-full border rounded p-1.5 bg-white cursor-pointer">
                      <option value="culture">Tribal Culture, Dance & Heritage</option>
                      <option value="food">Tribal Gastronomy & Forest Food</option>
                    </select>
                  </div>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Title</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<textarea lang="ml" rows={4} value={cultureForm.titleMl} onChange={e => { const value=e.target.value; setCultureForm(prev=>({...prev,titleMl:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"titleMl","titleMl",setCultureForm,"ml"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" ></textarea> </label><label className="block min-w-0 text-xs font-bold text-slate-600">English<textarea lang="en" rows={4} value={cultureForm.titleEn} onChange={e => { const value=e.target.value; setCultureForm(prev=>({...prev,titleEn:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"titleEn","titleEn",setCultureForm,"en"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" ></textarea> </label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<textarea lang="ta" rows={4} value={cultureForm.titleTa} onChange={e => { const value=e.target.value; setCultureForm(prev=>({...prev,titleTa:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"titleTa","titleTa",setCultureForm,"ta"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" ></textarea> </label></div></section>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Subtitle</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<textarea lang="ml" rows={4} value={cultureForm.subtitleMl} onChange={e => { const value=e.target.value; setCultureForm(prev=>({...prev,subtitleMl:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"subtitleMl","subtitleMl",setCultureForm,"ml"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" ></textarea> </label><label className="block min-w-0 text-xs font-bold text-slate-600">English<textarea lang="en" rows={4} value={cultureForm.subtitleEn} onChange={e => { const value=e.target.value; setCultureForm(prev=>({...prev,subtitleEn:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"subtitleEn","subtitleEn",setCultureForm,"en"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" ></textarea> </label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<textarea lang="ta" rows={4} value={cultureForm.subtitleTa} onChange={e => { const value=e.target.value; setCultureForm(prev=>({...prev,subtitleTa:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"subtitleTa","subtitleTa",setCultureForm,"ta"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" ></textarea> </label></div></section>
                  {/* Photo selection targeting local files or links */}
                  <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-[#282828] uppercase tracking-wider flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-[#3a3a3a]" /> Photo Selection
                      </label>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCultureImgSourceMode("upload")}
                          className={`px-2 py-0.5 text-[9px] font-black rounded transition ${
                            cultureImgSourceMode === "upload" 
                              ? "bg-[#282828] text-white"
                              : "bg-white text-slate-600 border hover:bg-slate-100"
                          }`}
                        >
                          Upload File
                        </button>
                        <button
                          type="button"
                          onClick={() => setCultureImgSourceMode("url")}
                          className={`px-2 py-0.5 text-[9px] font-black rounded transition ${
                            cultureImgSourceMode === "url" 
                              ? "bg-[#282828] text-white"
                              : "bg-white text-slate-600 border hover:bg-slate-100"
                          }`}
                        >
                          Web URL
                        </button>
                      </div>
                    </div>

                    {cultureImgSourceMode === "upload" ? (
                      <div 
                        className={`border-2 border-dashed rounded-lg p-3.5 flex flex-col items-center justify-center transition ${
                          cultureDragging ? "border-amber-400 bg-amber-50" : "border-slate-300 bg-white hover:bg-slate-50"
                        }`}
                        onDragOver={(e) => { e.preventDefault(); setCultureDragging(true); }}
                        onDragLeave={() => setCultureDragging(false)}
                        onDrop={(e) => { e.preventDefault(); setCultureDragging(false); const f = e.dataTransfer.files[0]; if (f) handleCultureFileProcess(f); }}
                      >
                        <Upload className="w-6 h-6 text-[#3a3a3a] shrink-0 mb-1 animate-bounce" />
                        <p className="text-[10px] font-bold text-slate-700">Drag & Drop photo, or click to upload</p>
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={(e) => { if (e.target.files?.[0]) handleCultureFileProcess(e.target.files[0]); }}
                          className="mt-2 text-[10px] w-full max-w-xs block text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[9px] file:font-semibold file:bg-[#282828]/10 file:text-[#282828] hover:file:bg-[#282828]/20 cursor-pointer"
                        />
                      </div>
                    ) : (
                      <div>
                        <input 
                          type="text" 
                          value={cultureForm.image}
                          onChange={(e) => setCultureForm({...cultureForm, image: e.target.value})}
                          placeholder="https://images.unsplash.com/photo-... absolute link" 
                          className="w-full border rounded p-1.5 focus:ring-1 focus:ring-[#3a3a3a] bg-white text-xs"
                        />
                      </div>
                    )}

                    {cultureForm.image && (
                      <div className="flex items-center gap-2 bg-white p-1.5 rounded border">
                        <img 
                          src={cultureForm.image} 
                          alt="Culture thumbnail" 
                          className="w-12 h-9 object-cover rounded border"
                          referrerPolicy="no-referrer"
                        />
                        <div className="space-y-0.5 truncate flex-1 leading-tight">
                          <p className="text-[9px] font-bold text-emerald-800">✓ Culture photo loaded</p>
                          <p className="text-[8px] text-slate-400 truncate">{cultureForm.image.substring(0, 80)}...</p>
                        </div>
                        <button 
                          type="button" 
                          onClick={() => setCultureForm(prev => ({ ...prev, image: "" }))}
                          className="p-1 text-red-500 hover:bg-red-50 rounded"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </div>
                  <section className="space-y-2"><h4 className="text-sm font-bold text-[#202020]">Description</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<textarea lang="ml" rows={4} value={cultureForm.descMl} onChange={e=>{const value=e.target.value;setCultureForm(prev=>({...prev,descMl:value}));if(autoTranslateOnSubmit)autoTranslateField(value,"descMl","descMl",setCultureForm,"ml");}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 p-2 text-sm font-anek-malayalam" /></label><label className="block min-w-0 text-xs font-bold text-slate-600">English<textarea lang="en" rows={4} value={cultureForm.descEn} onChange={e=>{const value=e.target.value;setCultureForm(prev=>({...prev,descEn:value}));if(autoTranslateOnSubmit)autoTranslateField(value,"descEn","descEn",setCultureForm,"en");}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 p-2 text-sm font-anek-latin" /></label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<textarea lang="ta" rows={4} value={cultureForm.descTa} onChange={e=>{const value=e.target.value;setCultureForm(prev=>({...prev,descTa:value}));if(autoTranslateOnSubmit)autoTranslateField(value,"descTa","descTa",setCultureForm,"ta");}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 p-2 text-sm font-anek-tamil" /></label></div></section>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Cultural Details</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<textarea lang="ml" rows={4} value={cultureForm.elementMl} onChange={e => { const value=e.target.value; setCultureForm(prev=>({...prev,elementMl:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"elementMl","elementMl",setCultureForm,"ml"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" ></textarea> </label><label className="block min-w-0 text-xs font-bold text-slate-600">English<textarea lang="en" rows={4} value={cultureForm.elementEn} onChange={e => { const value=e.target.value; setCultureForm(prev=>({...prev,elementEn:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"elementEn","elementEn",setCultureForm,"en"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" ></textarea> </label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<textarea lang="ta" rows={4} value={cultureForm.elementTa} onChange={e => { const value=e.target.value; setCultureForm(prev=>({...prev,elementTa:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"elementTa","elementTa",setCultureForm,"ta"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" ></textarea> </label></div></section>
                  <button type="submit" className="w-full py-2 bg-slate-900 text-[#ffe500] font-bold rounded cursor-pointer">Add Culture Segment</button>
                </form>

                <div className="bg-white p-6 border rounded-lg shadow-xs space-y-4">
                  <h3 className="font-serif font-bold text-[#282828] text-sm flex items-center gap-1.5">
                    <UtensilsCrossed className="w-5 h-5 text-[#3a3a3a]" /> Culture segments ({culturesList.length})
                  </h3>
                  <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                    {culturesList.map((cult) => (
                      <div key={cult.id} className="p-3 border rounded bg-slate-50 flex items-center justify-between">
                        <div>
                          <span className="text-[8px] bg-red-100 text-red-800 font-bold px-1 py-0.2 rounded inline-block mb-1 capitalize">{cult.type}</span>
                          <h4 className="font-bold text-slate-800">{cult.titleEn}</h4>
                        </div>
                        <button type="button" onClick={() => handleStartEditCulture(cult)} title="Edit culture" aria-label="Edit culture" className="rounded bg-blue-700 px-2 py-1.5 text-xs font-bold text-white hover:bg-blue-800">Edit</button> <button onClick={() => handleDeleteCulture(cult.id)} className="p-1.5 bg-red-800 text-white rounded hover:bg-red-650 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Sub-tab 3: NATURE STAYS */}
            {exploreSubTab === "stays" && (
              <div className="grid grid-cols-1 lg:grid-cols-1 md:grid-cols-3 gap-8">
                <form onSubmit={handleCreateStay} className="bg-white p-6 border rounded-lg shadow-xs space-y-3.5"><div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-100 bg-blue-50/60 p-3"><label className="flex items-center gap-2 text-xs font-bold text-[#202020]"><input type="checkbox" checked={autoTranslateOnSubmit} onChange={e=>setAutoTranslateOnSubmit(e.target.checked)} /> Auto Translate · Malayalam / English / Tamil</label><button type="button" disabled={isTranslatingForm} onClick={()=>void performAutoTranslationForForm(stayForm, setStayForm, [], true)} className="rounded-md border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold text-[#202020] hover:bg-blue-100 disabled:opacity-50">{isTranslatingForm ? "Translating…" : "↻ Translate Now"}</button><span className="text-xs text-slate-500">{isTranslatingForm ? "Translating…" : "Fill missing translations automatically"}</span></div>
                  




                  <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-1.5 flex items-center gap-1.1">
                    <PlusCircle className="w-4 h-4 text-[#3a3a3a]" /> {editingType === "stays" ? "Edit Eco Lodging stay option" : "Add Eco Lodging stay option"}
                  </h3>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Stay Name</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input lang="ml" type="text" value={stayForm.nameMl} onChange={e => { const value=e.target.value; setStayForm(prev=>({...prev,nameMl:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"nameMl","nameMl",setStayForm,"ml"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">English<input lang="en" type="text" value={stayForm.nameEn} onChange={e => { const value=e.target.value; setStayForm(prev=>({...prev,nameEn:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"nameEn","nameEn",setStayForm,"en"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input lang="ta" type="text" value={stayForm.nameTa} onChange={e => { const value=e.target.value; setStayForm(prev=>({...prev,nameTa:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"nameTa","nameTa",setStayForm,"ta"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /> </label></div></section>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Stay Type</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input lang="ml" type="text" value={stayForm.typeMl} onChange={e => { const value=e.target.value; setStayForm(prev=>({...prev,typeMl:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"typeMl","typeMl",setStayForm,"ml"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">English<input lang="en" type="text" value={stayForm.typeEn} onChange={e => { const value=e.target.value; setStayForm(prev=>({...prev,typeEn:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"typeEn","typeEn",setStayForm,"en"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input lang="ta" type="text" value={stayForm.typeTa} onChange={e => { const value=e.target.value; setStayForm(prev=>({...prev,typeTa:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"typeTa","typeTa",setStayForm,"ta"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /> </label></div></section>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Location</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input lang="ml" type="text" value={stayForm.locationMl} onChange={e => { const value=e.target.value; setStayForm(prev=>({...prev,locationMl:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"locationMl","locationMl",setStayForm,"ml"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">English<input lang="en" type="text" value={stayForm.locationEn} onChange={e => { const value=e.target.value; setStayForm(prev=>({...prev,locationEn:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"locationEn","locationEn",setStayForm,"en"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input lang="ta" type="text" value={stayForm.locationTa} onChange={e => { const value=e.target.value; setStayForm(prev=>({...prev,locationTa:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"locationTa","locationTa",setStayForm,"ta"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /> </label></div></section>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Price Details</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input lang="ml" type="text" value={stayForm.priceMl} onChange={e => { const value=e.target.value; setStayForm(prev=>({...prev,priceMl:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"priceMl","priceMl",setStayForm,"ml"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">English<input lang="en" type="text" value={stayForm.priceEn} onChange={e => { const value=e.target.value; setStayForm(prev=>({...prev,priceEn:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"priceEn","priceEn",setStayForm,"en"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input lang="ta" type="text" value={stayForm.priceTa} onChange={e => { const value=e.target.value; setStayForm(prev=>({...prev,priceTa:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"priceTa","priceTa",setStayForm,"ta"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /> </label></div></section>
                  <section className="space-y-3 rounded-lg border border-blue-100 bg-blue-50/40 p-3">
                    <label className="block text-sm font-bold text-[#202020]">Booking URL (optional)
                      <input type="url" placeholder="https://property-website.com/book" value={stayForm.bookingUrl} onChange={e=>setStayForm(prev=>({...prev,bookingUrl:e.target.value}))} className="mt-1 w-full rounded-md border border-slate-300 bg-white p-2 text-sm" />
                    </label>
                    <label className="block text-sm font-bold text-[#202020]">Contact mobile number (optional)
                      <input type="tel" placeholder="+919876543210" value={stayForm.contactPhone} onChange={e=>setStayForm(prev=>({...prev,contactPhone:e.target.value}))} className="mt-1 w-full rounded-md border border-slate-300 bg-white p-2 text-sm" />
                    </label>
                    <p className="text-xs text-slate-500">The contact button calls this number. Booking opens the external URL in a new tab. Each button appears only when its field is filled.</p>
                  </section>
                  {/* Photo selection targeting local files or links */}
                  <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-[#282828] uppercase tracking-wider flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-[#3a3a3a]" /> Cover image selection
                      </label>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setStayImgSourceMode("upload")}
                          className={`px-2 py-0.5 text-[9px] font-black rounded transition ${
                            stayImgSourceMode === "upload" 
                              ? "bg-[#282828] text-white"
                              : "bg-white text-slate-600 border hover:bg-slate-100"
                          }`}
                        >
                          Upload File
                        </button>
                        <button
                          type="button"
                          onClick={() => setStayImgSourceMode("url")}
                          className={`px-2 py-0.5 text-[9px] font-black rounded transition ${
                            stayImgSourceMode === "url" 
                              ? "bg-[#282828] text-white"
                              : "bg-white text-slate-600 border hover:bg-slate-100"
                          }`}
                        >
                          Web URL
                        </button>
                      </div>
                    </div>

                    {stayImgSourceMode === "upload" ? (
                      <div 
                        className={`border-2 border-dashed rounded-lg p-3.5 flex flex-col items-center justify-center transition ${
                          stayDragging ? "border-amber-400 bg-amber-50" : "border-slate-300 bg-white hover:bg-slate-50"
                        }`}
                        onDragOver={(e) => { e.preventDefault(); setStayDragging(true); }}
                        onDragLeave={() => setStayDragging(false)}
                        onDrop={(e) => { e.preventDefault(); setStayDragging(false); const f = e.dataTransfer.files[0]; if (f) handleStayFileProcess(f); }}
                      >
                        <Upload className="w-6 h-6 text-[#3a3a3a] shrink-0 mb-1 animate-bounce" />
                        <p className="text-[10px] font-bold text-slate-700">Drag & Drop photo, or click to upload</p>
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={(e) => { if (e.target.files?.[0]) handleStayFileProcess(e.target.files[0]); }}
                          className="mt-2 text-[10px] w-full max-w-xs block text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[9px] file:font-semibold file:bg-[#282828]/10 file:text-[#282828] hover:file:bg-[#282828]/20 cursor-pointer"
                        />
                      </div>
                    ) : (
                      <div>
                        <input 
                          type="text" 
                          value={stayForm.image}
                          onChange={(e) => setStayForm({...stayForm, image: e.target.value})}
                          placeholder="https://images.unsplash.com/photo-... absolute link" 
                          className="w-full border rounded p-1.5 focus:ring-1 focus:ring-[#3a3a3a] bg-white text-xs"
                        />
                      </div>
                    )}

                    {stayForm.image && (
                      <div className="flex items-center gap-2 bg-white p-1.5 rounded border">
                        <img 
                          src={stayForm.image} 
                          alt="Stay thumbnail" 
                          className="w-12 h-9 object-cover rounded border"
                          referrerPolicy="no-referrer"
                        />
                        <div className="space-y-0.5 truncate flex-1 leading-tight">
                          <p className="text-[9px] font-bold text-emerald-800">✓ Stay photo loaded</p>
                          <p className="text-[8px] text-slate-400 truncate">{stayForm.image.substring(0, 80)}...</p>
                        </div>
                        <button 
                          type="button" 
                          onClick={() => setStayForm(prev => ({ ...prev, image: "" }))}
                          className="p-1 text-red-500 hover:bg-red-50 rounded"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </div>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Facilities</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input lang="ml" type="text" value={stayForm.featuresMl} onChange={e => { const value=e.target.value; setStayForm(prev=>({...prev,featuresMl:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"featuresMl","featuresMl",setStayForm,"ml"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">English<input lang="en" type="text" value={stayForm.featuresEn} onChange={e => { const value=e.target.value; setStayForm(prev=>({...prev,featuresEn:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"featuresEn","featuresEn",setStayForm,"en"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input lang="ta" type="text" value={stayForm.featuresTa} onChange={e => { const value=e.target.value; setStayForm(prev=>({...prev,featuresTa:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"featuresTa","featuresTa",setStayForm,"ta"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /> </label></div></section>
                  <button type="submit" className="w-full py-2 bg-slate-900 text-[#ffe500] font-bold rounded cursor-pointer">Register Eco-lodging stay</button>
                </form>

                <div className="bg-white p-6 border rounded-lg shadow-xs space-y-4">
                  <h3 className="font-serif font-bold text-[#282828] text-sm flex items-center gap-1.5">
                    <Hotel className="w-5 h-5 text-[#3a3a3a]" /> Verified nature locations ({staysList.length})
                  </h3>
                  <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                    {staysList.map((stay) => (
                      <div key={stay.id} className="p-3 border rounded bg-slate-50 flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-slate-800">{stay.nameEn}</h4>
                          <span className="text-[9px] text-[#c70000] font-black">{stay.priceEn}</span>
                        </div>
                        <button type="button" onClick={() => handleStartEditStay(stay)} title="Edit stay" aria-label="Edit stay" className="rounded bg-blue-700 px-2 py-1.5 text-xs font-bold text-white hover:bg-blue-800">Edit</button> <button onClick={() => handleDeleteStay(stay.id)} className="p-1.5 bg-red-800 text-white rounded hover:bg-red-650 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Sub-tab 4: TRAVELOGUES */}
            {exploreSubTab === "travelogues" && (
              <div className="grid grid-cols-1 lg:grid-cols-1 md:grid-cols-3 gap-8">
                <form onSubmit={handleCreateTravelogue} className="bg-white p-6 border rounded-lg shadow-xs space-y-3.5"><div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-100 bg-blue-50/60 p-3"><label className="flex items-center gap-2 text-xs font-bold text-[#202020]"><input type="checkbox" checked={autoTranslateOnSubmit} onChange={e=>setAutoTranslateOnSubmit(e.target.checked)} /> Auto Translate · Malayalam / English / Tamil</label><button type="button" disabled={isTranslatingForm} onClick={()=>void performAutoTranslationForForm(travelogueForm, setTravelogueForm, [], true)} className="rounded-md border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold text-[#202020] hover:bg-blue-100 disabled:opacity-50">{isTranslatingForm ? "Translating…" : "↻ Translate Now"}</button><span className="text-xs text-slate-500">{isTranslatingForm ? "Translating…" : "Fill missing translations automatically"}</span></div>
                  
                  
                  
                  
                  <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-1.5 flex items-center gap-1.1">
                    <PlusCircle className="w-4 h-4 text-[#3a3a3a]" /> Publish travel blog story / Column
                  </h3>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Author</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input lang="ml" type="text" value={travelogueForm.authorMl} onChange={e => { const value=e.target.value; setTravelogueForm(prev=>({...prev,authorMl:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"authorMl","authorMl",setTravelogueForm,"ml"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">English<input lang="en" type="text" value={travelogueForm.authorEn} onChange={e => { const value=e.target.value; setTravelogueForm(prev=>({...prev,authorEn:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"authorEn","authorEn",setTravelogueForm,"en"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input lang="ta" type="text" value={travelogueForm.authorTa} onChange={e => { const value=e.target.value; setTravelogueForm(prev=>({...prev,authorTa:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"authorTa","authorTa",setTravelogueForm,"ta"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /> </label></div></section>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Story Title</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input lang="ml" type="text" value={travelogueForm.titleMl} onChange={e => { const value=e.target.value; setTravelogueForm(prev=>({...prev,titleMl:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"titleMl","titleMl",setTravelogueForm,"ml"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">English<input lang="en" type="text" value={travelogueForm.titleEn} onChange={e => { const value=e.target.value; setTravelogueForm(prev=>({...prev,titleEn:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"titleEn","titleEn",setTravelogueForm,"en"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input lang="ta" type="text" value={travelogueForm.titleTa} onChange={e => { const value=e.target.value; setTravelogueForm(prev=>({...prev,titleTa:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"titleTa","titleTa",setTravelogueForm,"ta"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /> </label></div></section>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-0.5">Date of travel</label>
                    <input type="text" value={travelogueForm.date} onChange={e => setTravelogueForm({...travelogueForm, date: e.target.value})} className="w-full border rounded p-1.5" placeholder="June 2026" />
                  </div>
                  <section className="space-y-2"><h4 className="text-sm font-bold text-[#202020]">Story Summary</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<textarea lang="ml" rows={4} value={travelogueForm.snippetMl} onChange={e=>{const value=e.target.value;setTravelogueForm(prev=>({...prev,snippetMl:value}));if(autoTranslateOnSubmit)autoTranslateField(value,"snippetMl","snippetMl",setTravelogueForm,"ml");}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 p-2 text-sm font-anek-malayalam" /></label><label className="block min-w-0 text-xs font-bold text-slate-600">English<textarea lang="en" rows={4} value={travelogueForm.snippetEn} onChange={e=>{const value=e.target.value;setTravelogueForm(prev=>({...prev,snippetEn:value}));if(autoTranslateOnSubmit)autoTranslateField(value,"snippetEn","snippetEn",setTravelogueForm,"en");}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 p-2 text-sm font-anek-latin" /></label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<textarea lang="ta" rows={4} value={travelogueForm.snippetTa} onChange={e=>{const value=e.target.value;setTravelogueForm(prev=>({...prev,snippetTa:value}));if(autoTranslateOnSubmit)autoTranslateField(value,"snippetTa","snippetTa",setTravelogueForm,"ta");}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 p-2 text-sm font-anek-tamil" /></label></div></section>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Reading Time</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input lang="ml" type="text" value={travelogueForm.readTimeMl} onChange={e => { const value=e.target.value; setTravelogueForm(prev=>({...prev,readTimeMl:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"readTimeMl","readTimeMl",setTravelogueForm,"ml"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">English<input lang="en" type="text" value={travelogueForm.readTimeEn} onChange={e => { const value=e.target.value; setTravelogueForm(prev=>({...prev,readTimeEn:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"readTimeEn","readTimeEn",setTravelogueForm,"en"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input lang="ta" type="text" value={travelogueForm.readTimeTa} onChange={e => { const value=e.target.value; setTravelogueForm(prev=>({...prev,readTimeTa:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"readTimeTa","readTimeTa",setTravelogueForm,"ta"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /> </label></div></section>
                  <button type="submit" className="w-full py-2 bg-slate-900 text-[#ffe500] font-bold rounded cursor-pointer">Register story</button>
                </form>

                <div className="bg-white p-6 border rounded-lg shadow-xs space-y-4">
                  <h3 className="font-serif font-bold text-[#282828] text-sm flex items-center gap-1.5">
                    <BookOpen className="w-5 h-5 text-[#3a3a3a]" /> Travelogues ({traveloguesList.length})
                  </h3>
                  <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                    {dateFolders<TravelogueItem>(traveloguesList, record => record.date, (tr) => (
                      <div key={tr.id} className="p-3 border rounded bg-slate-50 flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-slate-800">{tr.titleEn}</h4>
                          <span className="text-[9px] text-gray-400">By {tr.authorEn}</span>
                        </div>
                        <button type="button" onClick={() => handleStartEditTravelogue(tr)} title="Edit travelogue" aria-label="Edit travelogue" className="rounded bg-blue-700 px-2 py-1.5 text-xs font-bold text-white hover:bg-blue-800">Edit</button> <button onClick={() => handleDeleteTravelogue(tr.id)} className="p-1.5 bg-red-800 text-white rounded hover:bg-red-650 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Sub-tab 5: PHOTO GALLERY */}
            {exploreSubTab === "photos" && (
              <div className="grid grid-cols-1 lg:grid-cols-1 md:grid-cols-3 gap-8">
                <form onSubmit={handleCreatePhoto} className="bg-white p-6 border rounded-lg shadow-xs space-y-3.5"><div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-100 bg-blue-50/60 p-3"><label className="flex items-center gap-2 text-xs font-bold text-[#202020]"><input type="checkbox" checked={autoTranslateOnSubmit} onChange={e=>setAutoTranslateOnSubmit(e.target.checked)} /> Auto Translate · Malayalam / English / Tamil</label><button type="button" disabled={isTranslatingForm} onClick={()=>void performAutoTranslationForForm(photoForm, setPhotoForm, [], true)} className="rounded-md border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold text-[#202020] hover:bg-blue-100 disabled:opacity-50">{isTranslatingForm ? "Translating…" : "↻ Translate Now"}</button><span className="text-xs text-slate-500">{isTranslatingForm ? "Translating…" : "Fill missing translations automatically"}</span></div>
                  
                  
                  <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-1.5 flex items-center gap-1.1">
                    <PlusCircle className="w-4 h-4 text-[#3a3a3a]" /> Register/Add Photo to Hub Frame
                  </h3>
                  {/* Photo selection targeting local files or links */}
                  <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-[#282828] uppercase tracking-wider flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-[#3a3a3a]" /> Photo Selection
                      </label>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPhotoImgSourceMode("upload")}
                          className={`px-2 py-0.5 text-[9px] font-black rounded transition ${
                            photoImgSourceMode === "upload" 
                              ? "bg-[#282828] text-white"
                              : "bg-white text-slate-600 border hover:bg-slate-100"
                          }`}
                        >
                          Upload File
                        </button>
                        <button
                          type="button"
                          onClick={() => setPhotoImgSourceMode("url")}
                          className={`px-2 py-0.5 text-[9px] font-black rounded transition ${
                            photoImgSourceMode === "url" 
                              ? "bg-[#282828] text-white"
                              : "bg-white text-slate-600 border hover:bg-slate-100"
                          }`}
                        >
                          Web URL
                        </button>
                      </div>
                    </div>

                    {photoImgSourceMode === "upload" ? (
                      <div 
                        className={`border-2 border-dashed rounded-lg p-3.5 flex flex-col items-center justify-center transition ${
                          photoDragging ? "border-amber-400 bg-amber-50" : "border-slate-300 bg-white hover:bg-slate-50"
                        }`}
                        onDragOver={(e) => { e.preventDefault(); setPhotoDragging(true); }}
                        onDragLeave={() => setPhotoDragging(false)}
                        onDrop={(e) => { e.preventDefault(); setPhotoDragging(false); const f = e.dataTransfer.files[0]; if (f) handlePhotoHubFileProcess(f); }}
                      >
                        <Upload className="w-6 h-6 text-[#3a3a3a] shrink-0 mb-1 animate-bounce" />
                        <p className="text-[10px] font-bold text-slate-700">Drag & Drop photo, or click to upload</p>
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={(e) => { if (e.target.files?.[0]) handlePhotoHubFileProcess(e.target.files[0]); }}
                          className="mt-2 text-[10px] w-full max-w-xs block text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[9px] file:font-semibold file:bg-[#282828]/10 file:text-[#282828] hover:file:bg-[#282828]/20 cursor-pointer"
                        />
                      </div>
                    ) : (
                      <div>
                        <input 
                          type="text" 
                          required={!photoForm.url}
                          value={photoForm.url} 
                          onChange={e => setPhotoForm({...photoForm, url: e.target.value})} 
                          placeholder="https://images.unsplash.com/photo-... absolute link" 
                          className="w-full border rounded p-1.5 focus:ring-1 focus:ring-[#3a3a3a] bg-white text-xs"
                        />
                      </div>
                    )}

                    {photoForm.url && (
                      <div className="flex items-center gap-2 bg-white p-1.5 rounded border">
                        <img 
                          src={photoForm.url} 
                          alt="Hub preview" 
                          className="w-12 h-9 object-cover rounded border"
                          referrerPolicy="no-referrer"
                        />
                        <div className="space-y-0.5 truncate flex-1 leading-tight">
                          <p className="text-[9px] font-bold text-emerald-800">✓ Frame photo loaded</p>
                          <p className="text-[8px] text-slate-400 truncate">{photoForm.url.substring(0, 80)}...</p>
                        </div>
                        <button 
                          type="button" 
                          onClick={() => setPhotoForm(prev => ({ ...prev, url: "" }))}
                          className="p-1 text-red-500 hover:bg-red-50 rounded"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </div>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Photo Title</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input lang="ml" type="text" value={photoForm.titleMl} onChange={e => { const value=e.target.value; setPhotoForm(prev=>({...prev,titleMl:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"titleMl","titleMl",setPhotoForm,"ml"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">English<input lang="en" type="text" value={photoForm.titleEn} onChange={e => { const value=e.target.value; setPhotoForm(prev=>({...prev,titleEn:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"titleEn","titleEn",setPhotoForm,"en"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /> </label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input lang="ta" type="text" value={photoForm.titleTa} onChange={e => { const value=e.target.value; setPhotoForm(prev=>({...prev,titleTa:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"titleTa","titleTa",setPhotoForm,"ta"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /> </label></div></section>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Description</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<textarea lang="ml" rows={4} value={photoForm.descMl} onChange={e => { const value=e.target.value; setPhotoForm(prev=>({...prev,descMl:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"descMl","descMl",setPhotoForm,"ml"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" ></textarea> </label><label className="block min-w-0 text-xs font-bold text-slate-600">English<textarea lang="en" rows={4} value={photoForm.descEn} onChange={e => { const value=e.target.value; setPhotoForm(prev=>({...prev,descEn:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"descEn","descEn",setPhotoForm,"en"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" ></textarea> </label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<textarea lang="ta" rows={4} value={photoForm.descTa} onChange={e => { const value=e.target.value; setPhotoForm(prev=>({...prev,descTa:value})); if(autoTranslateOnSubmit) autoTranslateField(value,"descTa","descTa",setPhotoForm,"ta"); }} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" ></textarea> </label></div></section>
                  <button type="submit" className="w-full py-2 bg-slate-900 text-[#ffe500] font-bold rounded cursor-pointer">Register Frame</button>
                </form>

                <div className="bg-white p-6 border rounded-lg shadow-xs space-y-4">
                  <h3 className="font-serif font-bold text-[#282828] text-sm flex items-center gap-1.5">
                    <ImageIcon className="w-5 h-5 text-[#3a3a3a]" /> Live frame captures ({photosList.length})
                  </h3>
                  <div className="grid grid-cols-3 gap-2.5 max-h-[500px] overflow-y-auto pr-2">
                    {photosList.map((ph) => (
                      <div key={ph.id} className="relative aspect-square rounded border overflow-hidden group bg-slate-100">
                        <img src={ph.url} alt={ph.titleEn} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <button type="button" onClick={() => handleStartEditPhoto(ph)} title="Edit photo" aria-label="Edit photo" className="absolute bottom-1 left-1 rounded bg-blue-700 px-2 py-1.5 text-xs font-bold text-white hover:bg-blue-800">Edit</button> <button onClick={() => handleDeletePhoto(ph.id)} className="absolute bottom-1 right-1 p-1 bg-red-800 text-white hover:bg-red-650 rounded shadow cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== 5. BUS TIME TABLE CMS ==================== */}
        {activeTab === "buses" && (
          <div className="space-y-5 animate-fade-in text-sm">
            <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#242424] to-[#3a3a3a] p-5 text-white shadow-sm">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-200">Transport administration</p>
              <h2 className="mt-1 text-2xl font-black tracking-tight">Bus Timings & Route Management</h2>
              <p className="mt-1 text-sm text-blue-100">Manage route paths, bus schedules and the public transit map in one organized workspace.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => { setBusAdminView("tourism"); fetchExploreDestinations(); }} className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white px-3 py-2 text-xs font-bold text-[#242424] hover:bg-blue-50"><Compass className="h-4 w-4" /> Link Explore Destinations to Bus Stops</button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2"><span className="rounded-lg bg-white/15 px-3 py-2 font-semibold">{routesList.length} Routes</span><span className="rounded-lg bg-white/15 px-3 py-2 font-semibold">{busRoutesList.length} Bus schedules</span></div>
            </div>
            <section className="rounded-2xl border border-blue-200 bg-blue-50/70 p-5 space-y-4">
              <div className="flex items-center gap-2 text-[#303030]"><Info className="h-5 w-5" /><h3 className="text-lg font-black font-anek-english">BUS INFORMATION TICKER</h3></div>
              <p className="text-xs text-slate-600">Publish blue scrolling notices on the public Bus Timings page. Enter text in Malayalam, English or Tamil; translate automatically or edit each language manually. Nothing appears until published.</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(["ml","en","ta"] as const).map(code => {
                  const field = ("content" + code[0].toUpperCase() + code.slice(1)) as "contentMl" | "contentEn" | "contentTa";
                  return <label key={code} className="block text-xs font-bold text-slate-700">{code === "ml" ? "Malayalam" : code === "en" ? "English" : "Tamil"}
                    <textarea lang={code} value={busInfoForm[field]} maxLength={1200} rows={3} onChange={e => setBusInfoForm(prev => ({ ...prev, [field]: e.target.value }))} className={`mt-1 w-full rounded-lg border border-blue-200 bg-white p-3 text-sm ${code === "ml" ? "font-anek-malayalam" : code === "ta" ? "font-anek-tamil" : "font-anek-latin"}`} />
                    <button type="button" disabled={busInfoBusy} onClick={() => translateBusInfo(code)} className="mt-1 rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-xs text-blue-800 disabled:opacity-50">Translate from {code === "ml" ? "Malayalam" : code === "en" ? "English" : "Tamil"}</button>
                  </label>;
                })}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={busInfoForm.active} onChange={e => setBusInfoForm(prev => ({ ...prev, active: e.target.checked }))} /> Active / visible</label>
                <button type="button" disabled={busInfoBusy} onClick={saveBusInfo} className="rounded-lg bg-[#303030] px-5 py-2.5 font-bold text-white disabled:opacity-50">{busInfoBusy ? "Working…" : busInfoEditId ? "Update information" : "Publish information"}</button>
                {busInfoEditId && <button type="button" onClick={() => { setBusInfoEditId(null); setBusInfoForm({ contentMl:"",contentEn:"",contentTa:"",active:true }); }} className="text-sm text-slate-600 underline">Cancel editing</button>}
              </div>
              {busInfoItems.map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-100 bg-white p-3">
                <div className="min-w-0 flex-1"><span className="text-xs font-bold text-blue-800">{item.active === false ? "Hidden" : "Published"}</span><p className="text-sm break-words">{item.contentEn}</p></div>
                <div className="flex gap-2"><button type="button" onClick={() => { setBusInfoEditId(item.id); setBusInfoForm({ contentMl:item.contentMl,contentEn:item.contentEn,contentTa:item.contentTa,active:item.active !== false }); }} className="rounded border px-3 py-1.5 text-xs font-bold">Edit</button>
                <button type="button" onClick={async () => { if (!window.confirm("Delete this bus information?")) return; const response = await adminFetch("/api/admin/bus-information/" + encodeURIComponent(item.id), { method:"DELETE" }); if (response.ok) refreshBusInfo(); else alert("Delete failed"); }} className="rounded border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700">Delete</button></div>
              </div>)}
            </section>
            <div className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white p-2 sm:grid-cols-4">
              {([{id:"timetables",label:"Bus Timetables",icon:Bus},{id:"routes",label:"Route Registry",icon:Compass},{id:"map",label:"Transit Map",icon:MapPin},{id:"tourism",label:"Tourist Destinations",icon:Compass}] as const).map(tab => <button key={tab.id} type="button" onClick={() => setBusAdminView(tab.id)} className={`flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-extrabold transition ${busAdminView === tab.id ? "bg-[#242424] text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"}`}><tab.icon className="h-4 w-4"/>{tab.label}</button>)}
            </div>
            
            {busAdminView === "routes" && (<>
            {/* ====== SUB MODULE 1: INDEPENDENT ROUTE REGISTRY ====== */}
            <div className="bg-slate-50 rounded-xl p-6 border border-slate-200 shadow-xs space-y-4">
              <div className="border-b pb-3">
                <h3 className="font-serif font-bold text-[#282828] text-sm flex items-center gap-2">
                  <Compass className="w-5 h-5 text-[#3a3a3a]" />
                  1. Independent Route Registry
                </h3>
                <p className="text-[10px] text-slate-500 mt-1">
                  Define standard route lines first. These registered paths will then be selectable when adding individual bus schedules.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Create Route Form */}
                <form onSubmit={handleCreateRoute} className="lg:col-span-5 bg-white p-4 rounded-lg border shadow-xs space-y-4">
                  <h4 className="font-bold text-[#282828] text-sm border-b pb-2">New Route Generator</h4>
                  <label className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#202020]"><input type="checkbox" checked={autoTranslateOnSubmit} onChange={e=>setAutoTranslateOnSubmit(e.target.checked)} /> Auto Translate · Malayalam / English / Tamil</label><button type="button" disabled={isTranslatingForm} onClick={()=>void performAutoTranslationForForm(routeForm, setRouteForm, [], true)} className="rounded-md border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold text-[#202020] hover:bg-blue-100 disabled:opacity-50">{isTranslatingForm ? "Translating…" : "↻ Translate Now"}</button>
                  <p className="text-xs text-slate-500">{isTranslatingForm ? "Translating…" : "Enter a route in any language; missing translations will be filled on registration."}</p>
                  <div className="grid grid-cols-1 gap-3">
                    <label className="block text-xs font-bold text-slate-600">Malayalam<input lang="ml" type="text" value={routeForm.routeMl} placeholder="കോയമ്പത്തൂർ - ആനക്കട്ടി - അഗളി" onChange={e=>{const value=e.target.value;setRouteForm(prev=>({...prev,routeMl:value}));if(autoTranslateOnSubmit)autoTranslateField(value,"routeMl","routeMl",setRouteForm,"ml");}} className="mt-1 w-full min-w-0 rounded-md border border-slate-300 p-2 text-sm font-anek-malayalam" /></label>
                    <label className="block text-xs font-bold text-slate-600">English<input lang="en" type="text" value={routeForm.routeEn} placeholder="Coimbatore - Anaikatty - Agali" onChange={e=>{const value=e.target.value;setRouteForm(prev=>({...prev,routeEn:value}));if(autoTranslateOnSubmit)autoTranslateField(value,"routeEn","routeEn",setRouteForm,"en");}} className="mt-1 w-full min-w-0 rounded-md border border-slate-300 p-2 text-sm font-anek-latin" /></label>
                    <label className="block text-xs font-bold text-slate-600">Tamil<input lang="ta" type="text" value={routeForm.routeTa} placeholder="கோயம்புத்தூர் - ஆனைகட்டி - அகளி" onChange={e=>{const value=e.target.value;setRouteForm(prev=>({...prev,routeTa:value}));if(autoTranslateOnSubmit)autoTranslateField(value,"routeTa","routeTa",setRouteForm,"ta");}} className="mt-1 w-full min-w-0 rounded-md border border-slate-300 p-2 text-sm font-anek-tamil" /></label>
                  </div><button type="submit" className="w-full rounded-md bg-[#3a3a3a] py-2.5 font-bold text-white hover:bg-[#202020]">Register New Route</button>
                </form>

                {/* List of Registered Routes */}
                <div className="lg:col-span-7 bg-white p-4 rounded-lg border shadow-xs space-y-3">
                  <span className="font-bold text-slate-500 text-[10.5px] uppercase block pb-1 border-b">Currently Registered Route Paths ({routesList.length})</span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[560px] overflow-y-auto pr-1">
                    {routesList.map((routeItem) => (
                      <div key={routeItem.id} className="p-2 border rounded bg-slate-50 hover:bg-slate-100/50 transition flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-slate-800 font-anek-malayalam truncate">{routeItem.routeMl}</p>
                          <p lang="en" className="text-xs text-slate-600 font-anek-latin truncate">{routeItem.routeEn}</p><p lang="ta" className="text-xs text-slate-600 font-anek-tamil truncate">{routeItem.routeTa || "Tamil translation pending"}</p>
                        </div>
                        <button 
                          type="button" 
                          onClick={() => handleDeleteRoute(routeItem.id)} 
                          aria-label={`Delete route: ${routeItem.routeEn}`}
                          title="Delete route"
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100 shrink-0 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    ))}
                    {routesList.length === 0 && (
                      <div className="col-span-2 text-center py-6 text-slate-400">No registered routes. Populate above.</div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            </>)}
            {/* ====== SUB MODULE 2: INDIVIDUAL BUS TIMETABLE REGISTRY ====== */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              
              {busAdminView === "timetables" && (<>
                <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                  <h3 className="font-black text-sm">Anaikkatti (TN) service migration</h3>
                  <p className="text-xs text-slate-600">Move existing direct Coimbatore town services in both directions to the registered Tamil Nadu stop. Preview the count before saving; already moved and through services are excluded.</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={townMoveBusy} onClick={moveAnaikkattiTownServices} className="rounded-lg bg-[#303030] text-white px-3 py-2 font-bold disabled:opacity-50">{townMoveBusy?"Working…":"Preview & move direct services"}</button>
                    <button type="button" onClick={()=>setBusMapRevision(prev=>prev+1)} className="rounded-lg border px-3 py-2 font-bold">Refresh registered stops</button>
                  </div>
                  {townMoveStatus&&<p className="text-xs font-semibold break-words" role="status">{townMoveStatus}</p>}
                </section>
              <div className="lg:col-span-2"><React.Suspense fallback={<p className="text-xs text-slate-500">Loading timetable drafts…</p>}><SuppliedBusTimetables refresh={()=>{fetchRoutes();fetchBusRoutes();}} /></React.Suspense></div>
              {/* Bus Form block */}
              <div className="bg-white rounded-lg p-6 border shadow-xs space-y-4">
                <div className="border-b pb-2">
                  <h3 className="font-serif font-bold text-[#282828] text-sm flex items-center gap-1.5">
                    <Bus className="w-5 h-5 text-[#3a3a3a]" /> 2. Register Bus Route Transit Schedule
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Select a pre-registered route path and supply authority, timing points & other frequencies.</p>
                </div>

                {busEditorNotice && <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-bold text-blue-900">{busEditorNotice}</div>}
                <form onSubmit={handleCreateBusRoute} className="space-y-3">
                  <div className="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-xs text-[#282828]">Start by choosing a registered route. Complete the service details below in Malayalam, English and Tamil. Required translations are checked before publishing.</div>
                  {/* ROUTE SELECT FROM REGISTRY */}
                  <div className="bg-blue-50/50 p-3 rounded-lg border border-blue-100/50 space-y-2">
                    <div>
                      <label className="block text-[#282828] font-bold mb-1">Select Registered Route (രജിസ്റ്റർ ചെയ്ത റൂട്ട് തെരഞ്ഞെടുക്കുക) *</label>
                      <select 
                        required
                        value={routesList.find(r => r.routeEn === busForm.routeEn)?.id || ""}
                        onChange={e => {
                          const selected = routesList.find(r => r.id === e.target.value);
                          if (selected) {
                            setBusForm(normalizeTownTnstcClass({
                              ...busForm,
                              routeEn: selected.routeEn,
                              routeMl: selected.routeMl,
                              routeTa: selected.routeTa || ""
                            }));
                            if (autoTranslateOnSubmit && !selected.routeTa?.trim()) {
                              autoTranslateField(selected.routeMl || selected.routeEn, selected.routeMl ? "routeMl" : "routeEn", "routeTa", setBusForm, "ta");
                            }
                          } else {
                            setBusForm({
                              ...busForm,
                              routeEn: "",
                              routeMl: "",
                              routeTa: ""
                            });
                          }
                        }}
                        className="w-full border rounded p-2 bg-white font-semibold cursor-pointer text-[#282828] select-none"
                      >
                        <option value="">-- Choose Registered Route --</option>
                        {routesList.map(r => (
                          <option key={r.id} value={r.id}>
                            {r.routeEn} | {r.routeMl}
                          </option>
                        ))}
                      </select>
                    </div>

                    {busForm.routeEn && (
                      <div className="p-2 bg-white rounded border border-blue-100 text-[10px] space-y-0.5">
                        <span className="text-[8px] font-bold text-slate-400 block uppercase font-mono">Selected Path Line</span>
                        <div className="font-extrabold text-slate-800 font-anek-malayalam">{busForm.routeMl}</div>
                        <div className="text-slate-500 font-bold uppercase text-[9px] truncate">{busForm.routeEn}</div>
                      </div>
                    )}
                  </div>

                  <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div><h4 className="text-sm font-extrabold text-[#282828]">Service details · 3 languages</h4><p className="text-xs text-slate-500">Language order: Malayalam → English → Tamil. Select the route above; its Malayalam and English names are filled automatically.</p></div>
                    {([
                      {label:"Route name",ml:"routeMl",en:"routeEn",ta:"routeTa"},
                      {label:"Bus category",ml:"busTypeMl",en:"busTypeEn",ta:"busTypeTa"},
                      {label:"Operating days",ml:"runsMl",en:"runsEn",ta:"runsTa"},
                      {label:"Service frequency",ml:"frequencyMl",en:"frequencyEn",ta:"frequencyTa"},
                      {label:"Operating hours",ml:"timingsMl",en:"timingsEn",ta:"timingsTa"}
                    ] as const).map(field => <div key={field.label} className="rounded-lg border border-slate-200 bg-white p-3">
                      <h5 className="mb-2 text-xs font-extrabold text-[#242424]">{field.label}</h5>
                      <div className="grid grid-cols-1 gap-2 xl:grid-cols-3">
                        {([{key:field.ml,lang:"ml",label:"Malayalam",font:"font-anek-malayalam"},{key:field.en,lang:"en",label:"English",font:"font-anek-latin"},{key:field.ta,lang:"ta",label:"Tamil",font:"font-anek-tamil"}] as const).map(item => <label key={item.key} className="block min-w-0 text-xs font-bold text-slate-600">{item.label}
                          <input lang={item.lang} value={busForm[item.key] || ""} readOnly={field.label === "Route name" && item.lang !== "ta"} onChange={e => { const value = e.target.value; setBusForm(prev => ({...prev,[item.key]:value})); if (autoTranslateOnSubmit) autoTranslateField(value, item.key, item.key, setBusForm, item.lang); }} placeholder={field.label === "Route name" && item.lang !== "ta" ? "Select route above" : `Enter ${item.label}`} className={`mt-1 block h-11 w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 ${item.font} ${field.label === "Route name" && item.lang !== "ta" ? "bg-slate-100" : "bg-white"}`} />
                        </label>)}
                      </div>
                    </div>)}
                  </section>
                  <div className="grid grid-cols-2 gap-3 pb-1">
                    <div>
                      <label className="block text-slate-500 font-semibold mb-0.5">Authority Type</label>
                      <select 
                        value={busForm.type} 
                        onChange={e => {
                          const selectedType = e.target.value;
                          const standardTypesForSelected = getStandardBusTypes(selectedType);
                          const firstOption = isLocalTownTnstc({ type:selectedType, routeEn:busForm.routeEn })
                            ? standardTypesForSelected.find(opt=>opt.value==="Ordinary") : standardTypesForSelected[0];
                          setBusForm({
                            ...busForm, 
                            type: selectedType, 
                            busTypeEn: firstOption?.labelEn || "", 
                            busTypeMl: firstOption?.labelMl || "",
                            busTypeTa: firstOption?.labelTa || "",
                            privateBusName: selectedType === "PRIVATE" ? (busForm.privateBusName || "") : ""
                          });
                        }} 
                        className="w-full border rounded p-1.5 bg-white cursor-pointer select-none text-xs font-bold text-[#282828]"
                      >
                        <option value="KSRTC">KSRTC (State Government)</option>
                        <option value="PRIVATE">PRIVATE Local Bus</option>
                        <option value="TNSTC">TNSTC / TNRTC (Tamil Nadu)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-500 font-semibold mb-0.5">Standard Bus Category</label>
                      <select
                        value={matchedOption ? matchedOption.value : (busForm.type === "KSRTC" ? "Others" : standardTypes[0]?.value || "")}
                        onChange={e => {
                          const selectedVal = e.target.value;
                          if (selectedVal === "Others") {
                            setBusForm({
                              ...busForm,
                              busTypeEn: "",
                              busTypeMl: ""
                            });
                          } else {
                            const optionEntity = standardTypes.find(opt => opt.value === selectedVal);
                            setBusForm({
                              ...busForm,
                              busTypeEn: optionEntity?.labelEn || "",
                              busTypeMl: optionEntity?.labelMl || "",
                              busTypeTa: optionEntity?.labelTa || ""
                            });
                          }
                        }}
                        className="w-full border rounded p-1.5 bg-white cursor-pointer select-none font-semibold text-xs text-slate-800"
                      >
                        {standardTypes.map(opt => (
                          <option key={opt.value} value={opt.value}>
                            {busServiceCode(opt.labelEn) ? `${busServiceCode(opt.labelEn)} · ` : ""}{opt.value} ({opt.labelMl})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <label className="block text-xs font-bold text-slate-700">Service status
                    <select value={busForm.serviceStatus} onChange={e=>setBusForm(prev=>({...prev,serviceStatus:e.target.value as BusServiceStatus}))} className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm">
                      <option value="active">Active / scheduled</option>
                      <option value="temporarily-stopped">TEMPORARILY STOPPED</option>
                      <option value="unconfirmed">CHECK SERVICE (unconfirmed)</option>
                    </select>
                    <span className="mt-1 block text-[10px] font-normal text-slate-500">Stopped and unconfirmed trips remain searchable but are not shown as upcoming trips.</span>
                  </label>
                  {/* Private Bus Name input if authority is PRIVATE */}
                  {busForm.type === "PRIVATE" && (
                    <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-lg space-y-1">
                      <label className="block text-emerald-950 font-bold text-xs font-anek-malayalam">സ്വകാര്യ ബസ്സിന്റെ പേര് (Private Bus Name)*</label>
                      <input 
                        type="text" 
                        required 
                        value={busForm.privateBusName || ""} 
                        onChange={e => setBusForm({...busForm, privateBusName: e.target.value})} 
                        className="w-full border rounded p-1.5 text-xs font-black bg-white focus:ring-1 focus:ring-emerald-500" 
                        placeholder="e.g. Anaswara, SMR, Attappadi Travels" 
                      />
                      <p className="text-[9px] text-emerald-700 leading-tight">Use the confirmed bus name (e.g. CHOLA, KMS); if unknown, keep its registration number. The service code is displayed alongside it.</p>
                    </div>
                  )}

                  {/* Manual input ONLY if Others is chosen for KSRTC */}
                  {busForm.type === "KSRTC" && (matchedOption ? matchedOption.value : "Others") === "Others" && (
                    <div className="bg-amber-50 border border-amber-100 p-2.5 rounded-lg space-y-1">
                      <label className="block text-amber-950 font-bold text-[11px]">Type in the custom Bus Type (En / Ml)</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input 
                          type="text" 
                          required
                          value={busForm.busTypeEn} 
                          onChange={e => {
                            const val = e.target.value;
                            setBusForm({...busForm, busTypeEn: val});
                            if (autoTranslateOnSubmit) {
                              autoTranslateField(val, "busTypeEn", "busTypeMl", setBusForm, "ml");
                            }
                          }} 
                          placeholder="e.g. KSRTC Swift" 
                          className="w-full border rounded p-1.5 bg-white text-xs" 
                        />
                        <input 
                          type="text" 
                          required
                          value={busForm.busTypeMl} 
                          onChange={e => {
                            const val = e.target.value;
                            setBusForm({...busForm, busTypeMl: val});
                            if (autoTranslateOnSubmit) {
                              autoTranslateField(val, "busTypeMl", "busTypeEn", setBusForm, "en");
                            }
                          }} 
                          placeholder="e.g. കെ.എസ്.ആർ.ടി.സി സ്വിഫ്റ്റ്" 
                          className="w-full border rounded p-1.5 font-anek-malayalam bg-white text-xs" 
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-500 font-semibold mb-0.5">Service Frequency (En / Ml)</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input 
                          type="text" 
                          value={busForm.frequencyEn} 
                          onChange={e => {
                            const val = e.target.value;
                            setBusForm({...busForm, frequencyEn: val});
                            if (autoTranslateOnSubmit) {
                              autoTranslateField(val, "frequencyEn", "frequencyMl", setBusForm, "ml");
                            }
                          }} 
                          placeholder="Every 40 minutes" 
                          className="w-full border rounded p-1" 
                        />
                        <input 
                          type="text" 
                          value={busForm.frequencyMl} 
                          onChange={e => {
                            const val = e.target.value;
                            setBusForm({...busForm, frequencyMl: val});
                            if (autoTranslateOnSubmit) {
                              autoTranslateField(val, "frequencyMl", "frequencyEn", setBusForm, "en");
                            }
                          }} 
                          placeholder="ഓരോ 40 മിനിറ്റിലും" 
                          className="w-full border rounded p-1 font-anek-malayalam" 
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-slate-500 font-semibold mb-0.5">Operation Hours En / Ml</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input 
                          type="text" 
                          value={busForm.timingsEn} 
                          onChange={e => {
                            const val = e.target.value;
                            setBusForm({...busForm, timingsEn: val});
                            if (autoTranslateOnSubmit) {
                              autoTranslateField(val, "timingsEn", "timingsMl", setBusForm, "ml");
                            }
                          }} 
                          placeholder="First: 06:15 AM" 
                          className="w-full border rounded p-1" 
                        />
                        <input 
                          type="text" 
                          value={busForm.timingsMl} 
                          onChange={e => {
                            const val = e.target.value;
                            setBusForm({...busForm, timingsMl: val});
                            if (autoTranslateOnSubmit) {
                              autoTranslateField(val, "timingsMl", "timingsEn", setBusForm, "en");
                            }
                          }} 
                          placeholder="ആദ്യ സർവീസ് 06:15 AM" 
                          className="w-full border rounded p-1 font-anek-malayalam" 
                        />
                      </div>
                    </div>
                  </div>

                  {/* Editable stop sequence for each saved bus timetable */}
                  <section className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                    <div><h4 className="text-sm font-extrabold text-[#242424]">Trip stops & arrival times ({busTransitList.length})</h4><p className="text-xs text-slate-600">Select Edit on any stop to correct its name or time. Delete removes only that stop from this trip; save the timetable to publish changes.</p></div>
                    {busTransitList.map((stop, index) => <div key={index} className="flex flex-col gap-2 rounded-lg border bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0"><span className="font-extrabold text-[#242424]">{index + 1}. {stop.time}</span><p className="font-anek-malayalam text-sm font-bold">{stop.typeMl}</p><p className="font-anek-latin text-xs text-slate-600">{stop.typeEn}</p><p className="font-anek-tamil text-xs text-slate-500">{stop.typeTa}</p></div>
                      <div className="flex shrink-0 gap-2"><button type="button" onClick={() => {setTransitInput({...stop});setEditingTransitStopIndex(index);}} className="rounded-lg bg-blue-100 px-3 py-2 text-xs font-bold text-blue-900">Edit stop</button><button type="button" onClick={() => {setBusTransitList(prev=>prev.filter((_,i)=>i!==index));if(editingTransitStopIndex===index)setEditingTransitStopIndex(null);}} className="rounded-lg bg-red-100 px-3 py-2 text-xs font-bold text-red-800">Delete stop</button></div>
                    </div>)}
                    <div className="rounded-lg border bg-white p-3">
                      <h5 className="mb-2 text-xs font-extrabold text-[#242424]">{editingTransitStopIndex === null ? "Add a new stop" : `Edit stop ${editingTransitStopIndex + 1}`}</h5>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <label className="text-xs font-bold">Arrival / departure time<input type="time" value={transitInput.time} onChange={e=>setTransitInput(prev=>({...prev,time:e.target.value}))} className="mt-1 block w-full rounded-lg border p-2" /></label>
                        <label className="text-xs font-bold">Select registered stop
                          <select required value={registeredStops.find(stop => stop.nameEn === transitInput.typeEn && stop.nameMl === transitInput.typeMl)?.id || ""}
                            onChange={async e => {
                              const station = registeredStops.find(stop => stop.id === e.target.value);
                              const nameMl = station?.nameMl || "";
                              const nameEn = station?.nameEn || "";
                              const nameTa = station?.nameTa || "";
                              setTransitInput(prev => ({ ...prev, typeMl: nameMl, typeEn: nameEn, typeTa: nameTa }));
                              if (!station || nameTa.trim()) return;
                              try {
                                const sourceLang = nameMl.trim() ? "ml" : "en";
                                const response = await adminFetch("/api/admin/translate", {
                                  method: "POST", headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ text: sourceLang === "ml" ? nameMl : nameEn, sourceLang, targetLang: "ta" })
                                });
                                if (!response.ok) throw new Error("Translation service unavailable");
                                const result = await response.json();
                                const tamil = typeof result.translatedText === "string" ? result.translatedText.trim() : "";
                                if (!/[\\u0B80-\\u0BFF]/.test(tamil)) throw new Error("Tamil translation missing");
                                setTransitInput(prev => prev.typeMl === nameMl && prev.typeEn === nameEn && !prev.typeTa.trim() ? { ...prev, typeTa: tamil } : prev);
                                setRegisteredStopsError("");
                              } catch {
                                setRegisteredStopsError("Tamil name is missing for this station and automatic translation failed. Add Tamil in the Station Editor and save to database.");
                              }
                            }}
                            className="mt-1 block w-full rounded-lg border bg-white p-2">
                            <option value="">-- Select a registered station --</option>
                            {registeredStops.map(stop => <option key={stop.id} value={stop.id}>{stop.nameEn} | {stop.nameMl}</option>)}
                          </select>
                        </label>
                        <div className="rounded-lg border bg-slate-50 p-2 text-xs">
                          <p className="font-anek-malayalam">{transitInput.typeMl || "Malayalam name will appear here"}</p>
                          <p className="font-anek-latin">{transitInput.typeEn || "English name will appear here"}</p>
                          <p className="font-anek-tamil">{transitInput.typeTa || "Tamil name will appear here"}</p>
                        </div>
                        {registeredStopsError && <p className="text-xs text-red-700">{registeredStopsError}</p>}
                      </div>
                      <div className="mt-3 flex gap-2"><button type="button" onClick={handleAddTransitStop} className="rounded-lg bg-[#242424] px-4 py-2 text-xs font-bold text-white">{editingTransitStopIndex === null ? "Add stop" : "Save stop changes"}</button>{editingTransitStopIndex !== null && <button type="button" onClick={()=>{setEditingTransitStopIndex(null);setTransitInput({time:"",typeEn:"",typeMl:"",typeTa:"",viaCodeEn:"",viaCodeMl:"",viaCodeTa:""});}} className="rounded-lg border px-3 py-2 text-xs font-bold">Cancel edit</button>}</div>
                    </div>
                  </section>
                  <button
                    type="submit"
                    className="w-full py-2 bg-slate-900 text-[#ffe500] font-bold rounded cursor-pointer hover:bg-slate-850 transition"
                  >
                    {editingType === "busroutes" ? "Save Changes to Bus Timetable" : "Publish Bus Timetable"}
                  </button>
                </form>
              </div>

              {/* Transit list display */}
              <div className="bg-white rounded-lg p-6 border shadow-xs space-y-4">
                <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-2 flex items-center gap-1.5">
                  <Clock className="w-5 h-5 text-[#3a3a3a]" /> Trans-valley timetables ({busRoutesList.length})
                </h3>
                <input type="search" value={busAdminSearch} onChange={e => setBusAdminSearch(e.target.value)} placeholder="Search bus name, route or operator..." aria-label="Search bus schedules" className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none" />
                <div className="space-y-3 max-h-[650px] overflow-y-auto pr-2">
                  {busRoutesList.filter(route => !busAdminSearch.trim() || [route.routeEn,route.routeMl,route.privateBusName,route.type,route.busTypeEn,busServiceCode(route.busTypeEn)].some(value => String(value || "").toLowerCase().includes(busAdminSearch.toLowerCase()))).map((route) => (
                    <div key={route.id} className="p-4 border border-slate-200 rounded-xl bg-white hover:border-blue-200 hover:shadow-sm transition flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5 truncate flex-1">
                        <span className="text-[8px] bg-[#282828] text-white px-1.5 py-0.2 rounded font-black">
                          {busIdentity(route.type, route.privateBusName, route.busTypeEn)}
                        </span>
                        {busStatusLabel(route.serviceStatus) && <span className="ml-2 text-xs font-bold text-red-700">{busStatusLabel(route.serviceStatus)}</span>}
                        <h4 className="font-extrabold text-slate-800 pt-0.5 font-anek-malayalam">{route.routeMl}</h4>
                        <p className="text-[10px] text-slate-400 font-bold truncate uppercase">{route.routeEn}</p>
                        <p className="text-[9px] text-[#c70000] font-bold">{route.list.length} Stops defined</p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2"><button type="button" onClick={()=>{setCardSourceId("bus-"+route.id);setLegacyCardStudio(false);setActiveTab("card-generator");}} className="inline-flex items-center gap-1 rounded bg-[#202020] px-2 py-1.5 font-bold text-white" title="Design bus card" aria-label="Design bus card"><ImageIcon className="h-3.5 w-3.5"/> Card</button><button type="button" onClick={() => handleStartEditBusRoute(route)} aria-label={`Edit bus route: ${route.routeEn}`} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-3 py-2 font-bold text-amber-900 hover:bg-amber-200"><Pencil className="h-4 w-4" /> Edit</button><button type="button" onClick={() => handleDeleteBusRoute(route.id as string)} aria-label={`Delete bus route: ${route.routeEn}`} className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3 py-2 font-bold text-white hover:bg-red-800"><Trash2 className="h-4 w-4" /> Delete</button></div>
                    </div>
                  ))}
                  {busRoutesList.length === 0 && (
                    <div className="text-center py-12 text-slate-400 font-mono">No buses scheduled. Add one on the left.</div>
                  )}
                </div>
              </div>

              </>)}
              {busAdminView === "tourism" && (<div className="space-y-4"><h3 className="text-xl font-black text-[#202020]">TOURIST DESTINATIONS · BUS TIMETABLE</h3>
            <p className="text-sm text-slate-600">Select a destination already published in Explore Attappadi, then assign its nearest bus stop. Destination names and multilingual descriptions are managed only in Explore Attappadi.</p>
            <div className="rounded-xl border bg-white p-5 space-y-4">
              <label className="block text-sm font-bold text-slate-700">Explore Attappadi destination
                <select className="mt-2 w-full rounded-lg border border-slate-300 p-3" value={busTourismDestinationId} onChange={e=>setBusTourismDestinationId(e.target.value)}>
                  <option value="">Choose a published destination</option>
                  {destinationsList.map(item=><option key={item.id} value={item.id}>{item.nameEn}</option>)}
                </select>
              </label>
              {busTourismDestinationId && (() => {
                const item=destinationsList.find(dest=>dest.id===busTourismDestinationId);
                if(!item)return null;
                return <div className="space-y-3">
                  <p className="text-xs text-slate-500">{item.nameMl} · {item.nameTa}</p>
                  <label className="block text-sm font-bold">Nearest bus stop
                    <select className="mt-2 w-full rounded-lg border border-slate-300 p-3" value={busTourismNearestStop} onChange={e=>setBusTourismNearestStop(e.target.value)}>
                      <option value="">Select bus stop / remove from Bus Timings</option>
                      {Array.from(new Set([...registeredStops.map(stop=>stop.nameEn),...busRoutesList.flatMap(route=>route.list.map(stop=>stop.typeEn))].filter(Boolean))).sort().map(stop=><option key={stop} value={stop}>{stop}</option>)}
                    </select>
                  </label>
                  <button type="button" disabled={busTourismSaving} onClick={async()=>{
                    setBusTourismSaving(true);
                    try {
                      const response=await adminFetch(`/api/destinations/${encodeURIComponent(item.id)}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({...item,nearestStop:busTourismNearestStop})});
                      if(!response.ok)throw new Error("Unable to save nearest bus stop");
                      await fetchExploreDestinations();
                      triggerToast("Bus Timings destination updated.");
                    }catch(error){alert(error instanceof Error?error.message:"Save failed");}
                    finally{setBusTourismSaving(false);}
                  }} className="rounded-lg bg-[#202020] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busTourismSaving?"Saving…":"Save bus stop assignment"}</button>
                  <p className="text-xs text-slate-500">Available direct buses will be calculated automatically from the published Bus Timetables database. No separate timetable entry is needed.</p>
                </div>;
              })()}
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-bold">Assigned destinations</h4>
              {destinationsList.filter(dest=>dest.nearestStop).map(dest=><div key={dest.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-white p-3 text-sm"><span className="font-bold">{dest.nameEn}</span><span className="text-slate-600">{dest.nearestStop}</span><button type="button" className="rounded border px-3 py-1.5 text-xs font-bold" onClick={()=>setBusTourismDestinationId(dest.id)}>Change stop</button></div>)}
              {destinationsList.every(dest=>!dest.nearestStop)&&<p className="text-sm text-slate-500">No destinations linked to Bus Timings yet.</p>}
            </div>
</div>)}
              {busAdminView === "map" && (<>
              {/* Interactive Transport Map & Transit Layout Editor Module */}
              <div className="bg-white rounded-xl p-6 border shadow-xs space-y-4 col-span-1 lg:col-span-12">
                <div className="border-b pb-3">
                  <h3 className="font-serif font-bold text-[#282828] text-sm flex items-center gap-2">
                    <Compass className="w-5 h-5 text-[#3a3a3a]" />
                    3. Interactive Transit Chart & Branch Editor (ബസ് റൂട്ട് മാപ്പ് എഡിറ്റർ)
                  </h3>
                  <p className="text-[10px] text-slate-500 mt-1">
                    Directly drag-and-drop regional transport hubs and draw/sever branching connections on the blueprint layout below. These coordinates affect the user-facing transit diagram instantly.
                  </p>
                </div>
                <div className="p-1 border border-slate-200 rounded-xl overflow-hidden shadow-xs bg-slate-50">
                  {React.createElement(ExploreAttappadi, {
                    key: busMapRevision,
                    lang: "ml",
                    initialTab: "busTimings",
                    isAdmin: true,
                    adminMapOnly: true,
                    onEditBusRoute: (id: string) => {
                      const route = busRoutesList.find(item => item.id === id);
                      if (route) handleStartEditBusRoute(route);
                    },
                    onDeleteBusRoute: (id: string) => handleDeleteBusRoute(id),
                  })}
                </div>
              </div>

              </>)}
            </div>
          </div>
        )}

        {/* ==================== 6. PHONE DIRECTORY CMS ==================== */}
        {activeTab === "directory" && (
          <div className="space-y-6 animate-fade-in text-xs">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Creator block */}
              <div className="bg-white rounded-lg p-6 border shadow-xs space-y-4">
                <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-2 flex items-center gap-1.5">
                  <Phone className="w-5 h-5 text-[#3a3a3a]" /> Register business / local service directory card
                </h3>
                <form onSubmit={handleCreateDirectory} className="space-y-4">
                  <div className="rounded-md border border-blue-100 bg-blue-50/60 p-3 flex flex-wrap items-center justify-between gap-2"><label className="flex items-center gap-2 text-xs font-bold text-[#202020]"><input type="checkbox" checked={autoTranslateOnSubmit} onChange={e => setAutoTranslateOnSubmit(e.target.checked)} /> Auto Translate · Malayalam / English / Tamil</label><button type="button" disabled={isTranslatingForm} onClick={()=>void performAutoTranslationForForm(dirForm, setDirForm, [], true)} className="rounded-md border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold text-[#202020] hover:bg-blue-100 disabled:opacity-50">{isTranslatingForm ? "Translating…" : "↻ Translate Now"}</button><span className="text-xs text-slate-500">{activeLiveTranslationsCount ? "Translating…" : "Fill missing translations automatically"}</span></div>
                  <section className="space-y-2"><h4 className="text-sm font-bold text-[#202020]">Vendor / Service Name</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input type="text" lang="ml" required={!autoTranslateOnSubmit} value={dirForm.nameMl} onChange={e => { const value=e.target.value; setDirForm(prev=>({...prev,nameMl:value})); autoTranslateField(value,"nameMl","nameMl",setDirForm,"ml"); }} className="block mt-1 w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /></label>
                    <label className="block min-w-0 text-xs font-bold text-slate-600">English<input type="text" lang="en" required={!autoTranslateOnSubmit} value={dirForm.nameEn} onChange={e => { const value=e.target.value; setDirForm(prev=>({...prev,nameEn:value})); autoTranslateField(value,"nameEn","nameEn",setDirForm,"en"); }} className="block mt-1 w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /></label>
                    <label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input type="text" lang="ta" required={!autoTranslateOnSubmit} value={dirForm.nameTa} onChange={e => { const value=e.target.value; setDirForm(prev=>({...prev,nameTa:value})); autoTranslateField(value,"nameTa","nameTa",setDirForm,"ta"); }} className="block mt-1 w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /></label>
                  </div></section>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><label className="text-xs font-bold text-slate-600">Service Category<select value={dirForm.category} onChange={e=>setDirForm(prev=>({...prev,category:e.target.value as any}))} className="block mt-1 w-full rounded-md border border-slate-300 p-2 text-sm font-anek-latin"><option value="hospital">Hospitals / Emergency Healthcare</option><option value="taxi">Jeep / Taxi / Auto</option><option value="plumber">Plumber</option><option value="electrician">Electrician</option><option value="government">Government / KSEB</option><option value="schools">Schools / Colleges</option><option value="police">Police</option><option value="fire">Fire Services</option><option value="others_services">Other Local Services</option></select></label><label className="text-xs font-bold text-slate-600">Contact Number<input type="tel" required value={dirForm.contact} onChange={e=>setDirForm(prev=>({...prev,contact:e.target.value}))} className="block mt-1 w-full rounded-md border border-slate-300 p-2 text-sm font-anek-latin" placeholder="04924-254XXX" /></label></div>
                  <section className="space-y-2"><h4 className="text-sm font-bold text-[#202020]">Service Area / Location</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input type="text" lang="ml" required={!autoTranslateOnSubmit} value={dirForm.locationMl} onChange={e => { const value=e.target.value; setDirForm(prev=>({...prev,locationMl:value})); autoTranslateField(value,"locationMl","locationMl",setDirForm,"ml"); }} className="block mt-1 w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /></label>
                    <label className="block min-w-0 text-xs font-bold text-slate-600">English<input type="text" lang="en" required={!autoTranslateOnSubmit} value={dirForm.locationEn} onChange={e => { const value=e.target.value; setDirForm(prev=>({...prev,locationEn:value})); autoTranslateField(value,"locationEn","locationEn",setDirForm,"en"); }} className="block mt-1 w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /></label>
                    <label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input type="text" lang="ta" required={!autoTranslateOnSubmit} value={dirForm.locationTa} onChange={e => { const value=e.target.value; setDirForm(prev=>({...prev,locationTa:value})); autoTranslateField(value,"locationTa","locationTa",setDirForm,"ta"); }} className="block mt-1 w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /></label>
                  </div></section>
                  <button type="submit" className="w-full rounded-md bg-slate-900 py-3 font-bold text-[#ffe500]">Add Directory Registration</button>
                </form>
              </div>

              {/* View directory array */}
              <div className="bg-white rounded-lg p-6 border shadow-xs space-y-4">
                <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-2 flex items-center gap-1.5">
                  <ListOrdered className="w-5 h-5 text-[#3a3a3a]" /> Verified listings ({dirList.length})
                </h3>
                <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                  {dirList.map((dir) => (
                    <div key={dir.id} className="p-2.5 border rounded bg-slate-50 flex items-center justify-between">
                      <div>
                        <span className="text-[8px] bg-slate-200 text-slate-800 font-bold px-1 rounded uppercase tracking-wider block mb-0.5">{dir.category}</span>
                        <h4 className="font-bold text-slate-800">{dir.nameEn}</h4>
                        <p className="text-[10px] text-emerald-800 font-bold font-mono">📞{dir.contact}</p>
                      </div>
                      <button type="button" onClick={() => handleStartEditDirectory(dir)} title="Edit directory" aria-label="Edit directory" className="rounded bg-blue-700 px-2 py-1.5 text-xs font-bold text-white hover:bg-blue-800">Edit</button> <button onClick={() => handleDeleteDirectory(dir.id)} className="p-1.5 bg-red-800 text-white rounded hover:bg-red-650 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ==================== 7. EMERGENCY CONTACTS CMS ==================== */}
        {activeTab === "emergency" && (
          <div className="space-y-6 animate-fade-in text-xs">
            <div className="grid grid-cols-1 lg:grid-cols-1 md:grid-cols-3 gap-8">
              
              {/* Creator block */}
              <div className="bg-white rounded-lg p-6 border shadow-xs space-y-4">
                <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-2 flex items-center gap-1.5">
                  <AlertCircle className="w-5 h-5 text-red-650 shrink-0" /> Publish critical emergency helpline number
                </h3>
                <form onSubmit={handleCreateEmergency} className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-100 bg-blue-50/60 p-3"><label className="flex items-center gap-2 text-xs font-bold text-[#202020]"><input type="checkbox" checked={autoTranslateOnSubmit} onChange={e=>setAutoTranslateOnSubmit(e.target.checked)} /> Auto Translate · Malayalam / English / Tamil</label><button type="button" disabled={isTranslatingForm} onClick={()=>void performAutoTranslationForForm(emergForm, setEmergForm, [], true)} className="rounded-md border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold text-[#202020] hover:bg-blue-100 disabled:opacity-50">{isTranslatingForm ? "Translating…" : "↻ Translate Now"}</button><span className="text-xs text-slate-500">{activeLiveTranslationsCount ? "Translating…" : "Missing translations filled automatically"}</span></div>
                  <section className="space-y-2"><h4 className="text-sm font-bold text-[#202020]">Emergency Service / Agency Name</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input type="text" lang="ml" required={!autoTranslateOnSubmit} value={emergForm.nameMl} onChange={e=>{const value=e.target.value;setEmergForm(prev=>({...prev,nameMl:value}));autoTranslateField(value,"nameMl","nameMl",setEmergForm,"ml");}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /></label>
                    <label className="block min-w-0 text-xs font-bold text-slate-600">English<input type="text" lang="en" required={!autoTranslateOnSubmit} value={emergForm.nameEn} onChange={e=>{const value=e.target.value;setEmergForm(prev=>({...prev,nameEn:value}));autoTranslateField(value,"nameEn","nameEn",setEmergForm,"en");}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /></label>
                    <label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input type="text" lang="ta" required={!autoTranslateOnSubmit} value={emergForm.nameTa} onChange={e=>{const value=e.target.value;setEmergForm(prev=>({...prev,nameTa:value}));autoTranslateField(value,"nameTa","nameTa",setEmergForm,"ta");}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /></label>
                  </div></section>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><label className="text-xs font-bold text-slate-600">Emergency Helpline Number<input type="tel" required value={emergForm.number} onChange={e=>setEmergForm(prev=>({...prev,number:e.target.value}))} className="mt-1 block w-full rounded-md border border-slate-300 p-2 text-sm font-anek-latin" /></label><label className="text-xs font-bold text-slate-600">Emergency Category<select value={emergForm.type} onChange={e=>setEmergForm(prev=>({...prev,type:e.target.value as any}))} className="mt-1 block w-full rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin"><option value="ambulance">Ambulance</option><option value="police">Police</option><option value="fire">Fire & Rescue</option><option value="hospital">Hospital / Medical Centre</option><option value="forest">Forest Rescue</option></select></label></div>
                  <button type="submit" className="w-full rounded-md bg-red-800 py-3 font-bold text-white">Register Critical Line</button>
                </form>
              </div>

              {/* View Emergency Contacts list */}
              <div className="bg-white rounded-lg p-6 border shadow-xs space-y-4">
                <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-2 flex items-center gap-1.5">
                  <Activity className="w-5 h-5 text-red-650" /> Live critical lines ({emergencyList.length})
                </h3>
                <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 font-mono">
                  {emergencyList.map((em) => (
                    <div key={em.id} className="p-2.5 border rounded bg-red-50/50 flex items-center justify-between">
                      <div>
                        <span className="text-[8px] bg-red-600 text-white font-bold px-1.5 py-0.2 rounded uppercase block mb-0.5 max-w-fit">{em.type}</span>
                        <h4 className="font-bold text-slate-800">{em.nameEn}</h4>
                        <p className="text-[10px] text-red-650 font-black">{em.number}</p>
                      </div>
                      <button type="button" onClick={() => handleStartEditEmergency(em)} title="Edit emergency" aria-label="Edit emergency" className="rounded bg-blue-700 px-2 py-1.5 text-xs font-bold text-white hover:bg-blue-800">Edit</button> <button onClick={() => handleDeleteEmergency(em.id)} className="p-1.5 bg-red-800 text-white rounded hover:bg-red-650 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ==================== Notices & Alerts Management ==================== */}
        {activeTab === "notices" && (
          <div className="space-y-6 animate-fade-in text-xs">
            <div className="border-b pb-4 flex justify-between items-center bg-white p-4 rounded-lg shadow-2xs border">
              <div>
                <span className="text-[10px] bg-[#202020] text-white font-extrabold px-2 py-0.5 rounded uppercase tracking-wider">
                  Official Communication Unit
                </span>
                <h2 className="font-serif font-extrabold text-[#202020] text-xl mt-1">
                  Notices, Warnings & Cautions (അറിയിപ്പുകൾ & അലാറങ്ങൾ)
                </h2>
                <p className="text-[10px] text-slate-500 mt-1">
                  Announce emergency water alerts, wild animal border crossings, medical camps, or public directives. Translate instantly from English to Malayalam.
                </p>
              </div>

              {editingId && editingType === "notice" && (
                <button
                  onClick={() => {
                    setEditingId(null);
                    setEditingType(null);
                    setNoticeForm({ titleEn: "", titleMl: "", titleTa: "", contentEn: "", contentMl: "", contentTa: "", type: "notice", severity: "medium", date: "", active: true });
                  }}
                  className="px-3 py-1.5 bg-slate-105 hover:bg-slate-205 text-slate-805 font-bold rounded-lg transition text-[10px] cursor-pointer"
                >
                  Clear Edit Mode
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Creator block */}
              <div className="bg-white rounded-lg p-6 border shadow-xs space-y-4">
                <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-2 flex items-center gap-1.5">
                  <PlusCircle className="w-5 h-5 text-[#3a3a3a] shrink-0" />
                  {editingId && editingType === "notice" ? "Modify existing notice announcement" : "Publish new notice announcement"}
                </h3>
                <form onSubmit={handleCreateNotice} className="space-y-4">
                  

                  <div className="rounded-md border border-blue-100 bg-blue-50/60 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-bold text-[#202020]"><input type="checkbox" checked={autoTranslateOnSubmit} onChange={e => setAutoTranslateOnSubmit(e.target.checked)} /> Auto Translate (Malayalam / English / Tamil)</label>
                    <span className="text-[11px] text-slate-500">{activeLiveTranslationsCount > 0 ? "Translating…" : "Enter any language; existing translations are preserved."}</span>
                  </div>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Notice Title</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="min-w-0"><label htmlFor="notice-titleMl" className="block text-xs font-bold text-slate-600 mb-1">Malayalam</label><input id="notice-titleMl" lang="ml" type="text" required={!autoTranslateOnSubmit} value={noticeForm.titleMl} onChange={e => { const value = e.target.value; setNoticeForm(prev => ({ ...prev, titleMl: value })); autoTranslateField(value, "titleMl", "titleMl", setNoticeForm, "ml"); }} className="w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam focus:ring-2 focus:ring-blue-500" /> </div>
                    <div className="min-w-0"><label htmlFor="notice-titleEn" className="block text-xs font-bold text-slate-600 mb-1">English</label><input id="notice-titleEn" lang="en" type="text" required={!autoTranslateOnSubmit} value={noticeForm.titleEn} onChange={e => { const value = e.target.value; setNoticeForm(prev => ({ ...prev, titleEn: value })); autoTranslateField(value, "titleEn", "titleEn", setNoticeForm, "en"); }} className="w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin focus:ring-2 focus:ring-blue-500" /> </div>
                    <div className="min-w-0"><label htmlFor="notice-titleTa" className="block text-xs font-bold text-slate-600 mb-1">Tamil</label><input id="notice-titleTa" lang="ta" type="text" required={!autoTranslateOnSubmit} value={noticeForm.titleTa} onChange={e => { const value = e.target.value; setNoticeForm(prev => ({ ...prev, titleTa: value })); autoTranslateField(value, "titleTa", "titleTa", setNoticeForm, "ta"); }} className="w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil focus:ring-2 focus:ring-blue-500" /> </div>
                  </div></section>
                  <section className="space-y-2"><h4 className="font-bold text-sm text-[#202020]">Notice Content</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="min-w-0"><label htmlFor="notice-contentMl" className="block text-xs font-bold text-slate-600 mb-1">Malayalam</label><textarea id="notice-contentMl" lang="ml" rows={4} required={!autoTranslateOnSubmit} value={noticeForm.contentMl} onChange={e => { const value = e.target.value; setNoticeForm(prev => ({ ...prev, contentMl: value })); autoTranslateField(value, "contentMl", "contentMl", setNoticeForm, "ml"); }} className="w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam focus:ring-2 focus:ring-blue-500" ></textarea> </div>
                    <div className="min-w-0"><label htmlFor="notice-contentEn" className="block text-xs font-bold text-slate-600 mb-1">English</label><textarea id="notice-contentEn" lang="en" rows={4} required={!autoTranslateOnSubmit} value={noticeForm.contentEn} onChange={e => { const value = e.target.value; setNoticeForm(prev => ({ ...prev, contentEn: value })); autoTranslateField(value, "contentEn", "contentEn", setNoticeForm, "en"); }} className="w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin focus:ring-2 focus:ring-blue-500" ></textarea> </div>
                    <div className="min-w-0"><label htmlFor="notice-contentTa" className="block text-xs font-bold text-slate-600 mb-1">Tamil</label><textarea id="notice-contentTa" lang="ta" rows={4} required={!autoTranslateOnSubmit} value={noticeForm.contentTa} onChange={e => { const value = e.target.value; setNoticeForm(prev => ({ ...prev, contentTa: value })); autoTranslateField(value, "contentTa", "contentTa", setNoticeForm, "ta"); }} className="w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil focus:ring-2 focus:ring-blue-500" ></textarea> </div>
                  </div></section>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-slate-500 font-semibold mb-0.5">Display Notice Type</label>
                      <select 
                        value={noticeForm.type} 
                        onChange={e => setNoticeForm({...noticeForm, type: e.target.value})} 
                        className="w-full border rounded p-1.5 bg-white cursor-pointer"
                      >
                        <option value="notice">📢 Notice (അറിയിപ്പ്)</option>
                        <option value="caution">⚠️ Caution (ജാഗ്രത)</option>
                        <option value="attention">🔔 Attention (ശ്രദ്ധിക്കുക)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-500 font-semibold mb-0.5">Severity Level</label>
                      <select 
                        value={noticeForm.severity} 
                        onChange={e => setNoticeForm({...noticeForm, severity: e.target.value})} 
                        className="w-full border rounded p-1.5 bg-white cursor-pointer"
                      >
                        <option value="low">🟢 Low (സാധാരണ)</option>
                        <option value="medium">🟡 Medium (മീഡിയം)</option>
                        <option value="high">🔴 High Severity (ഉയർന്ന ജാഗ്രത)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-500 font-semibold mb-0.5">Posting Date</label>
                      <input 
                        type="date" 
                        value={noticeForm.date} 
                        onChange={e => setNoticeForm({...noticeForm, date: e.target.value})} 
                        className="w-full border rounded p-1.5 text-xs" 
                      />
                    </div>
                  </div>

                  {/* Notice Image Selection */}
                  <div className="bg-slate-50 rounded-lg p-4 border border-slate-200/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-[#282828] uppercase tracking-wider flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-[#3a3a3a]" /> Notice Image Attachment (ചിത്ര ലിങ്ക് / ഫയൽ)
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setNoticeImgSourceMode("upload")}
                          className={`px-3 py-1 text-[10px] font-black rounded transition ${
                            noticeImgSourceMode === "upload" 
                              ? "bg-[#282828] text-white"
                              : "bg-white text-slate-650 border hover:bg-slate-100"
                          }`}
                        >
                          Upload Local File
                        </button>
                        <button
                          type="button"
                          onClick={() => setNoticeImgSourceMode("url")}
                          className={`px-3 py-1 text-[10px] font-black rounded transition ${
                            noticeImgSourceMode === "url" 
                              ? "bg-[#282828] text-white"
                              : "bg-white text-slate-650 border hover:bg-slate-100"
                          }`}
                        >
                          Provide Web Link URL
                        </button>
                      </div>
                    </div>

                    {noticeImgSourceMode === "upload" ? (
                      <div 
                        className={`border-2 border-dashed rounded-lg p-5 flex flex-col items-center justify-center transition ${
                          noticeDragging ? "border-amber-400 bg-amber-50" : "border-slate-300 bg-white hover:bg-slate-50"
                        }`}
                        onDragOver={(e) => { e.preventDefault(); setNoticeDragging(true); }}
                        onDragLeave={() => setNoticeDragging(false)}
                        onDrop={(e) => { e.preventDefault(); setNoticeDragging(false); const f = e.dataTransfer.files[0]; if (f) handleNoticeFileProcess(f); }}
                      >
                        <Upload className="w-8 h-8 text-[#3a3a3a] shrink-0 mb-2 animate-bounce" />
                        <p className="text-[11px] font-bold text-slate-700">Drag & Drop photo here, or select click link</p>
                        <p className="text-[9px] text-slate-400 mt-1">JPEG/PNG/WebP format supported, up to 12MB size limit</p>
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={(e) => { if (e.target.files?.[0]) handleNoticeFileProcess(e.target.files[0]); }}
                          className="mt-3 text-xs w-full max-w-xs block text-slate-500 file:mr-4 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-[10px] file:font-semibold file:bg-[#282828]/10 file:text-[#282828] hover:file:bg-[#282828]/20 cursor-pointer"
                        />
                      </div>
                    ) : (
                      <div>
                        <input 
                          type="text" 
                          value={noticeForm.image || ""}
                          onChange={(e) => setNoticeForm({...noticeForm, image: e.target.value})}
                          className="w-full border rounded p-1.5 text-xs focus:ring-1 focus:ring-blue-500" 
                          placeholder="Paste image URL (e.g. https://example.com/alert.jpg)"
                        />
                      </div>
                    )}

                    {noticeForm.image && (
                      <div className="relative mt-2 border rounded-lg overflow-hidden max-h-40 bg-slate-100 flex items-center justify-center">
                        <img 
                          src={noticeForm.image} 
                          alt="Notice preview" 
                          className="max-h-40 object-contain w-full"
                          referrerPolicy="no-referrer"
                        />
                        <button
                          type="button"
                          onClick={() => setNoticeForm({ ...noticeForm, image: "" })}
                          className="absolute top-2 right-2 p-1 bg-red-600 hover:bg-red-700 text-white rounded-full transition shadow cursor-pointer"
                          title="Remove Image"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 bg-slate-50 p-2 border rounded-lg">
                    <input 
                      type="checkbox" 
                      id="noticeActive"
                      checked={noticeForm.active} 
                      onChange={e => setNoticeForm({...noticeForm, active: e.target.checked})} 
                      className="cursor-pointer"
                    />
                    <label htmlFor="noticeActive" className="font-semibold text-slate-650 cursor-pointer select-none">
                      Publish as Active Announcement (നിശ്ചിത സമയത്തേക്ക് ലൈവ് ആക്കുക)
                    </label>
                  </div>

                  <button 
                    type="submit" 
                    className="w-full py-2 bg-slate-900 text-[#ffe500] font-bold rounded cursor-pointer hover:bg-slate-850 transition"
                  >
                    {editingId && editingType === "notice" ? "Save notice modifications" : "Publish notice live"}
                  </button>
                </form>
              </div>

              {/* View Notices Announcements list */}
              <div className="bg-white rounded-lg p-6 border shadow-xs space-y-4">
                <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-2 flex items-center gap-1.5">
                  <Megaphone className="w-5 h-5 text-[#3a3a3a]" /> Current Notices & Directives ({noticesList.length})
                </h3>
                <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                  {noticesList.length === 0 ? (
                    <p className="text-slate-400 italic text-center py-8">No notices created yet in the system database.</p>
                  ) : (
                    dateFolders<NoticeItem>(noticesList, record => record.date, (not) => (
                      <div 
                        key={not.id} 
                        className={`p-3 border rounded-xl flex items-start justify-between gap-3 ${
                          !not.active 
                            ? "bg-slate-100 border-slate-200 opacity-60" 
                            : not.severity === "high" 
                              ? "bg-rose-50 border-rose-150" 
                              : not.type === "caution" 
                                ? "bg-amber-50 border-amber-150" 
                                : "bg-slate-50 border-slate-150"
                        }`}
                      >
                        <div className="flex-1 flex gap-3 items-start">
                          {not.image && (
                            <img 
                              src={not.image} 
                              alt="Notice Attachment" 
                              className="w-12 h-12 object-cover rounded-lg border bg-slate-100 shrink-0 select-none shadow-xs" 
                              referrerPolicy="no-referrer"
                            />
                          )}
                          <div className="space-y-1 relative pr-4 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`text-[8px] font-extrabold px-1.5 py-0.2 rounded uppercase block ${
                                not.severity === "high" 
                                  ? "bg-rose-600 text-white" 
                                  : not.type === "caution" 
                                    ? "bg-amber-500 text-slate-950" 
                                    : "bg-[#202020] text-white"
                              }`}>
                                {not.type || "notice"}
                              </span>
                              <span className="text-[7px] text-slate-400 font-bold">{not.date}</span>
                              {!not.active && <span className="text-[8px] bg-gray-500 text-white font-extrabold px-1 rounded uppercase">Inactive</span>}
                            </div>

                            <h4 className="font-bold text-slate-800 leading-snug">{not.titleEn}</h4>
                            <span className="text-[10px] text-slate-400 leading-tight block font-anek-malayalam font-bold">{not.titleMl}</span>
                            
                            <p className="text-[10px] text-slate-500 pt-1 line-clamp-2 leading-relaxed border-t border-slate-100/40 mt-1 select-none font-semibold">
                              {not.contentEn}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col gap-1.5 shrink-0">
                          <button type="button" onClick={()=>{setCardSourceId("notice-"+not.id);setLegacyCardStudio(false);setActiveTab("card-generator");}} className="inline-flex items-center gap-1 rounded bg-[#202020] px-2 py-1.5 font-bold text-white" title="Design notice card" aria-label="Design notice card"><ImageIcon className="h-3.5 w-3.5"/> Card</button><button 
                            onClick={() => handleStartEditNotice(not)} 
                            className="p-1.5 bg-slate-50 text-slate-700 rounded-lg hover:bg-[#ffe500] hover:text-[#202020] border transition cursor-pointer"
                            title="Edit Notice"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button 
                            onClick={() => handleDeleteNotice(not.id)} 
                            className="p-1.5 bg-red-50 text-red-700 rounded-lg hover:bg-red-750 hover:text-white border border-red-200 transition cursor-pointer"
                            title="Delete Notice"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ==================== LPG Delivery Management ==================== */}
        {activeTab === "lpg" && (
          <div className="space-y-6 animate-fade-in text-xs text-gray-800">
            <div className="border-b pb-4 flex justify-between items-center bg-white p-4 rounded-lg shadow-2xs border">
              <div>
                <span className="text-[10px] bg-amber-500 text-amber-950 font-extrabold px-2 py-0.5 rounded uppercase tracking-wider">
                  Local Services & Deliveries
                </span>
                <h2 className="font-serif font-extrabold text-[#202020] text-xl mt-1">
                  LPG Gas Delivery Today
                </h2>
                <p className="text-[10px] text-slate-500 mt-1">
                  Create, update, and manage the daily gas cylinder shipping routes and agency hotline contacts for deep tribal villages across Attappadi.
                </p>
              </div>

              {editingId && editingType === "lpg" && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setEditingType(null);
                    setLpgForm({
                      agencyNameEn: "", agencyNameMl: "", agencyNameTa: "", areasEn: "", areasMl: "", areasTa: "",
                      date: new Date().toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" }),
                      statusEn: "Delivering Today", statusMl: "ഇന്ന് വിതരണമുണ്ട്", statusTa: "இன்று விநியோகம்",
                      contact: "", notesEn: "", notesMl: "", notesTa: ""
                    });
                  }}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg transition text-[10px] cursor-pointer"
                >
                  Clear Edit Mode
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-1 md:grid-cols-3 gap-8">
              
              {/* Creator block */}
              <div className="bg-white rounded-lg p-6 border shadow-xs space-y-4">
                <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-2 flex items-center gap-1.5">
                  <PlusCircle className="w-5 h-5 text-amber-600 shrink-0" /> 
                  {editingId && editingType === "lpg" ? "Modify LPG scheduling details" : "Schedule new gas delivery route"}
                </h3>
                <form onSubmit={handleCreateLpg} className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-100 bg-blue-50/60 p-3"><label className="flex items-center gap-2 text-xs font-bold text-[#202020]"><input type="checkbox" checked={autoTranslateOnSubmit} onChange={e=>setAutoTranslateOnSubmit(e.target.checked)} /> Auto Translation · Malayalam / English / Tamil</label><button type="button" disabled={isTranslatingForm} onClick={() => void performAutoTranslationForForm(lpgForm, setLpgForm, [], true)} className="rounded-md border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold text-[#202020] hover:bg-blue-100 disabled:opacity-50">{isTranslatingForm ? "Translating…" : "↻ Translate Now"}</button><span className="text-xs text-slate-500">{isTranslatingForm ? "Translating…" : "Fill missing translations before publishing"}</span></div><section className="space-y-2"><h4 className="text-sm font-bold text-[#202020]">Agency Name</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<input lang="ml" type="text" value={lpgForm.agencyNameMl} onChange={e=>{const value=e.target.value;setLpgForm(prev=>({...prev,agencyNameMl:value}));}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /></label><label className="block min-w-0 text-xs font-bold text-slate-600">English<input lang="en" type="text" value={lpgForm.agencyNameEn} onChange={e=>{const value=e.target.value;setLpgForm(prev=>({...prev,agencyNameEn:value}));}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /></label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<input lang="ta" type="text" value={lpgForm.agencyNameTa} onChange={e=>{const value=e.target.value;setLpgForm(prev=>({...prev,agencyNameTa:value}));}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /></label></div></section><section className="space-y-2"><h4 className="text-sm font-bold text-[#202020]">Delivery Areas</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<textarea lang="ml" rows={3} value={lpgForm.areasMl} onChange={e=>{const value=e.target.value;setLpgForm(prev=>({...prev,areasMl:value}));}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /></label><label className="block min-w-0 text-xs font-bold text-slate-600">English<textarea lang="en" rows={3} value={lpgForm.areasEn} onChange={e=>{const value=e.target.value;setLpgForm(prev=>({...prev,areasEn:value}));}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /></label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<textarea lang="ta" rows={3} value={lpgForm.areasTa} onChange={e=>{const value=e.target.value;setLpgForm(prev=>({...prev,areasTa:value}));}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /></label></div></section><section className="space-y-2"><h4 className="text-sm font-bold text-[#202020]">Delivery Status</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block text-xs font-bold text-slate-600">Malayalam<input lang="ml" value={lpgForm.statusMl} onChange={e=>setLpgForm(prev=>({...prev,statusMl:e.target.value}))} className="mt-1 w-full rounded border border-slate-300 p-2 text-sm font-anek-malayalam" /></label><label className="block text-xs font-bold text-slate-600">English<input lang="en" value={lpgForm.statusEn} onChange={e=>setLpgForm(prev=>({...prev,statusEn:e.target.value}))} className="mt-1 w-full rounded border border-slate-300 p-2 text-sm font-anek-latin" /></label><label className="block text-xs font-bold text-slate-600">Tamil<input lang="ta" value={lpgForm.statusTa} onChange={e=>setLpgForm(prev=>({...prev,statusTa:e.target.value}))} className="mt-1 w-full rounded border border-slate-300 p-2 text-sm font-anek-tamil" /></label></div></section><section className="space-y-2"><h4 className="text-sm font-bold text-[#202020]">Additional Notes</h4><div className="grid grid-cols-1 md:grid-cols-3 gap-3"><label className="block min-w-0 text-xs font-bold text-slate-600">Malayalam<textarea lang="ml" rows={3} value={lpgForm.notesMl} onChange={e=>{const value=e.target.value;setLpgForm(prev=>({...prev,notesMl:value}));}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-malayalam" /></label><label className="block min-w-0 text-xs font-bold text-slate-600">English<textarea lang="en" rows={3} value={lpgForm.notesEn} onChange={e=>{const value=e.target.value;setLpgForm(prev=>({...prev,notesEn:value}));}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-latin" /></label><label className="block min-w-0 text-xs font-bold text-slate-600">Tamil<textarea lang="ta" rows={3} value={lpgForm.notesTa} onChange={e=>{const value=e.target.value;setLpgForm(prev=>({...prev,notesTa:value}));}} className="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-anek-tamil" /></label></div></section><div className="grid grid-cols-1 md:grid-cols-2 gap-3"><label className="block text-xs font-bold text-slate-600">Delivery Date / Day<input type="text" value={lpgForm.date} onChange={e=>setLpgForm(prev=>({...prev,date:e.target.value}))} className="mt-1 w-full rounded border border-slate-300 p-2 text-sm" /></label><label className="block text-xs font-bold text-slate-600">Contact Hotline (optional)<input type="tel" value={lpgForm.contact} onChange={e=>setLpgForm(prev=>({...prev,contact:e.target.value}))} className="mt-1 w-full rounded border border-slate-300 p-2 text-sm" /></label></div><button type="submit" disabled={isTranslatingForm} className="w-full rounded-lg bg-amber-500 px-4 py-3 font-bold text-slate-950 hover:bg-amber-600 disabled:opacity-50">{isTranslatingForm?"Translating…":editingId&&editingType==="lpg"?"Update LPG Schedule":"Publish LPG Schedule"}</button></form>
              </div>

              {/* List block */}
              <div className="bg-white rounded-lg p-6 border shadow-xs space-y-4">
                <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Flame className="w-5 h-5 text-amber-500" /> Current Seeding / Routes Scheduled ({lpgList.length})
                  </span>
                  <button 
                    type="button"
                    onClick={fetchLpg} 
                    className="text-[10px] text-blue-600 hover:underline font-bold"
                  >
                    Refresh List
                  </button>
                </h3>

                <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
                  {lpgList.length === 0 ? (
                    <div className="py-12 text-center text-slate-400">
                      No gas deliveries scheduling is loaded in filesystem.
                    </div>
                  ) : (
                    dateFolders<LpgDelivery>(lpgList, record => record.date, (item) => (
                      <div 
                        key={item.id} 
                        className="p-3 bg-slate-50 hover:bg-amber-50/20 border rounded-lg transition flex justify-between gap-2.5 items-start"
                      >
                        <div className="space-y-1">
                          <span className="inline-block text-[8px] font-black px-2 py-0.5 rounded uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                            {item.statusEn} (📅 {item.date})
                          </span>
                          <h4 className="font-extrabold text-slate-900 text-xs">
                            {item.agencyNameEn} <span className="text-slate-400 font-normal">| {item.agencyNameMl}</span>
                          </h4>
                          <p className="text-[11px] text-slate-600 leading-tight">
                            <strong className="text-amber-800">📍 Areas:</strong> {item.areasEn} 
                            <span className="block text-slate-400 text-[10px] font-medium font-sans">({item.areasMl})</span>
                          </p>
                          <p className="text-[10px] text-slate-405 font-mono">
                            ☎️ Support Number: {item.contact} 
                            {item.notesEn && <span className="block italic mt-0.5 text-slate-500">ℹ️ {item.notesEn}</span>}
                          </p>
                        </div>

                        <div className="flex flex-col gap-1.5 shrink-0">
                          <button type="button" onClick={()=>{setCardSourceId("lpg-"+item.id);setLegacyCardStudio(false);setActiveTab("card-generator");}} className="inline-flex items-center gap-1 rounded bg-[#202020] px-2 py-1.5 font-bold text-white" title="Design LPG card" aria-label="Design LPG card"><ImageIcon className="h-3.5 w-3.5"/> Card</button><button 
                            type="button"
                            onClick={() => handleStartEditLpg(item)} 
                            className="p-1.5 bg-slate-50 text-slate-700 rounded hover:bg-[#ffe500] hover:text-[#202020] border transition cursor-pointer"
                            title="Edit LPG Schedule"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button 
                            type="button"
                            onClick={() => handleDeleteLpg(item.id)} 
                            className="p-1.5 bg-red-50 text-red-700 rounded hover:bg-red-750 hover:text-white border border-red-200 transition cursor-pointer"
                            title="Delete LPG Schedule"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ==================== 9b. LOST & FOUND BOARD MANAGEMENT ==================== */}
        {activeTab === "shops" && <ShopManager />}
        {activeTab === "lostfound" && (
          <div className="space-y-6 animate-fade-in text-xs text-gray-800">
            <div className="border-b pb-4 flex justify-between items-center bg-white p-4 rounded-lg shadow-2xs border">
              <div>
                <span className="text-[10px] bg-rose-500 text-white font-extrabold px-2 py-0.5 rounded uppercase tracking-wider">
                  Community Listings
                </span>
                <h2 className="font-serif font-extrabold text-[#202020] text-xl mt-1">
                  Lost & Found Reports
                </h2>
                <p className="text-[10px] text-slate-500 mt-1">
                  Manage the public reported items board. Delete listings that are resolved, outdated, or violate guidelines.
                </p>
              </div>

              <button 
                type="button"
                onClick={fetchLostFound} 
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg transition text-[10px] cursor-pointer"
              >
                Refresh Board List
              </button>
            </div>

            {/* List block */}
            <div className="bg-white rounded-lg p-6 border shadow-xs space-y-4">
              <h3 className="font-serif font-bold text-[#282828] text-sm border-b pb-2 flex items-center justify-between">
                <span>Active Board Listings ({lostFoundList.length})</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[600px] overflow-y-auto pr-1">
                {lostFoundList.length === 0 ? (
                  <div className="col-span-full py-12 text-center text-slate-400">
                    No lost or found items are currently reported on the public board.
                  </div>
                ) : (
                  dateFolders<LostAndFoundItem>(lostFoundList, record => record.dateReported, (item) => (
                    <div 
                      key={item.id} 
                      className={`p-4 rounded-lg border-l-4 border bg-slate-50 hover:bg-rose-50/10 transition flex justify-between gap-4 items-start ${item.type === "lost" ? "border-rose-500 border-slate-200" : "border-emerald-500 border-slate-200"}`}
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex gap-2 items-center">
                          <span className={`text-[8px] font-black px-2 py-0.5 rounded uppercase tracking-wider border ${item.type === "lost" ? "bg-rose-100 text-rose-800 border-rose-200" : "bg-emerald-100 text-emerald-800 border-emerald-200"}`}>
                            {item.type}
                          </span>
                          <span className="text-[9px] text-slate-400 font-mono">
                            {new Date(item.dateReported).toLocaleDateString()}
                          </span>
                        </div>
                        
                        <div className="space-y-1 rounded-md bg-white p-2 border border-slate-100">
                          <p lang="ml" className="font-anek-malayalam font-bold text-sm text-slate-900">{item.itemTitleMl || "—"}</p>
                          <p lang="en" className="font-anek-latin font-semibold text-sm text-slate-800">{item.itemTitleEn || "—"}</p>
                          <p lang="ta" className="font-anek-tamil font-semibold text-sm text-slate-800">{item.itemTitleTa || "Tamil translation pending"}</p>
                        </div>
                        <div className="space-y-1 text-xs text-slate-600">
                          <strong className="font-anek-latin text-slate-700">Description</strong>
                          <p lang="ml" className="font-anek-malayalam">{item.descriptionMl || "—"}</p>
                          <p lang="en" className="font-anek-latin">{item.descriptionEn || "—"}</p>
                          <p lang="ta" className="font-anek-tamil">{item.descriptionTa || "Tamil translation pending"}</p>
                        </div>
                        <div className="space-y-1 text-xs text-slate-600">
                          <strong className="font-anek-latin text-slate-700">Location</strong>
                          <p lang="ml" className="font-anek-malayalam">{item.locationMl || "—"}</p>
                          <p lang="en" className="font-anek-latin">{item.locationEn || "—"}</p>
                          <p lang="ta" className="font-anek-tamil">{item.locationTa || "Tamil translation pending"}</p>
                        </div>
                        <p className="text-[10px] text-slate-500 font-bold">
                          Reporter: {item.reporterName} ({item.contactNumber})
                        </p>
                      </div>

                      <button 
                        type="button"
                        onClick={() => handleDeleteLostFound(item.id)} 
                        className="p-1.5 bg-red-50 text-red-700 rounded hover:bg-red-750 hover:text-white border border-red-200 transition cursor-pointer shrink-0 self-center"
                        title="Delete Report"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        )}

        {/* ==================== 10. AD CONTEXT MANAGEMENT ==================== */}
        {activeTab === "ads" && (
          <div className="space-y-6">
            <div className="bg-[#282828] text-slate-100 p-5 rounded-lg border shadow-sm">
              <h2 className="text-base font-serif font-bold text-yellow-400 flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-yellow-400" /> Dynamic Ads & Sponsors Management
              </h2>
              <p className="text-[11px] text-slate-300 mt-1 max-w-3xl leading-relaxed">
                Customize the promotional banner blocks displayed on the sides of the breaking news ticker on the main landing desk. Both ads can operate as a click-to-dial mobile link, click-to-chat WhatsApp message, custom web redirect, or a quick-share pop-up.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 rounded-lg bg-slate-100 p-2">
              <button type="button" onClick={() => setAdStudioTab("manage")} className={`rounded-lg px-4 py-2 text-sm font-bold ${adStudioTab === "manage" ? "bg-[#282828] text-white" : "bg-white text-slate-700"}`}>Carousel Manager</button>
              <button type="button" onClick={() => setAdStudioTab("maker")} className={`rounded-lg px-4 py-2 text-sm font-bold ${adStudioTab === "maker" ? "bg-[#282828] text-white" : "bg-white text-slate-700"}`}>Ad Maker</button>
            </div>
            {adStudioTab === "maker" && <div className="space-y-4">
              <label className="block max-w-sm text-sm font-bold">Add finished design to<select value={adMakerTarget} onChange={e => setAdMakerTarget(e.target.value as "leftSlides" | "rightSlides")} className="mt-1 block w-full rounded border p-2"><option value="leftSlides">Left Advertising Window</option><option value="rightSlides">Right Advertising Window</option></select></label>
              <AdMaker notify={triggerToast} onUse={(image, title) => {
                if (adSlides[adMakerTarget].length >= 5) { triggerToast("This window already has five slides. Remove a slide first."); return; }
                setAdSlides(previous => ({...previous, [adMakerTarget]: [...previous[adMakerTarget], {...blankCarouselSlide(), type: "image", image, titleEn: title}]}));
                setAdStudioTab("manage");
              }}/>
            </div>}
            {adStudioTab === "manage" && (            <section className="rounded-xl border border-blue-200 bg-white p-4 sm:p-6 space-y-4">
              <h3 className="font-bold text-lg text-[#282828]">Advertising Carousel Studio</h3>
              <p className="text-sm text-slate-600">Manage up to five independent slides in each advertisement window. Image and text-only slides can be mixed. Each slide may optionally open a website, phone dialer or WhatsApp when clicked; no visible button is added.</p>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              {(["leftSlides", "rightSlides"] as const).map(side => (
                <div key={side} className="min-w-0 space-y-3 rounded-lg border p-3">
                  <div className="flex justify-between items-center gap-2"><h4 className="font-bold text-[#282828]">{side === "leftSlides" ? "Left Advertising Window" : "Right Advertising Window"} ({adSlides[side].length}/5)</h4>
                  <button type="button" disabled={adSlides[side].length >= 5} onClick={() => setAdSlides(prev => ({...prev,[side]:[...prev[side],blankCarouselSlide()]}))} className="rounded bg-blue-700 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40">+ Add Slide</button></div>
                  {adSlides[side].map((slide, index) => (
                    <div key={index} className="space-y-3 rounded-lg border bg-slate-50 p-3">
                      <div className="flex items-center justify-between"><strong className="text-sm">Slide {index + 1}</strong><div className="flex gap-1">
                        <button type="button" disabled={index === 0} onClick={() => setAdSlides(prev => { const arr=[...prev[side]]; [arr[index-1],arr[index]]=[arr[index],arr[index-1]]; return {...prev,[side]:arr}; })} className="rounded border px-2 disabled:opacity-30">↑</button>
                        <button type="button" disabled={index === adSlides[side].length - 1} onClick={() => setAdSlides(prev => { const arr=[...prev[side]]; [arr[index+1],arr[index]]=[arr[index],arr[index+1]]; return {...prev,[side]:arr}; })} className="rounded border px-2 disabled:opacity-30">↓</button>
                        <button type="button" onClick={() => setAdSlides(prev => ({...prev,[side]:prev[side].filter((_,i)=>i!==index)}))} className="rounded border border-red-300 px-2 text-red-700">Remove</button>
                      </div></div>
                      <label className="block text-xs font-bold">Slide type<select value={slide.type} onChange={e => updateCarouselSlide(side,index,"type",e.target.value)} className="mt-1 block w-full rounded border p-2"><option value="image">Image banner</option><option value="text">Text-only banner</option></select></label>
                      {slide.type === "image" && <div className="space-y-2"><label className="block text-xs font-bold">Upload image<input type="file" accept="image/*" onChange={e => { if(e.target.files?.[0]) handleCarouselImage(side,index,e.target.files[0]); }} className="mt-1 block w-full text-xs" /></label><input type="text" placeholder="Or paste image URL" value={slide.image || ""} onChange={e => updateCarouselSlide(side,index,"image",e.target.value)} className="w-full rounded border p-2 text-xs" />{slide.image && <img src={slide.image} alt="Slide preview" className="h-24 w-full rounded bg-slate-200 object-contain" />}</div>}
                      {(["Ml","En","Ta"] as const).map(code => <div key={code} className="grid grid-cols-1 sm:grid-cols-2 gap-2"><label className="text-xs font-bold">Title ({code})<input lang={code === "Ml" ? "ml" : code === "Ta" ? "ta" : "en"} value={slide["title"+code] || ""} onChange={e => updateCarouselSlide(side,index,"title"+code,e.target.value)} className="mt-1 block w-full rounded border p-2" /></label><label className="text-xs font-bold">Subtitle ({code})<input lang={code === "Ml" ? "ml" : code === "Ta" ? "ta" : "en"} value={slide["subtitle"+code] || ""} onChange={e => updateCarouselSlide(side,index,"subtitle"+code,e.target.value)} className="mt-1 block w-full rounded border p-2" /></label></div>)}
                      <label className="block text-xs font-bold">Hidden click action<select value={slide.actionType || "none"} onChange={e => updateCarouselSlide(side,index,"actionType",e.target.value)} className="mt-1 block w-full rounded border p-2"><option value="none">None (not clickable)</option><option value="website">Open website</option><option value="phone">Call number</option><option value="whatsapp">WhatsApp chat</option></select></label>
                      {slide.actionType === "website" && <label className="block text-xs">Website URL<input type="url" value={slide.externalUrl || ""} onChange={e => updateCarouselSlide(side,index,"externalUrl",e.target.value)} className="mt-1 block w-full rounded border p-2" placeholder="https://example.com" /></label>}
                      {(slide.actionType === "phone" || slide.actionType === "whatsapp") && <label className="block text-xs">Phone number (international format)<input type="tel" value={slide.contact || ""} onChange={e => updateCarouselSlide(side,index,"contact",e.target.value)} className="mt-1 block w-full rounded border p-2" placeholder="+919876543210" /></label>}
                    </div>
                  ))}
                  {!adSlides[side].length && <p className="rounded border border-dashed p-4 text-center text-xs text-slate-500">No custom slides yet. Existing banner remains until a slide is added.</p>}
                </div>
              ))}</div>
              <p className="text-xs text-amber-700">Save all changes using the Save Advertising Configuration button below. Slides rotate automatically on the homepage.</p>
            </section>
            )}
            <form onSubmit={handleSaveAdConfig} className="space-y-8">
              <fieldset className="border rounded p-3 space-y-2"><legend className="font-semibold">Left advertisement Tamil text</legend><label className="block text-sm">Title (Tamil)<input lang="ta" value={adForm.leftAd.titleTa} onChange={e => setAdForm({...adForm, leftAd: {...adForm.leftAd, titleTa: e.target.value}})} className="block w-full min-w-0 max-w-full box-border rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm leading-relaxed font-anek-tamil focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 h-11" /></label><label className="block text-sm">Subtitle (Tamil)<input lang="ta" value={adForm.leftAd.subtitleTa} onChange={e => setAdForm({...adForm, leftAd: {...adForm.leftAd, subtitleTa: e.target.value}})} className="w-full border rounded p-2 font-anek-tamil" /></label></fieldset>
<fieldset className="border rounded p-3 space-y-2"><legend className="font-semibold">Right advertisement Tamil text</legend><label className="block text-sm">Title (Tamil)<input lang="ta" value={adForm.rightAd.titleTa} onChange={e => setAdForm({...adForm, rightAd: {...adForm.rightAd, titleTa: e.target.value}})} className="block w-full min-w-0 max-w-full box-border rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm leading-relaxed font-anek-tamil focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 h-11" /></label><label className="block text-sm">Subtitle (Tamil)<input lang="ta" value={adForm.rightAd.subtitleTa} onChange={e => setAdForm({...adForm, rightAd: {...adForm.rightAd, subtitleTa: e.target.value}})} className="w-full border rounded p-2 font-anek-tamil" /></label></fieldset>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* 1. LEFT SIDE AD BLOCK */}
                <div className="bg-white rounded-lg border p-6 shadow-xs space-y-5">
                  <div className="flex border-b pb-3 justify-between items-center bg-slate-50/50 -mx-6 -mt-6 p-4 rounded-t-lg">
                    <h3 className="font-serif font-black text-[#282828] text-sm flex items-center gap-1.5">
                      <span className="p-1 rounded bg-[#ffe500] text-[#282828] font-sans font-black text-[10px]">LEFT</span>
                      Left Side Ad Banner
                    </h3>
                    <span className="text-[10px] bg-slate-200 text-slate-700 px-2.5 py-0.5 rounded-full font-bold">Homepage Ticker Left</span>
                  </div>

                  {/* Lead contact and action style */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-505 mb-1">Contact number or email</label>
                      <input 
                        type="text" 
                        value={adForm.leftAd.contact} 
                        onChange={e => setAdForm({
                          ...adForm,
                          leftAd: { ...adForm.leftAd, contact: e.target.value }
                        })}
                        className="w-full border rounded p-2 text-xs font-mono" 
                        placeholder="Phone number or email address"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-505 mb-1">Click Action Style</label>
                      <select 
                        value={adForm.leftAd.actionType}
                        onChange={e => setAdForm({
                          ...adForm,
                          leftAd: { ...adForm.leftAd, actionType: e.target.value as any }
                        })}
                        className="w-full border rounded p-2 text-xs font-bold text-slate-700 bg-white"
                      >
                        <option value="share">Popup Contact Dial Card</option>
                        <option value="phone">Dial Directly (Phone Link)</option>
                        <option value="whatsapp">Direct WhatsApp Chat</option>
                        <option value="website">Custom Web URL Redirect</option>
                        <option value="email">Open email app</option>
                      </select>
                    </div>
                  </div>

                  {adForm.leftAd.actionType === "website" && (
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-505 mb-1">Destination Web URI (Redirect URL)</label>
                      <input 
                        type="url" 
                        value={adForm.leftAd.externalUrl} 
                        onChange={e => setAdForm({
                          ...adForm,
                          leftAd: { ...adForm.leftAd, externalUrl: e.target.value }
                        })}
                        className="w-full border rounded p-2 text-xs font-mono" 
                        placeholder="https://example.com"
                      />
                    </div>
                  )}

                  {/* LEFT IMAGE HANDLER */}
                  <div className="border rounded-lg p-4 bg-slate-50 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black uppercase text-slate-550 flex items-center gap-1">
                        <ImageIcon className="w-3.5 h-3.5 text-blue-500" /> Left Ad Banner Image
                      </span>
                      <div className="flex bg-white border rounded p-0.5 text-[9px] font-bold">
                        <button
                          type="button"
                          onClick={() => setLeftAdImgSourceMode("url")}
                          className={`px-2 py-0.5 rounded cursor-pointer ${leftAdImgSourceMode === "url" ? "bg-slate-900 text-white" : "text-slate-600"}`}
                        >
                          URL
                        </button>
                        <button
                          type="button"
                          onClick={() => setLeftAdImgSourceMode("upload")}
                          className={`px-2 py-0.5 rounded cursor-pointer ${leftAdImgSourceMode === "upload" ? "bg-slate-900 text-white" : "text-slate-600"}`}
                        >
                          Upload File
                        </button>
                      </div>
                    </div>

                    {leftAdImgSourceMode === "url" ? (
                      <input 
                        type="text" 
                        value={adForm.leftAd.image}
                        onChange={e => setAdForm({
                          ...adForm,
                          leftAd: { ...adForm.leftAd, image: e.target.value }
                        })}
                        className="w-full border rounded p-1.5 text-xs bg-white" 
                        placeholder="Image URL link (leave empty for custom typography banner)"
                      />
                    ) : (
                      <div 
                        onDragOver={(e) => { e.preventDefault(); setLeftAdDragging(true); }}
                        onDragLeave={() => setLeftAdDragging(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setLeftAdDragging(false);
                          if (e.dataTransfer.files?.[0]) handleLeftAdFileProcess(e.dataTransfer.files[0]);
                        }}
                        className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition flex flex-col items-center justify-center gap-1 bg-white ${leftAdDragging ? "border-sky-500 bg-sky-50" : "border-slate-300 hover:border-slate-400"}`}
                      >
                        <Upload className="w-6 h-6 text-slate-400" />
                        <span className="text-[10px] text-slate-500">Drag & Drop brand banner image or</span>
                        <label className="text-[10px] text-blue-600 font-bold hover:underline cursor-pointer">
                          Browse Local Storage
                          <input 
                            type="file" 
                            accept="image/*" 
                            onChange={(e) => {
                              if (e.target.files?.[0]) handleLeftAdFileProcess(e.target.files[0]);
                            }} 
                            className="hidden" 
                          />
                        </label>
                      </div>
                    )}

                    {adForm.leftAd.image && (
                      <div className="relative w-full h-16 bg-slate-900 rounded overflow-hidden mt-2">
                        <img 
                          src={adForm.leftAd.image} 
                          alt="Left Ad preview" 
                          className="w-full h-full object-cover opacity-90"
                          referrerPolicy="no-referrer"
                        />
                        <button
                          type="button"
                          onClick={() => setAdForm({ ...adForm, leftAd: { ...adForm.leftAd, image: "" } })}
                          className="absolute top-1 right-1 p-1 bg-red-800 text-white rounded-full hover:bg-red-700 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* LEFT MOCK MOCKUP PREVIEW */}
                  <div className="border border-yellow-250/50 bg-amber-50/15 p-4 rounded-lg space-y-2">
                    <h4 className="text-[9px] uppercase font-bold text-[#282828] flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" /> Live Miniature Preview (Left)
                    </h4>
                    <div className="h-10 bg-slate-950 rounded flex items-center px-4 justify-between select-none overflow-hidden relative">
                      {adForm.leftAd.image ? (
                        <div className="absolute inset-0">
                          <img 
                            src={adForm.leftAd.image} 
                            alt="Left ad cover" 
                            className="w-full h-full object-cover" 
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      ) : (
                        <span className="text-[9px] text-slate-400 italic mx-auto">No custom image uploaded (displays text fallback)</span>
                      )}
                    </div>
                  </div>

                </div>

                {/* 2. RIGHT SIDE AD BLOCK */}
                <div className="bg-white rounded-lg border p-6 shadow-xs space-y-5">
                  <div className="flex border-b pb-3 justify-between items-center bg-slate-50/50 -mx-6 -mt-6 p-4 rounded-t-lg">
                    <h3 className="font-serif font-black text-[#282828] text-sm flex items-center gap-1.5">
                      <span className="p-1 rounded bg-[#ffe500] text-[#282828] font-sans font-black text-[10px]">RIGHT</span>
                      Right Side Ad Banner
                    </h3>
                    <span className="text-[10px] bg-slate-200 text-slate-700 px-2.5 py-0.5 rounded-full font-bold">Homepage Ticker Right</span>
                  </div>

                  {/* Lead contact and action style */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-505 mb-1">Contact number or email</label>
                      <input 
                        type="text" 
                        value={adForm.rightAd.contact} 
                        onChange={e => setAdForm({
                          ...adForm,
                          rightAd: { ...adForm.rightAd, contact: e.target.value }
                        })}
                        className="w-full border rounded p-2 text-xs font-mono" 
                        placeholder="Phone number or email address"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-505 mb-1">Click Action Style</label>
                      <select 
                        value={adForm.rightAd.actionType}
                        onChange={e => setAdForm({
                          ...adForm,
                          rightAd: { ...adForm.rightAd, actionType: e.target.value as any }
                        })}
                        className="w-full border rounded p-2 text-xs font-bold text-slate-700 bg-white"
                      >
                        <option value="phone">Dial Directly (Phone Link)</option>
                        <option value="whatsapp">Direct WhatsApp Chat</option>
                        <option value="website">Custom Web URL Redirect</option>
                        <option value="email">Open email app</option>
                        <option value="share">Popup Contact Dial Card</option>
                      </select>
                    </div>
                  </div>

                  {adForm.rightAd.actionType === "website" && (
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-505 mb-1">Destination Web URI (Redirect URL)</label>
                      <input 
                        type="url" 
                        value={adForm.rightAd.externalUrl} 
                        onChange={e => setAdForm({
                          ...adForm,
                          rightAd: { ...adForm.rightAd, externalUrl: e.target.value }
                        })}
                        className="w-full border rounded p-2 text-xs font-mono" 
                        placeholder="https://example.com"
                      />
                    </div>
                  )}

                  {/* RIGHT IMAGE HANDLER */}
                  <div className="border rounded-lg p-4 bg-slate-50 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black uppercase text-slate-550 flex items-center gap-1">
                        <ImageIcon className="w-3.5 h-3.5 text-blue-500" /> Right Ad Banner Image
                      </span>
                      <div className="flex bg-white border rounded p-0.5 text-[9px] font-bold">
                        <button
                          type="button"
                          onClick={() => setRightAdImgSourceMode("url")}
                          className={`px-2 py-0.5 rounded cursor-pointer ${rightAdImgSourceMode === "url" ? "bg-slate-900 text-white" : "text-slate-600"}`}
                        >
                          URL
                        </button>
                        <button
                          type="button"
                          onClick={() => setRightAdImgSourceMode("upload")}
                          className={`px-2 py-0.5 rounded cursor-pointer ${rightAdImgSourceMode === "upload" ? "bg-slate-900 text-white" : "text-slate-600"}`}
                        >
                          Upload File
                        </button>
                      </div>
                    </div>

                    {rightAdImgSourceMode === "url" ? (
                      <input 
                        type="text" 
                        value={adForm.rightAd.image}
                        onChange={e => setAdForm({
                          ...adForm,
                          rightAd: { ...adForm.rightAd, image: e.target.value }
                        })}
                        className="w-full border rounded p-1.5 text-xs bg-white" 
                        placeholder="Image URL link (leave empty for custom typography banner)"
                      />
                    ) : (
                      <div 
                        onDragOver={(e) => { e.preventDefault(); setRightAdDragging(true); }}
                        onDragLeave={() => setRightAdDragging(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setRightAdDragging(false);
                          if (e.dataTransfer.files?.[0]) handleRightAdFileProcess(e.dataTransfer.files[0]);
                        }}
                        className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition flex flex-col items-center justify-center gap-1 bg-white ${rightAdDragging ? "border-sky-500 bg-sky-50" : "border-slate-300 hover:border-slate-400"}`}
                      >
                        <Upload className="w-6 h-6 text-slate-400" />
                        <span className="text-[10px] text-slate-500">Drag & Drop brand banner image or</span>
                        <label className="text-[10px] text-blue-600 font-bold hover:underline cursor-pointer">
                          Browse Local Storage
                          <input 
                            type="file" 
                            accept="image/*" 
                            onChange={(e) => {
                              if (e.target.files?.[0]) handleRightAdFileProcess(e.target.files[0]);
                            }} 
                            className="hidden" 
                          />
                        </label>
                      </div>
                    )}

                    {adForm.rightAd.image && (
                      <div className="relative w-full h-16 bg-slate-900 rounded overflow-hidden mt-2">
                        <img 
                          src={adForm.rightAd.image} 
                          alt="Right Ad preview" 
                          className="w-full h-full object-cover opacity-90"
                          referrerPolicy="no-referrer"
                        />
                        <button
                          type="button"
                          onClick={() => setAdForm({ ...adForm, rightAd: { ...adForm.rightAd, image: "" } })}
                          className="absolute top-1 right-1 p-1 bg-red-800 text-white rounded-full hover:bg-red-700 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* RIGHT MOCK MOCKUP PREVIEW */}
                  <div className="border border-yellow-250/50 bg-amber-50/15 p-4 rounded-lg space-y-2">
                    <h4 className="text-[9px] uppercase font-bold text-[#282828] flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" /> Live Miniature Preview (Right)
                    </h4>
                    <div className="h-10 bg-slate-950 rounded flex items-center px-4 justify-between select-none overflow-hidden relative">
                      {adForm.rightAd.image ? (
                        <div className="absolute inset-0">
                          <img 
                            src={adForm.rightAd.image} 
                            alt="Right ad cover" 
                            className="w-full h-full object-cover" 
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      ) : (
                        <span className="text-[9px] text-slate-400 italic mx-auto">No custom image uploaded (displays text fallback)</span>
                      )}
                    </div>
                  </div>

                </div>

              </div>

              {/* Translation note */}
              {autoTranslateOnSubmit && (
                <div className="bg-emerald-50 text-emerald-800 text-[10px] p-3 rounded-lg border border-emerald-200/50 flex items-center gap-2 max-w-xl mx-auto">
                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <strong>Gemini AI Automatic Translations:</strong> Type your title or subtitle in English, and Gemini AI will automatically translate to Malayalam when you click "Save Ad Layout"!
                  </div>
                </div>
              )}

              {/* Action bar and save button */}
              <div className="flex justify-center border-t pt-6 bg-slate-50 p-4 rounded-b-lg -mx-6 -mb-6 mt-8">
                <button
                  type="submit"
                  disabled={isTranslatingForm}
                  className="px-8 py-3 bg-[#ffe500] hover:bg-slate-900 hover:text-white text-[#282828] font-black rounded-lg transition duration-200 uppercase tracking-widest text-xs shadow-md border cursor-pointer flex items-center gap-2 disabled:opacity-50"
                >
                  {isTranslatingForm ? (
                    <>
                      <Sparkles className="w-4 h-4 animate-spin" /> Translating & Saving...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" /> Save Ad Configurations Live
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        )}
        {activeTab === "card-generator" && (<div className="space-y-3">
          <div className="flex flex-wrap gap-2"><button type="button" onClick={()=>setLegacyCardStudio(false)} className={"rounded-lg px-4 py-2 text-sm font-bold "+(!legacyCardStudio?"bg-[#202020] text-white":"bg-white border")}>Custom Card Studio</button><button type="button" onClick={()=>setLegacyCardStudio(true)} className={"rounded-lg px-4 py-2 text-sm font-bold "+(legacyCardStudio?"bg-[#202020] text-white":"bg-white border")}>Freeform & Classic Designer</button></div>
          {!legacyCardStudio ? <React.Suspense fallback={<p>Loading Card Studio…</p>}><AdminCardStudio key={cardSourceId} initialSource={cardSourceId} newsList={newsList} opinionsList={opinionsList} eventsList={eventsList} photosList={photosList} noticesList={noticesList} lpgList={lpgList} busRoutesList={busRoutesList}/></React.Suspense> : <SocialCardGenerator
            newsList={newsList}
            opinionsList={opinionsList}
            eventsList={eventsList}
            photosList={photosList}
            noticesList={noticesList}
            lpgList={lpgList}
            triggerToast={triggerToast}
          />}</div>
        )}

      </main>

      {/* Delete confirmation state modal backdrop */}
      <AnimatePresence>
        {deleteConfirm && (
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 z-[999]">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              role="alertdialog" aria-modal="true" aria-labelledby="admin-delete-title" aria-describedby="admin-delete-description" className="bg-white rounded-2xl shadow-2xl p-6 sm:p-8 max-w-md w-full border border-slate-200 text-sm text-slate-800"
            >
              <div className="flex items-center gap-2.5 text-slate-900 border-b pb-1.5 font-bold text-sm mb-2">
                <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
                <span id="admin-delete-title">{deleteConfirm.title}</span>
              </div>
              <p id="admin-delete-description" className="text-slate-600 leading-relaxed mb-6">{deleteConfirm.message}</p>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  onClick={deleteConfirm.onConfirm}
                  className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white font-bold rounded-xl cursor-pointer transition flex items-center gap-1.5 shadow-sm"
                >
                  Delete Live Entry
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
