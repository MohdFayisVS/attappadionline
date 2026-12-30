import React, { useEffect, useMemo, useRef, useState } from "react";

type Stop = { id: string; en: string; ml: string; ta?: string };
type Props = { stops: Stop[]; selectedStop: string; onSelectStop: (id: string) => void; lang: "en" | "ml" | "ta"; isAdmin?: boolean };
type Position = { lat: number; lon: number; kind: "station" | "stop" | "place"; name: string; source: string };
type Layer = { clearLayers: () => void; addTo: (map: MapInstance) => Layer };
type Marker = { addTo: (layer: Layer) => Marker; on: (event: string, callback: (event?: { latlng?: { lat: number; lng: number } }) => void) => Marker; bindTooltip: (text: string, options?: Record<string, unknown>) => Marker; dragging?: { enable: () => void }; getLatLng?: () => { lat: number; lng: number } };
type MapInstance = { scrollWheelZoom: { enable: () => void }; dragging: { enable: () => void }; setView: (point: [number, number], zoom: number) => MapInstance; remove: () => void; invalidateSize: () => void; fitBounds: (bounds: [number, number][], options?: Record<string, unknown>) => void; on: (event: string, callback: (event: { latlng: { lat: number; lng: number } }) => void) => MapInstance; off: (event: string) => MapInstance };
type Leaflet = {
  map: (element: HTMLElement) => MapInstance;
  layerGroup: () => Layer;
  tileLayer: (url: string, options: Record<string, unknown>) => { addTo: (map: MapInstance) => void };
  circleMarker: (point: [number, number], options: Record<string, unknown>) => Marker;
  marker: (point: [number, number], options?: Record<string, unknown>) => Marker;
};
declare global { interface Window { L?: Leaflet } }
// Curated geographic reference points, checked against named mapped features and stop listings.
// Localities/landmarks are explicitly approximate; do not treat them as boarding platforms.
// The public map is deterministic across devices. Unresolved stations are not guessed.
const KNOWN_PLACES: Record<string, Position> = {
  KOZHIKODE: { lat: 11.2594, lon: 75.78255, kind: "station", name: "Kozhikode KSRTC terminal", source: "https://mapcarta.com/W836324193" },
  MANJERI: { lat: 11.11986, lon: 76.12023, kind: "station", name: "Old Bus Stand, Manjeri", source: "https://mapcarta.com/N11274423076" },
  GURUVAYUR: { lat: 10.59333, lon: 76.04386, kind: "station", name: "Guruvayur Private Bus Stand", source: "https://mapcarta.com/N1166965746" },
  THRISSUR: { lat: 10.51768, lon: 76.21046, kind: "station", name: "Thrissur KSRTC station", source: "https://mapcarta.com/W241740100" },
  KOTTAYAM: { lat: 9.58539, lon: 76.52396, kind: "station", name: "Kottayam KSRTC terminal", source: "https://mapcarta.com/W402091474" },
  KATTAPPANA: { lat: 9.76786, lon: 77.10745, kind: "station", name: "Kattappana KSRTC stand", source: "https://mapcarta.com/W285900095" },
  SHORNUR: { lat: 10.76342, lon: 76.26995, kind: "station", name: "Shornur Bus Stand", source: "https://mapcarta.com/W378077567" },
  CHERPULASSERY: { lat: 10.87827, lon: 76.31265, kind: "station", name: "Cherpulassery Municipal Bus Stand", source: "https://mapcarta.com/W371454300" },
  PERINTHALMANNA: { lat: 10.97624, lon: 76.22355, kind: "stop", name: "Perinthalmanna bus stop", source: "https://mapcarta.com/N4062175602" },
  PALAKKAD: { lat: 10.76781, lon: 76.64918, kind: "stop", name: "Palakkad KSRTC stand stop", source: "https://mapcarta.com/N1989446767" },
  MANNARKKAD: { lat: 10.99203, lon: 76.45505, kind: "station", name: "Mannarkkad Bus Stand", source: "https://mapcarta.com/N10181834107" },
  MUKKALI: { lat: 11.061363, lon: 76.539391, kind: "stop", name: "Mukkali Bus Stop (3G6Q+GQR)", source: "https://www.google.com/maps/search/?api=1&query=Mukkali+Bus+Stop&query_place_id=ChIJ-X0gHx2BqDsR0nqnQwtbGCs" },
  // Midpoint of the two opposite-direction platforms listed at Chemanur.
  CHEMMANUR: { lat: 11.0749215, lon: 76.5621555, kind: "stop", name: "Chemmanur bus stop (both directions)", source: "https://buspe.app/in/kerala-ksrtc/stops/chemanur-27467" },
  THAVALAM: { lat: 11.094538, lon: 76.595922, kind: "place", name: "Thavalam main junction (3HVW+R97)", source: "https://www.google.com/maps/search/?api=1&query=Thavalam+Junction&query_place_id=ChIJ564_GJmHqDsRrgxdLDecxD4" },
  GOOLIKKADAVU: { lat: 11.095613, lon: 76.641734, kind: "stop", name: "Goolikkadavu Bus Stop (3JWR+6MX)", source: "https://www.google.com/maps/search/?api=1&query=Goolikkadavu+Bus+Stop&query_place_id=ChIJfcLZQL-JqDsRRFSKI5ZQTT4" },
  AGALI: { lat: 11.10571, lon: 76.65476, kind: "place", name: "Agali locality, Attappadi", source: "https://mapcarta.com/35267178" },
  JELLIPPARA: { lat: 11.061738, lon: 76.603516, kind: "place", name: "Jellippara Mount Carmel school area (3J63+MCR)", source: "https://www.google.com/maps/search/?api=1&query=Mount+Carmel+High+School+Jellippara&query_place_id=ChIJi5o66ZiHqDsRRs-7WcgmgpA" },
  PALOOR: { lat: 11.12553, lon: 76.58199, kind: "place", name: "Paloor Ayurveda dispensary area", source: "https://mapcarta.com/W1080175259" },
  PUDUR: { lat: 11.15397, lon: 76.64492, kind: "place", name: "Pudur Panchayat office area, Attappadi", source: "https://mapcarta.com/W858193251" },
  CHITTUR: { lat: 11.06294, lon: 76.65167, kind: "place", name: "Chittur locality, Attappadi (not Chittur municipality)", source: "https://www.geonames.org/11460742/chittur.html" },
  MULLI: { lat: 11.214637, lon: 76.731516, kind: "place", name: "Mulli border checkpost area (6P7J+VJ2)", source: "https://www.waze.com/live-map/directions/in/kl/mulli/kerala-border-police-check-post-and-tourist-protection-centre?to=place.ChIJM96u2geOqDsRp98LSfhaOqY" },
  SHOLAYUR: { lat: 11.06136, lon: 76.7002, kind: "place", name: "Sholayur village, Attappadi", source: "https://mapcarta.com/N11396808654" },
  ANAIKKATTY: { lat: 11.11665, lon: 76.74709, kind: "stop", name: "Anaikatti border bus stop", source: "https://mapcarta.com/N13004501964" },
  METTUPALAYAM: { lat: 11.30248, lon: 76.93765, kind: "station", name: "Mettupalayam Bus Stand", source: "https://mapcarta.com/W866443926" },
  COIMBATORE: { lat: 11.01646, lon: 76.96932, kind: "station", name: "Gandhipuram Town Bus Stand, Coimbatore", source: "https://mapcarta.com/W66252745" },
  // December 31 through-service stops: source links identify named bus stops on the exact routes.
  KONGAD: { lat: 10.85416, lon: 76.52136, kind: "station", name: "Kongad Bus Stand", source: "https://mapcarta.com/N9481321260" },
  UMMANAZHI: { lat: 10.895629, lon: 76.493577, kind: "stop", name: "Ummanazhi bus stop (both directions)", source: "https://buspe.app/in/kerala-ksrtc/stops/ummanazhi-34332" },
  CHAVADIYUR: { lat: 11.1562015, lon: 76.666892, kind: "stop", name: "Chavadiyur bus stop (both directions)", source: "https://buspe.app/in/kerala-ksrtc/stops/chavadiyur-39628" },
  THADAGAM: { lat: 11.0811, lon: 76.86719, kind: "stop", name: "Thadagam bus stop", source: "https://buspe.app/in/kerala-ksrtc/stops/thadagam-15900" },
  THUDIYALUR: { lat: 11.08001, lon: 76.9417, kind: "stop", name: "Thudiyalur bus stop", source: "https://buspe.app/in/kerala-ksrtc/stops/thudiyallur-12534" },
  MOOLAGANGAL: { lat: 11.0413, lon: 76.77699, kind: "stop", name: "Moolagangal bus stop", source: "https://buspe.app/in/kerala-ksrtc/stops/moolagangal-26032" },
  SWARNAGADHA: { lat: 11.15485, lon: 76.60826, kind: "stop", name: "Swarnagadha bus stop", source: "https://buspe.app/in/kerala-ksrtc/stops/swarnagadha-30956" },
  KOTTATHARA: { lat: 11.131512, lon: 76.684609, kind: "place", name: "Kottathara–Chanthakkada market area (4MJM+JR5)", source: "https://www.google.com/maps/search/?api=1&query=Chanthakkada+Kottathara&query_place_id=ChIJAQAAANWIqDsRmfC6u1qhflg" },
  PATTAMBI: { lat: 10.80127, lon: 76.17912, kind: "station", name: "Pattambi Bus Stand", source: "https://mapcarta.com/N3872826044" },
  PALA: { lat: 9.71477, lon: 76.68862, kind: "stop", name: "Pala KSRTC station stop", source: "https://mapcarta.com/N13469750510" },
  KUNNAMKULAM: { lat: 10.65085, lon: 76.06973, kind: "station", name: "Kunnamkulam Bus Stand", source: "https://mapcarta.com/N8334434124" },
  THEKUPANA: { lat: 11.14389, lon: 76.58349, kind: "place", name: "Thekkuppana school area, Attappadi", source: "https://mapcarta.com/W837023790" },
  KARARA: { lat: 11.05878, lon: 76.62064, kind: "place", name: "Karara Post Office area", source: "https://mapcarta.com/N8921306607" },
  KALKANDI: { lat: 11.0659, lon: 76.55106, kind: "place", name: "Kalkandi village, Attappadi", source: "https://mapcarta.com/N1681812870" },
  MUNDAMPARA: { lat: 11.05071, lon: 76.61253, kind: "place", name: "Mundanpara Milk Society area", source: "https://mapcarta.com/N8921249227" },
  THAMARASSERY: { lat: 11.40905, lon: 75.93545, kind: "station", name: "Thamarassery KSRTC stand", source: "https://mapcarta.com/W716042436" },
  MUKKAM: { lat: 11.31969, lon: 75.99798, kind: "station", name: "Mukkam New Bus Stand", source: "https://mapcarta.com/W803429537" },
  AREEKODE: { lat: 11.23467, lon: 76.0512, kind: "station", name: "Areekode bus station", source: "https://mapcarta.com/W478386255" },
  MELATTUR: { lat: 11.05975, lon: 76.27372, kind: "station", name: "Melattur Bus Stand", source: "https://mapcarta.com/W377571184" },
  VADAKKENCHERRY: { lat: 10.58941, lon: 76.47997, kind: "station", name: "Vadakkencherry Bus Stand, Palakkad", source: "https://mapcarta.com/W485459274" },
  PUTHUKKAD: { lat: 10.42181, lon: 76.26963, kind: "stop", name: "Pudukad Bus Stop, Thrissur", source: "https://mapcarta.com/N8862826174" },
  CHALAKUDY: { lat: 10.3015, lon: 76.33295, kind: "station", name: "Chalakudy KSRTC stand", source: "https://mapcarta.com/W799107339" },
  ANGAMALY: { lat: 10.19585, lon: 76.38655, kind: "station", name: "Angamaly Bus Stand", source: "https://mapcarta.com/N7227156494" },
  PERUMBAVOOR: { lat: 10.11064, lon: 76.48283, kind: "station", name: "Perumbavoor KSRTC stand", source: "https://mapcarta.com/W366273278" },
  MUVATTUPUZHA: { lat: 9.97719, lon: 76.58002, kind: "station", name: "Muvattupuzha KSRTC stand", source: "https://mapcarta.com/W801342073" },
  THODUPUZHA: { lat: 9.89448, lon: 76.71574, kind: "station", name: "Thodupuzha KSRTC stand", source: "https://mapcarta.com/W1026012346" },
  PONKUNNAM: { lat: 9.56787, lon: 76.75268, kind: "station", name: "Ponkunnam KSRTC depot", source: "https://mapcarta.com/W320925006" },
  PANDIKKAD: { lat: 11.09502, lon: 76.2219, kind: "station", name: "Pandikkad Bus Stand", source: "https://mapcarta.com/W377569025" },
  ALANALLUR: { lat: 11.00708, lon: 76.35219, kind: "station", name: "Alanallur bus stand", source: "https://mapcarta.com/N9123553246" },
  VALLUVAMBRAM: { lat: 11.12736, lon: 76.04456, kind: "place", name: "Valluvambram Junction, Malappuram", source: "https://mapcarta.com/N9015818886" },
  KONDOTTY: { lat: 11.14595, lon: 75.96328, kind: "station", name: "Kondotty Bus Stand, Malappuram", source: "https://mapcarta.com/W467555277" },
  RAMANATTUKARA: { lat: 11.17866, lon: 75.86511, kind: "stop", name: "Ramanattukara Bus Stand", source: "https://mapcarta.com/N9087347346" },
  KALLADIKODE: { lat: 10.89638, lon: 76.53699, kind: "stop", name: "Kalladikode Deepa bus stop", source: "https://mapcarta.com/N9085962195" },
  POLLACHI: { lat: 10.66141, lon: 77.0064, kind: "station", name: "Pollachi New Bus Stand", source: "https://mapcarta.com/W654291587" },
  VALPARAI: { lat: 10.32255, lon: 76.94956, kind: "station", name: "Valparai TNSTC Bus Stand", source: "https://mapcarta.com/W1466804516" },
  KOOTHATTUKULAM: { lat: 9.86334, lon: 76.59267, kind: "station", name: "Koothattukulam KSRTC stand", source: "https://mapcarta.com/W1001631367" },
};
const MANUAL_KEY = "attappadi_osm_manual_positions_v2";
type ManualEntry = { lat: number; lon: number; nameEn: string; nameMl: string; nameTa: string };
function loadManual(): Record<string, ManualEntry> { try { return JSON.parse(localStorage.getItem(MANUAL_KEY) || "{}"); } catch { return {}; } }
const label = (lang: Props["lang"], en: string, ml: string, ta: string) => lang === "ml" ? ml : lang === "ta" ? ta : en;

function cleanName(value: string): string {
  const normalized = value.toUpperCase().replace(/[^A-Z]/g, "");
  const aliases: Record<string,string> = {
    ANAIKATTY:"ANAIKKATTY", ANAIKATTI:"ANAIKKATTY", ANAIKKATTI:"ANAIKKATTY", ANAKKATTI:"ANAIKKATTY", ANAKKATTY:"ANAIKKATTY", ANAKATTI:"ANAIKKATTY", ANAKATTY:"ANAIKKATTY",
    MANNARKAD:"MANNARKKAD", MANNARGHAT:"MANNARKKAD", GULIKKADAVU:"GOOLIKKADAVU", GULIKADAVU:"GOOLIKKADAVU", GOOLIKADAVU:"GOOLIKKADAVU",
    SHORANUR:"SHORNUR", CHERPPULASSERY:"CHERPULASSERY", CHERUPULASSERY:"CHERPULASSERY", JELLIPARA:"JELLIPPARA", TAVALAM:"THAVALAM", SHOLAYOOR:"SHOLAYUR", PUTHUR:"PUDUR", CHITTOOR:"CHITTUR",
    THEKKUPANA:"THEKUPANA", THEKKUPPANA:"THEKUPANA", MUNDANPARA:"MUNDAMPARA", KALKANDY:"KALKANDI", KALKATTY:"KALKANDI",
    ANGAMALI:"ANGAMALY", ALANALLUR:"ALANALLUR", ALANALLURE:"ALANALLUR", AREECODE:"AREEKODE", CHALAKKUDY:"CHALAKUDY", VADAKKANCHERRY:"VADAKKENCHERRY", PUDUKAD:"PUTHUKKAD", PUTHUKAD:"PUTHUKKAD",
    MUVATTUPUZHA:"MUVATTUPUZHA", KOOTHATUKULAM:"KOOTHATTUKULAM", KOOTTATTUKULAM:"KOOTHATTUKULAM", GURUVAYOOR:"GURUVAYUR", PALAI:"PALA", PALAKAD:"PALAKKAD", METTUPALAYM:"METTUPALAYAM", KATTAPANA:"KATTAPPANA"
  };
  return aliases[normalized] || normalized;
}
function escapeTooltip(text: string): string {
  return text.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] || c));
}
function loadLibrary(): Promise<Leaflet> {
  if (window.L) return Promise.resolve(window.L);
  if (!document.querySelector('link[data-attappadi-leaflet]')) {
    const css = document.createElement("link");
    css.rel = "stylesheet"; css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    css.dataset.attappadiLeaflet = "true"; document.head.appendChild(css);
  }
  return new Promise((resolve, reject) => {
    let script = document.querySelector('script[data-attappadi-leaflet]') as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.dataset.attappadiLeaflet = "true";
      document.head.appendChild(script);
    }
    const timer = window.setTimeout(() => reject(new Error("Map library timed out")), 15000);
    const done = () => { window.clearTimeout(timer); if (window.L) resolve(window.L); else reject(new Error("Map library unavailable")); };
    script.addEventListener("load", done, { once: true });
    script.addEventListener("error", () => { window.clearTimeout(timer); reject(new Error("Map library unavailable")); }, { once: true });
    if (window.L) done();
  });
}
export default function BusStopOSMMap({ stops, selectedStop, onSelectStop, lang, isAdmin = false }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapInstance | null>(null);
  const layerRef = useRef<Layer | null>(null);
  const onSelectRef = useRef(onSelectStop);
  onSelectRef.current = onSelectStop;
  const [ready, setReady] = useState(false);
  const [manual, setManual] = useState<Record<string, ManualEntry>>(() => isAdmin ? loadManual() : {});
  const [editMode, setEditMode] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [editStop, setEditStop] = useState("");
  const saveManual = (updated: Record<string, ManualEntry>) => { setManual(updated); localStorage.setItem(MANUAL_KEY, JSON.stringify(updated)); };
  const positions = useMemo<Record<string, Position>>(() => Object.fromEntries(stops.flatMap(stop => {
    const found = KNOWN_PLACES[cleanName(stop.id)] || KNOWN_PLACES[cleanName(stop.en)];
    return found ? [[stop.id, found] as const] : [];
  })), [stops]);
  const [error, setError] = useState("");
  const available = useMemo(() => stops.filter(s => (isAdmin && manual[s.id]) || positions[s.id]), [stops, positions, manual, isAdmin]);
  const unmapped = stops.filter(stop => !positions[stop.id] && !(isAdmin && manual[stop.id]));
  const mappedTransit = available.filter(stop => positions[stop.id]?.kind === "station" || positions[stop.id]?.kind === "stop").length;
  const selectedPoint = positions[selectedStop];
  const selectedChoice = stops.find(stop => stop.id === selectedStop);
  const selectedPreview = isAdmin ? manual[selectedStop] : undefined;

  useEffect(() => {
    let mounted = true;
    loadLibrary().then(L => {
      if (!mounted || !container.current) return;
      const map = L.map(container.current).setView([11.05, 76.58], 10);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
        maxZoom: 19
      }).addTo(map);
      // Disable scroll-wheel zoom to prevent accidental zoom while selecting stations.
      // Users may still use the standard map zoom buttons and touch gestures.
      map.dragging.enable();
      mapRef.current = map;
      layerRef.current = L.layerGroup().addTo(map);
      setReady(true);
      window.setTimeout(() => map.invalidateSize(), 150);
    }).catch(() => { if (mounted) setError("Unable to load map tiles."); });
    return () => { mounted = false; mapRef.current?.remove(); mapRef.current = null; layerRef.current = null; };
  }, []);

  useEffect(() => {
    if (!ready || !mapRef.current || !isAdmin || !editMode || !placing || !editStop) return;
    const map = mapRef.current;
    map.on("click", event => {
      const stop = stops.find(item => item.id === editStop);
      if (!stop) return;
      const old = manual[editStop];
      saveManual({ ...manual, [editStop]: { lat: event.latlng.lat, lon: event.latlng.lng, nameEn: old?.nameEn || stop.en, nameMl: old?.nameMl || stop.ml, nameTa: old?.nameTa || "" } });
      setPlacing(false);
    });
    return () => { map.off("click"); };
  }, [ready, isAdmin, editMode, placing, editStop, manual, stops]);

  useEffect(() => {
    if (!ready || !window.L || !layerRef.current || !mapRef.current) return;
    const layer = layerRef.current;
    layer.clearLayers();
    available.forEach(stop => {
      const override = isAdmin ? manual[stop.id] : undefined;
      const mapped = positions[stop.id];
      const point = override || mapped;
      if (!point) return;
      const selected = stop.id === selectedStop;
      const title = lang === "ta" ? (override?.nameTa?.trim() || stop.ta || stop.en) : lang === "ml" ? (override?.nameMl?.trim() || stop.ml || stop.en) : (override?.nameEn?.trim() || stop.en);
      const draggable = isAdmin && editMode;
      const marker = draggable ? window.L!.marker([point.lat, point.lon], { draggable: true }) : window.L!.circleMarker([point.lat, point.lon], {
        radius: selected ? 10 : 7, weight: 3,
        color: selected ? "#202020" : mapped?.kind === "place" ? "#b77910" : "#527b23",
        fillColor: selected ? "#ffe500" : mapped?.kind === "place" ? "#fff7cd" : "#cce7a1", fillOpacity: 1
      });
      marker.addTo(layer).bindTooltip(escapeTooltip(title), { direction: "top" })
        .on("click", () => { if (draggable) setEditStop(stop.id); else onSelectRef.current(stop.id); });
      if (draggable) marker.on("dragend", () => {
        const location = marker.getLatLng?.(); if (!location) return;
        saveManual({ ...manual, [stop.id]: { lat: location.lat, lon: location.lng, nameEn: override?.nameEn || stop.en, nameMl: override?.nameMl || stop.ml, nameTa: override?.nameTa || "" } });
      });
    });
    // Keep the visitor’s current zoom and center unchanged when selecting a station.
    // The map starts at a stable regional view; subsequent marker/data updates only redraw dots.
  }, [ready, positions, selectedStop, available, manual, isAdmin, editMode, lang]);

  return <section className="space-y-2" aria-label="OpenStreetMap bus stops">
    {isAdmin && <div className="rounded-lg border border-slate-300 p-3 space-y-3 bg-slate-50">
      <button type="button" onClick={() => { setEditMode(!editMode); setPlacing(false); }} className="rounded bg-[#202020] px-3 py-2 text-white text-sm font-bold">{editMode ? "Close Map Editor" : "Manage Map Locations"}</button>
      {editMode && <div className="space-y-2 text-sm">
        <p>Select a station, then click Place on Map or drag its marker. Changes are saved as a local admin preview in this browser; public coordinates are shared reference data.</p>
        <select value={editStop} onChange={e => setEditStop(e.target.value)} className="w-full border rounded p-2"><option value="">Select station</option>{stops.map(stop => <option key={stop.id} value={stop.id}>{lang === "ta" ? (manual[stop.id]?.nameTa || stop.ta || stop.en) : lang === "ml" ? (manual[stop.id]?.nameMl || stop.ml) : stop.en}</option>)}</select>
        {editStop && (() => { const stop = stops.find(item => item.id === editStop); if (!stop) return null; const current = manual[editStop]; const update = (field: "nameEn" | "nameMl" | "nameTa", value: string) => { const point = current || positions[editStop]; if (!point) return; saveManual({ ...manual, [editStop]: { lat: point.lat, lon: point.lon, nameEn: current?.nameEn || stop.en, nameMl: current?.nameMl || stop.ml, nameTa: current?.nameTa || "", [field]: value } }); }; return <div className="space-y-2">
          {(["nameMl", "nameEn", "nameTa"] as const).map((field, index) => <label key={field} className="block">{["Malayalam", "English", "Tamil"][index]} name<input lang={["ml", "en", "ta"][index]} className="block w-full border rounded p-2" value={current?.[field] ?? (field === "nameMl" ? stop.ml : field === "nameEn" ? stop.en : stop.ta || "")} onChange={e => update(field, e.target.value)} /></label>)}
          <div className="flex gap-2 flex-wrap"><button type="button" onClick={() => setPlacing(true)} className="bg-amber-500 text-black rounded px-3 py-2 font-bold">{placing ? "Click the map to place station…" : "Place on Map"}</button><button type="button" onClick={() => { const updated = { ...manual }; delete updated[editStop]; saveManual(updated); }} className="border rounded px-3 py-2">Reset station override</button></div>
          {current && <p className="text-xs">Latitude: {current.lat.toFixed(6)} · Longitude: {current.lon.toFixed(6)}</p>}
        </div>; })()}
      </div>}
    </div>}
    <div ref={container} className="h-[360px] sm:h-[460px] w-full rounded-lg border border-slate-200" />
    <p className="text-xs font-semibold">{label(lang, "Tap a station dot to see its bus timetable", "ബസ് സമയക്രമം കാണാൻ മാപ്പിലെ സ്റ്റേഷൻ അടയാളം തിരഞ്ഞെടുക്കുക", "பேருந்து நேர அட்டவணையைக் காண வரைபடத்தில் நிறுத்தத்தைத் தேர்ந்தெடுக்கவும்")}</p>
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold text-[#303030]">
      <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-full border-2 border-[#527b23] bg-[#cce7a1]" />{label(lang, "Mapped stop / stand", "മാപ്പിലെ ബസ് സ്റ്റോപ്പ് / സ്റ്റാൻഡ്", "பஸ் நிறுத்தம் / நிலையம்")}</span>
      <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-full border-2 border-[#b77910] bg-[#fff7cd]" />{label(lang, "Approximate area", "ഏകദേശ സ്ഥലം", "தோராயமான இடம்")}</span>
    </div>
    {isAdmin && <p className="text-xs text-slate-600" role="status">{label(lang, `${available.length} of ${stops.length} places mapped · ${mappedTransit} mapped bus stops / stands`, `${stops.length} സ്ഥലങ്ങളിൽ ${available.length} എണ്ണം മാപ്പിൽ · ${mappedTransit} ബസ് സ്റ്റോപ്പുകൾ / സ്റ്റാൻഡുകൾ`, `${stops.length} இடங்களில் ${available.length} வரைபடத்தில் · ${mappedTransit} பஸ் நிறுத்தங்கள் / நிலையங்கள்`)}</p>}
    {(selectedPoint || selectedPreview) && <div className="rounded-lg border border-[#303030]/10 bg-[#f5f8ed] p-2.5 text-xs text-[#303030]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-bold">{selectedPreview ? label(lang, "Local admin preview", "അഡ്മിൻ പ്രിവ്യൂ", "நிர்வாக முன்னோட்டம்") : isAdmin ? selectedPoint?.name : selectedChoice ? label(lang, selectedChoice.en, selectedChoice.ml || selectedChoice.en, selectedChoice.ta || selectedChoice.en) : ""}</p>
          {(isAdmin || selectedPoint?.kind === "place") && <p className="text-[10px] text-slate-600">{selectedPoint?.kind === "place" ? label(lang, "Location reference only; confirm the exact boarding point.", "ഏകദേശ സ്ഥലം; ബസ് കയറുന്ന സ്ഥലം സ്ഥിരീകരിക്കുക.", "தோராயமான இடம்; ஏறும் இடத்தை உறுதிசெய்யவும்.") : label(lang, "Mapped transit point; confirm the boarding location for your service.", "ഈ സർവീസിന്റെ കയറുന്ന സ്ഥലം സ്ഥിരീകരിക്കുക.", "உங்கள் சேவைக்கான ஏறும் இடத்தை உறுதிசெய்யவும்.")}</p>}
        </div>
        <button type="button" className="rounded-md bg-[#303030] px-2.5 py-1.5 font-bold text-white" onClick={() => { const p = selectedPreview || selectedPoint; if(p) mapRef.current?.setView([p.lat,p.lon],15); }}>{label(lang,"Locate on map","മാപ്പിൽ കാണുക","வரைபடத்தில் காண்க")}</button>
      </div>
      {isAdmin && selectedPoint && <a className="mt-1 inline-block text-[10px] font-bold underline" href={selectedPoint.source} target="_blank" rel="noreferrer">{label(lang,"Map source","മാപ്പ് സ്രോതസ്സ്","வரைபட ஆதாரம்")}</a>}
    </div>}
    {isAdmin && unmapped.length > 0 && <p className="text-[10px] text-slate-600">{label(lang,"Locations awaiting confirmation:","സ്ഥലം സ്ഥിരീകരിക്കാനുള്ളവ:","இடம் உறுதிசெய்ய வேண்டியவை:")} {unmapped.map(stop => lang === "ml" ? stop.ml || stop.en : lang === "ta" ? stop.ta || stop.en : stop.en).join(", ")}. {label(lang,"Their timetables are still available.","ഇവയുടെ ബസ് സമയക്രമം ലഭ്യമാണ്.","இவற்றின் நேர அட்டவணை கிடைக்கும்.")}</p>}
    {!isAdmin && selectedChoice && !selectedPoint && <p className="text-xs text-slate-600" role="note">{label(lang, "Map location unavailable. Timetable still available.", "മാപ്പിൽ സ്ഥലം ലഭ്യമല്ല. സമയക്രമം ലഭ്യമാണ്.", "வரைபடத்தில் இடம் இல்லை. நேர அட்டவணை கிடைக்கும்.")}</p>}
    {error && <p className="text-xs text-amber-700" role="alert">{error}</p>}
    {isAdmin ? <p className="text-[10px] text-slate-500">{label(lang, "© OpenStreetMap contributors. Markers use individually checked map references; approximate points do not identify an exact boarding platform. Timetables are scheduled, not live GPS.", "© OpenStreetMap സംഭാവകർ. പ്രത്യേകം പരിശോധിച്ച സ്ഥലങ്ങളാണ് അടയാളപ്പെടുത്തിയിരിക്കുന്നത്. ഏകദേശ അടയാളങ്ങൾ കൃത്യമായ ബസ് സ്റ്റോപ്പുകളല്ല. സമയക്രമം നിശ്ചിതമാണ്, തത്സമയ GPS അല്ല.", "© OpenStreetMap பங்களிப்பாளர்கள். தனித்தனியாக சரிபார்த்த இடங்கள் குறிக்கப்பட்டுள்ளன. தோராயக் குறியீடுகள் துல்லியமான ஏறும் இடமல்ல. நேர அட்டவணை திட்டமிடப்பட்டது, நேரடி GPS அல்ல.")}</p> : <p className="text-[10px] text-slate-500">{label(lang, "Scheduled times, not live GPS.", "നിശ്ചിത സമയക്രമം; ലൈവ് GPS അല്ല.", "திட்டமிடப்பட்ட நேரம்; நேரடி GPS அல்ல.")} · <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></p>}
  </section>;
}
