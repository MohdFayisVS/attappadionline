import { articleLocation, articleShareUrl, findLinkedArticle, withoutArticleLink, type ArticleLanguage } from "./utils/articleLinks";
import { getInternationalDay } from "./utils/internationalDays";
import { isNewsOnDay, newsDay, NEWS_TIME_ZONE, olderHomepageNews } from "./utils/newsDay";
import { archiveNews } from "./utils/newsArchive";
import { breakingHeadlineColor } from "./utils/articleTopics";
import NewsCategoryBadge from "./components/NewsCategoryBadge";
import NewYearGreeting from "./components/NewYearGreeting";
import { isNewYearGreetingActive } from "./utils/newYearGreeting";
import React, { useState, useEffect, useRef, useLayoutEffect } from "react";
import { 
  Globe, Languages, Eye, Calendar as CalendarIcon, MapPin, Menu, 
  Settings, ChevronLeft, ChevronRight, X, CloudSun, Phone, Clock, Search, Share2,
  Bookmark, Sun, Moon, Newspaper, Bus, Car, ShoppingBag, Compass
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { NewsPost, EventItem, DirectoryItem, EmergencyContact, NoticeItem } from "./types";
import LatestNews from "./components/LatestNews";
import WeatherWidget from "./components/WeatherWidget";
import CalendarWidget from "./components/CalendarWidget";
import DirectoryWidget from "./components/DirectoryWidget";
import OpinionsWidget from "./components/OpinionsWidget";
import CitizenJournalism from "./components/CitizenJournalism";
import NoticesWidget from "./components/NoticesWidget";
import AdminDashboard from "./components/AdminDashboard";
import ShareButtons from "./components/ShareButtons";
import ExploreAttappadi from "./components/ExploreAttappadi";
import ShareCardModal from "./components/ShareCardModal";
import ArticlePage, { followArticleLink } from "./components/ArticlePage";
import { articleContent } from "./utils/articleContent";
import { syncClientSeo } from "./utils/clientSeo";
import { newsArchiveLanguage, newsArchivePath } from "./utils/discoverySeo";

function initialStory(): NewsPost | null {
  try {
    return JSON.parse(document.getElementById("article-bootstrap")?.textContent || "null");
  } catch {
    return null;
  }
}

const readersColumnSubtitle = {
  en: "Readers’ opinions on Attappadi.",
  ml: "അട്ടപ്പാടിയെ കുറിച്ചുള്ള വായനക്കാരുടെ അഭിപ്രായങ്ങൾ.",
  ta: "அட்டப்பாடி பற்றிய வாசகர்களின் கருத்துகள்.",
};

export default function App() {
  const [mobileHeaderExpanded, setMobileHeaderExpanded] = useState(false);
  const [moreExpanded, setMoreExpanded] = useState(false);
  // Navigation & URL Routing state: news vs admin-dashboard
  const [viewMode, setViewMode] = useState<"news" | "admin">(() => window.location.hash === "#admin-portal-attappadi" ? "admin" : "news");

  // Live digital clock state
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  
  // Section Navigation: Supporting all main header sections including bookmarks
  const [activeSection, setActiveSection] = useState<
    "news" | "latest-updates" | "events" | "photos" | "videos" | "explore" | "column" | "readers-column" | "local-services" | "bookmarks" | "busTimings" | "autorikshaw" | "shopping"
  >(()=>new URLSearchParams(window.location.search).has("explorePlace") ? "explore":newsArchiveLanguage(window.location.pathname)?"news":"latest-updates");
  const isNewsSection = activeSection === "news" || activeSection === "latest-updates";

  // Bookmarking storage state
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem("attappadi_bookmarks");
      return stored ? JSON.parse(stored) : [];
    } catch (_) {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("attappadi_bookmarks", JSON.stringify(bookmarks));
  }, [bookmarks]);

  const toggleBookmark = (id: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    setBookmarks((prev) => {
      if (prev.includes(id)) {
        return prev.filter((bId) => bId !== id);
      } else {
        return [...prev, id];
      }
    });
  };
  
  // Dark mode is temporarily disabled. Reset persisted preference to light on every visit.
  useEffect(() => {
    try { localStorage.setItem("attappadi_theme", "light"); } catch (_) {}
    document.documentElement.classList.remove("dark");
  }, []);

  // Language control
  const [lang, setLang] = useState<ArticleLanguage>(() => {
    const sharedLanguage = typeof window !== "undefined" ? articleLocation(window.location)?.language || newsArchiveLanguage(window.location.pathname) : null;
    if (sharedLanguage) return sharedLanguage;
    try {
      const saved = localStorage.getItem("attappadi_language");
      return saved === "en" || saved === "ml" || saved === "ta" ? saved : "ml";
    } catch { return "ml"; }
  });
  // Explicit URL-only visual test; never inserts demo items into the news database.
  const tickerDemo = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("tickerDemo") === "1";
  const demoBreaking = { id: "ticker-demo-breaking", titleEn: "DEMO ONLY — Breaking news ticker test", titleMl: "പരീക്ഷണം മാത്രം — ബ്രേക്കിംഗ് ന്യൂസ് ടിക്കർ പരിശോധന", titleTa: "சோதனை மட்டும் — பிரேக்கிங் நியூஸ் டிக்கர் சோதனை" };
  const [tickerIndex, setTickerIndex] = useState(0);
  const tamilMode = lang === "ta";
  const selectLanguage = (next: ArticleLanguage) => {
    setLang(next);
    try { localStorage.setItem("attappadi_language", next); } catch {}
    const linkedStory = articleLocation(window.location);
    if (linkedStory) {
      window.history.replaceState(window.history.state, "", articleShareUrl(window.location.origin, linkedStory.id, next));
    } else if (newsArchiveLanguage(window.location.pathname)) {
      window.history.replaceState(window.history.state, "", newsArchivePath(next));
    }
  };
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute("data-content-language", lang);
  }, [lang]);
  
  // Quick Access Deep Link States
  const [exploreNavigationRevision, setExploreNavigationRevision] = useState(0);
  const openExplore = () => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("explorePlace")) {
      url.searchParams.delete("explorePlace");
      window.history.replaceState(window.history.state, "", url.href);
    }
    setActiveSection("explore");
    setExploreNavigationRevision(v => v + 1);
    setSearchQuery("");
    setMoreExpanded(false);
    setMobileHeaderExpanded(false);
  };
  const [localServicesTab, setLocalServicesTab] = useState<"emergency" | "lpg" | "commercial" | "autorikshaw" | "shopping">("lpg");
  
  // Storage & API states
  const [news, setNews] = useState<NewsPost[]>([]);
  const [recentPosts, setRecentPosts] = useState<NewsPost[]>([]);
  const [newsFailed, setNewsFailed] = useState(false);
  const todayNewsDay = newsDay(currentTime);
  const [breakingPosts, setBreakingPosts] = useState<Array<Pick<NewsPost, "id" | "titleEn" | "titleMl" | "titleTa">>>([]);
  const [featuredPosts, setFeaturedPosts] = useState<NewsPost[]>([]);
  const [announcements, setAnnouncements] = useState<NoticeItem[]>([]);
  const [noticesStatus, setNoticesStatus] = useState<"loading" | "ready" | "error">("loading");
  const [noticesRefresh, setNoticesRefresh] = useState(0);
  const [quickBreakingItems, setQuickBreakingItems] = useState<Array<{id:string; titleEn:string; titleMl:string; titleTa:string; contentEn:string; contentMl:string; contentTa:string}>>([]);
  const tickerBreakingItems = tickerDemo ? [demoBreaking] : breakingPosts;
  const tickerSlides = [
    ...tickerBreakingItems.map(item => ({ kind: "article" as const, item, slide: 0 })),
    ...(!tickerDemo ? quickBreakingItems.flatMap(item => {
      const contentSlides = Math.min(2, Math.max(1, Math.ceil(Math.max(...[item.contentMl, item.contentEn, item.contentTa].map(text => text.split(/\n/).length)) / 2)));
      return Array.from({ length: 1 + contentSlides }, (_, slide) => ({ kind: "quick" as const, item, slide }));
    }) : [])
  ];
  const activeTickerSlide = tickerSlides[tickerIndex % Math.max(1, tickerSlides.length)];
  const currentTickerItem = activeTickerSlide?.item;
  useEffect(() => {
    if (!tickerSlides.length) return;
    const interval = window.setInterval(() => setTickerIndex(previous => previous + 1), 7000);
    return () => window.clearInterval(interval);
  }, [tickerSlides.length]);
  const quickTickerDisplayedText = (() => {
    if (activeTickerSlide?.kind !== "quick") return "";
    const item = activeTickerSlide.item;
    if (activeTickerSlide.slide === 0) return lang === "ta" ? item.titleTa : lang === "ml" ? item.titleMl : item.titleEn;
    const content = lang === "ta" ? item.contentTa : lang === "ml" ? item.contentMl : item.contentEn;
    return content.split(/\n/).slice((activeTickerSlide.slide - 1) * 2, activeTickerSlide.slide * 2).join("\n");
  })();
  const [loading, setLoading] = useState(true);

  // Dynamic Advertisement State Hooks
  const [adConfig, setAdConfig] = useState<any>(null);
  const [adSlide, setAdSlide] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setAdSlide(n => n + 1), 4500);
    return () => window.clearInterval(timer);
  }, []);
  const sampleAds = [
    { image: "/attappadi-mark.svg", titleEn: "Attappadi Online", subtitleEn: "All around the Attappadi Hills", titleMl: "അട്ടപ്പാടി ഓൺലൈൻ", titleTa: "அட்டப்பாடி ஆன்லைன்" },
    { image: "/attappadi-mark.svg", titleEn: "Local News • Community • Updates", subtitleEn: "Attappadi Online", titleMl: "പ്രാദേശിക വാർത്തകളും അറിയിപ്പുകളും", titleTa: "உள்ளூர் செய்திகள் மற்றும் அறிவிப்புகள்" },
    { image: "/attappadi-mark.svg", titleEn: "Discover Attappadi", subtitleEn: "Explore the hills with Attappadi Online", titleMl: "അട്ടപ്പാടിയെ അറിയാം", titleTa: "அட்டப்பாடியை அறிந்திடுங்கள்" }
  ];
  const carouselForSlot = (slot: number) => { const slides = slot === 0 ? adConfig?.leftSlides : adConfig?.rightSlides; const legacy = slot === 0 ? adConfig?.leftAd : adConfig?.rightAd; return Array.isArray(slides) && slides.length ? slides : legacy?.image || legacy?.titleEn ? [legacy] : sampleAds; };
  const renderCarouselAd = (ad: any) => {
    const title = lang === "ml" ? (ad.titleMl || ad.titleEn) : lang === "ta" ? (ad.titleTa || ad.titleEn) : (ad.titleEn || ad.titleMl);
    const subtitle = lang === "ml" ? (ad.subtitleMl || ad.subtitleEn) : lang === "ta" ? (ad.subtitleTa || ad.subtitleEn) : (ad.subtitleEn || ad.subtitleMl);
    const phone = String(ad.contact || "").replace(/[^0-9+]/g, "");
    const email = String(ad.contact || "").trim();
    const url = ad.actionType === "email" && /^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email) ? "mailto:" + email : ad.actionType === "website" && /^https?:/.test(ad.externalUrl || "") ? ad.externalUrl : ad.actionType === "phone" && phone ? "tel:" + phone : ad.actionType === "whatsapp" && phone ? "https://wa.me/" + phone.replace(/[^0-9]/g, "") : "";
    const imageSlide = ad.image && ad.type !== "text" && ad.image !== "/attappadi-mark.svg";
    const body = <div className="w-full overflow-hidden rounded-xl" aria-label="Advertisement">
      {imageSlide ? <img src={ad.image} alt={title || "Advertisement"} className="block w-full h-auto" loading="lazy" decoding="async" /> :
      <div lang={lang} className={`ao-edition-promo-text flex items-center justify-center gap-3 px-4 py-3 bg-[#282828] text-white text-center ${lang === "ta" ? "font-anek-tamil" : lang === "ml" ? "font-anek-malayalam" : "font-anek-english"}`}>{ad.image === "/attappadi-mark.svg" && <img src={ad.image} alt="" className="h-12 w-12 sm:h-16 sm:w-16 shrink-0" />}<div><strong className="block text-lg sm:text-xl">{title}</strong><span className="block text-xs sm:text-sm text-yellow-200">{subtitle}</span></div></div>}</div>;
    return url ? <a className="block w-full" href={url} target={ad.actionType === "website" || ad.actionType === "whatsapp" ? "_blank" : undefined} rel="noopener noreferrer" aria-label={title || "Open advertisement"}>{body}</a> : body;
  };
  const [activeAdDetail, setActiveAdDetail] = useState<{
    title: string;
    subtitle: string;
    contact: string;
    image?: string;
  } | null>(null);

  const fetchAdConfig = async () => {
    try {
      const res = await fetch("/api/adconfig");
      if (res.ok) {
        const data = await res.json();
        setAdConfig(data);
      }
    } catch (err) {
      console.error("Ad retrieval issue", err);
    }
  };

  // Search indexing and state tracking
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFilter, setSearchFilter] = useState<"all" | "news" | "events" | "directory">("all");
  const [allEvents, setAllEvents] = useState<EventItem[]>([]);
  const [allDirectory, setAllDirectory] = useState<DirectoryItem[]>([]);
  const [allEmergency, setAllEmergency] = useState<EmergencyContact[]>([]);

  // Selected region filter state
  const [activeRegion, setActiveRegion] = useState("all");
  const openNewsTab = (tab: "latest" | "all", reset = false) => {
    setActiveSection(tab === "latest" ? "latest-updates" : "news");
    if (reset) setActiveRegion("all");
    setSearchQuery("");
  };

  // Handler for geographical desk clicks that switches view to home page news and smoothly scrolls to it
  const handleRegionClick = (regionKey: string) => {
    setActiveRegion(regionKey);
    if (activeSection !== "news") openNewsTab("all");
    setTimeout(() => {
      const el = document.getElementById("latest-news-section");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, 80);
  };

  const [storySeed] = useState(initialStory);
  const [legacyStoryId] = useState(() => storySeed ? null : articleLocation(window.location)?.id ?? null);
  const [linkedArticleId, setLinkedArticleId] = useState<string | null>(() => articleLocation(window.location)?.id ?? null);
  const [shareCardTarget, setShareCardTarget] = useState<any | null>(null);
  const [currSliderIdx, setCurrSliderIdx] = useState(0);
  const [homeMounted, setHomeMounted] = useState(!linkedArticleId);
  const homeScroll = useRef({ y: 0, focus: null as HTMLElement | null });
  const wasReading = useRef(false);
  const viewedStory = useRef<string | null>(null);

  const selectedArticle = linkedArticleId
    ? findLinkedArticle(news, linkedArticleId, [...recentPosts, ...featuredPosts]) ?? (storySeed?.id === linkedArticleId ? storySeed : null)
    : null;

  useEffect(() => {
    const initialMode = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    const syncLocation = () => {
      const hash = window.location.hash;
      const linkedStory = articleLocation(window.location);
      setLinkedArticleId(linkedStory?.id ?? null);
      setViewMode(hash === "#admin-portal-attappadi" ? "admin" : "news");
      if (linkedStory?.language) setLang(linkedStory.language);
      if (!linkedStory) {
        const archiveLang = newsArchiveLanguage(window.location.pathname);
        if (archiveLang) { setActiveSection("news"); setLang(archiveLang); }
        setHomeMounted(true);
      }
    };
    syncLocation();
    window.addEventListener("hashchange", syncLocation);
    window.addEventListener("popstate", syncLocation);
    return () => {
      window.removeEventListener("hashchange", syncLocation);
      window.removeEventListener("popstate", syncLocation);
      window.history.scrollRestoration = initialMode;
    };
  }, []);

  useLayoutEffect(() => {
    if (linkedArticleId) {
      wasReading.current = true;
      window.scrollTo(0, 0);
    } else if (wasReading.current) {
      wasReading.current = false;
      homeScroll.current.focus?.focus({ preventScroll: true });
      window.scrollTo(0, homeScroll.current.y);
    }
  }, [linkedArticleId]);

  useEffect(() => {
    if (viewMode !== "admin" && !linkedArticleId) {
      const url = new URL(window.location.href);
      const archiveLang = newsArchiveLanguage(url.pathname);
      if (activeSection === "news" && (url.pathname === "/" || archiveLang)) {
        url.pathname = newsArchivePath(lang);
        if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url.href);
      } else if (archiveLang) {
        url.pathname = "/";
        window.history.replaceState(window.history.state, "", url.href);
      }
    }
    if (viewMode !== "admin" && (!linkedArticleId || selectedArticle)) syncClientSeo(selectedArticle, lang, !linkedArticleId && activeSection === "news");
    if (selectedArticle && !window.location.pathname.startsWith("/news/")) {
      window.history.replaceState(window.history.state, "", articleShareUrl(window.location.origin, selectedArticle.id, lang));
    }
  }, [selectedArticle, lang, linkedArticleId, viewMode, activeSection]);

  useEffect(() => {
    if (!selectedArticle) {
      viewedStory.current = null;
      return;
    }
    const id = selectedArticle.id;
    if (viewedStory.current === id) return;
    viewedStory.current = id;
    document.getElementById("article-heading")?.focus({ preventScroll: true });
    // Story views remain best effort and do not block reading.
    void fetch(`/api/news/${encodeURIComponent(id)}/view`, { method: "POST" }).catch(() => {});
  }, [selectedArticle?.id]);

  const backToNews = (event: React.MouseEvent<HTMLAnchorElement>) => {
    followArticleLink(event, () => {
      const depth = window.history.state?.attappadiStoryDepth;
      if (Number.isInteger(depth) && depth > 0) {
        window.history.go(-depth);
      } else {
        window.history.replaceState(null, "", withoutArticleLink(window.location.href));
        setHomeMounted(true);
        setLinkedArticleId(null);
      }
    });
  };

  // The landing page only queries today's posts. Fetch the archive on
  // demand for browsing, search, bookmarks and old shared URLs.
  const isSearching = searchQuery.trim().length > 0;
  const fullFeed = activeSection === "news" || activeSection === "bookmarks" ||
    isSearching || Boolean(linkedArticleId && linkedArticleId === legacyStoryId);
  const newsEndpoint = fullFeed ? "/api/news" : linkedArticleId && !homeMounted
    ? "/api/news/recent" : "/api/news/today";
  const feedDay = newsEndpoint === "/api/news/today" ? todayNewsDay : "";
  const feedKey = newsEndpoint + feedDay;
  const [loadedFeedKey, setLoadedFeedKey] = useState("");
  const isHomepage = activeSection === "latest-updates" && !isSearching;
  const showHomepageReports = viewMode === "news" && homeMounted && !linkedArticleId && isHomepage;
  const [recentStatus, setRecentStatus] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    if (!showHomepageReports) return;
    const controller = new AbortController();
    setRecentStatus("loading");
    fetch("/api/news/older", { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error("Recent news unavailable");
      const posts = await response.json();
      if (!Array.isArray(posts)) throw new Error("Invalid recent news");
      if (!controller.signal.aborted) {
        setRecentPosts(posts);
        setRecentStatus("ready");
      }
    }).catch(() => { if (!controller.signal.aborted) setRecentStatus("error"); });
    return () => controller.abort();
  }, [showHomepageReports, todayNewsDay]);

  // Featured reports may be older than today's or the ten-item homepage feed.
  // The homepage fetches only editor-selected slides, never the full archive.
  useEffect(() => {
    if (!showHomepageReports) return;
    const controller = new AbortController();
    fetch("/api/news/featured", { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error("Featured reports unavailable");
      const posts = await response.json();
      if (Array.isArray(posts) && !controller.signal.aborted) setFeaturedPosts(posts);
    }).catch(error => { if (!controller.signal.aborted) console.error("Featured reports unavailable", error); });
    return () => controller.abort();
  }, [showHomepageReports]);
  const homepageOlder = olderHomepageNews<NewsPost>(recentPosts, currentTime);
  const currentNews = loadedFeedKey === feedKey ? news : [];
  const sliderPosts = archiveNews((isHomepage ? featuredPosts : currentNews).filter(post => post.isSlide === true), "all");
  const sliderIndex = currSliderIdx % Math.max(1,sliderPosts.length);
  const loadingNewsList = !newsFailed && (loading || loadedFeedKey !== feedKey);
  const homepageToday = isHomepage ? archiveNews(currentNews.filter(post => isNewsOnDay(post.publishedAt, todayNewsDay)), "all") : [];
  useEffect(() => {
    if (viewMode !== "news") return;
    const controller = new AbortController();
    setLoading(true);
    setNewsFailed(false);
    fetch(newsEndpoint, { signal: controller.signal })
      .then(async res => {
        if (!res.ok) throw new Error("News feed unavailable");
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error("Invalid news feed");
        if (!controller.signal.aborted) { setNews(data); setLoadedFeedKey(feedKey); }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setNewsFailed(true);
          console.error("Failed to render news feed", err);
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [newsEndpoint, feedKey, viewMode]);

  const fetchAuxiliarySearchIndices = async () => {
    try {
      const [eventsRes, dirRes, emergRes] = await Promise.all([
        fetch("/api/events"),
        fetch("/api/directory"),
        fetch("/api/emergency")
      ]);
      if (eventsRes.ok) setAllEvents(await eventsRes.json());
      if (dirRes.ok) setAllDirectory(await dirRes.json());
      if (emergRes.ok) setAllEmergency(await emergRes.ok ? await emergRes.json() : []);
    } catch (err) {
      console.error("Failed to load search indexes", err);
    }
  };

  useEffect(() => {
    if (viewMode === "news" && homeMounted) void fetchAdConfig();
  }, [viewMode, homeMounted]);

  // Breaking news is a separate, cached homepage feed, not the archive.
  const showNewsTicker = showHomepageReports;
  useEffect(() => {
    if (!showNewsTicker) return;
    const controller = new AbortController();
    const { signal } = controller;

    void fetch("/api/news/breaking", { signal })
      .then(response => response.ok ? response.json() : null)
      .then(items => {
        if (!signal.aborted && Array.isArray(items)) setBreakingPosts(items);
      })
      .catch(error => { if (!signal.aborted) console.error("Failed to fetch breaking stories", error); });
    void fetch("/api/quick-breaking", { signal })
      .then(response => response.ok ? response.json() : [])
      .then(items => {
        if (!signal.aborted) setQuickBreakingItems(Array.isArray(items) ? items : []);
      })
      .catch(error => { if (!signal.aborted) console.error(error); });
    return () => controller.abort();
  }, [showNewsTicker]);

  // Notices remain a separate panel from breaking news.
  useEffect(() => {
    if (!showNewsTicker) return;
    const controller = new AbortController();
    const { signal } = controller;
    setNoticesStatus("loading");
    fetch("/api/notices", { signal })
      .then(async response => {
        if (!response.ok) throw new Error("Notices unavailable");
        const items = await response.json();
        if (!Array.isArray(items)) throw new Error("Invalid notices response");
        if (!signal.aborted) {
          setAnnouncements(items.filter((item: NoticeItem) => item.active !== false));
          setNoticesStatus("ready");
        }
      })
      .catch(() => { if (!signal.aborted) setNoticesStatus("error"); });
    return () => controller.abort();
  }, [showNewsTicker, noticesRefresh]);

  useEffect(() => {
    if (viewMode === "news" && isSearching) void fetchAuxiliarySearchIndices();
  }, [viewMode, isSearching]);

  // Auto scroll slider every 7.5 seconds
  useEffect(() => {
    if (sliderPosts.length <= 1) return;
    const interval = setInterval(() => {
      setCurrSliderIdx(prev => (prev + 1) % sliderPosts.length);
    }, 7500);
    return () => clearInterval(interval);
  }, [sliderPosts.length]);

  const handleArticleClick = (article: NewsPost) => {
    if (article.id === linkedArticleId) return;
    if (!linkedArticleId) {
      homeScroll.current = { y: window.scrollY, focus: document.activeElement as HTMLElement | null };
    }
    const depth = linkedArticleId ? window.history.state?.attappadiStoryDepth : 0;
    window.history.pushState(Number.isInteger(depth) ? { attappadiStoryDepth: depth + 1 } : null, "", articleShareUrl(window.location.origin, article.id, lang));
    setLinkedArticleId(article.id);
  };

  const relatedArticles = selectedArticle ? [...news]
    .filter(item => item.id !== selectedArticle.id)
    .sort((a, b) => {
      const relevance = (item: NewsPost) => Number(item.category === selectedArticle.category)
        + Number((item.regions || []).some(region => selectedArticle.regions?.includes(region)));
      return relevance(b) - relevance(a) || Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
    }).slice(0, 4) : [];

  // Real-time search query matching logic
  const getFilteredSearchResults = () => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { news: [], events: [], directory: [] };

    const matchedNews = news.filter(n => 
      n.titleEn.toLowerCase().includes(q) ||
      n.titleMl.toLowerCase().includes(q) ||
      n.contentEn.toLowerCase().includes(q) ||
      n.contentMl.toLowerCase().includes(q) ||
      n.category.toLowerCase().includes(q) ||
      (n.regions && n.regions.some(r => r.toLowerCase().includes(q)))
    );

    const matchedEvents = allEvents.filter(e => 
      e.titleEn.toLowerCase().includes(q) ||
      e.titleMl.toLowerCase().includes(q) ||
      e.locationEn.toLowerCase().includes(q) ||
      e.locationMl.toLowerCase().includes(q) ||
      e.descriptionEn.toLowerCase().includes(q) ||
      e.descriptionMl.toLowerCase().includes(q)
    );

    const matchedDirectory = allDirectory.filter(d => 
      d.nameEn.toLowerCase().includes(q) ||
      d.nameMl.toLowerCase().includes(q) ||
      d.contact.toLowerCase().includes(q) ||
      d.locationEn.toLowerCase().includes(q) ||
      d.locationMl.toLowerCase().includes(q) ||
      d.category.toLowerCase().includes(q)
    );

    const matchedEmergency = allEmergency.filter(em => 
      em.nameEn.toLowerCase().includes(q) ||
      em.nameMl.toLowerCase().includes(q) ||
      em.number.toLowerCase().includes(q) ||
      em.type.toLowerCase().includes(q)
    );

    // Combine standard directory and emergency entries under a unified search directory list
    const directoryCombined = [
      ...matchedDirectory,
      ...matchedEmergency.map(em => ({
        id: em.id,
        nameEn: em.nameEn,
        nameMl: em.nameMl,
        category: em.type as any,
        contact: em.number,
        locationEn: "Emergency Response Hub",
        locationMl: "അടിയന്തര വിഭാഗം"
      }))
    ];

    return {
      news: matchedNews,
      events: matchedEvents,
      directory: directoryCombined
    };
  };

  const getWhatsAppLink = (number: string) => {
    const cleanNum = number.replace(/[^\d+]/g, "");
    return `https://wa.me/${cleanNum}`;
  };

  const renderAdBox = (ad: any, configured = false) => {
    if (!ad) return null;
    const activeAction = configured && ((ad.actionType === "phone" || ad.actionType === "whatsapp") ? Boolean(ad.contact?.trim()) : ad.actionType === "website" ? Boolean(ad.externalUrl?.trim()) : ad.actionType === "share");
    
    // If there is an uploaded custom ad image, render it cleanly as a full-bleed clickable banner
    if (ad.image) {
      const isInternalAction = activeAction && ad.actionType === "share";
      
      const imageElement = (
        <div className="relative w-full h-full min-h-36 md:min-h-44 bg-slate-900 border border-white/10 rounded-lg overflow-hidden group cursor-pointer shadow-xs select-none">
          <img 
            src={ad.image} 
            alt="Advertisement" 
            className="w-full h-full object-cover group-hover:scale-[1.005] transition duration-500" 
            referrerPolicy="no-referrer"
          />
        </div>
      );

      if (isInternalAction) {
        return (
          <div 
            onClick={() => setActiveAdDetail({
              title: "Ad Details",
              subtitle: "",
              contact: ad.contact,
              image: ad.image
            })}
          >
            {imageElement}
          </div>
        );
      }

      if (!activeAction) return imageElement;
      let href = "#";
      if (ad.actionType === "phone") href = `tel:${ad.contact}`;
      if (ad.actionType === "whatsapp") href = getWhatsAppLink(ad.contact);
      if (ad.actionType === "website") href = ad.externalUrl || "#";

      return (
        <a 
          href={href} 
          target={ad.actionType === "website" ? "_blank" : undefined} 
          rel={ad.actionType === "website" ? "noopener noreferrer" : undefined}
          className="block w-full h-full"
        >
          {imageElement}
        </a>
      );
    }
    
    // Fallback: If no image is present, render the original text-based callout ad block
    const title = ad.titleEn || ad.titleMl || ad.titleTa || "";
    const subtitle = lang === "ta" ? (ad.subtitleTa || ad.subtitleEn || "") : lang === "ml" ? (ad.subtitleMl || ad.subtitleEn || "") : (ad.subtitleEn || ad.subtitleMl || "");
    
    let icon = <Share2 className="w-4 h-4 flex-shrink-0" />;
    if (ad.actionType === "phone") icon = <Phone className="w-4 h-4 flex-shrink-0 animate-pulse" />;
    if (ad.actionType === "whatsapp") icon = (
      <svg className="w-4 h-4 flex-shrink-0 fill-[#ffe500]" viewBox="0 0 24 24">
        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.5-5.713-1.448L0 24zm6.59-4.846c1.6.95 3.1 1.448 4.7 1.45 5.4 0 9.8-4.398 9.8-9.78 0-2.602-1.01-5.05-2.846-6.89C16.406 2.08 13.96 1.06 11.3 1.06 5.96 1.06 1.6 5.458 1.6 10.84c0 1.63.43 3.22 1.25 4.63l-1.02 3.73 3.82-.999zM18.15 14.85c-.326-.163-1.925-.95-2.221-1.058-.297-.11-.513-.163-.73.163-.216.325-.838 1.058-1.027 1.275-.19.217-.378.244-.704.08-.326-.163-1.378-.508-2.625-1.623-.97-.866-1.625-1.936-1.815-2.262-.19-.325-.02-.5-.183-.663-.147-.146-.327-.379-.49-.57-.162-.19-.217-.324-.325-.542-.11-.217-.054-.407-.027-.57.027-.163.216-.515.325-.73.11-.218.147-.353.217-.488.07-.136.035-.27-.014-.38-.05-.11-.513-1.247-.704-1.707-.186-.447-.364-.386-.5-.393-.13-.005-.28-.005-.43-.005-.15 0-.39.056-.59.27-.2.22-.76.74-.76 1.81 0 1.07.78 2.1 1.2 2.65 0 0 1.5 2.3 3.65 3.21.5.21 1 .34 1.35.45.54.17 1 .15 1.4.09.43-.06 1.34-.55 1.53-1.08.19-.53.19-.99.13-1.08-.05-.1-.2-.16-.53-.32z"/>
      </svg>
    );
    if (ad.actionType === "website") icon = <Globe className="w-4 h-4 flex-shrink-0" />;

    const isInternalAction = activeAction && ad.actionType === "share";

    const boxContent = (
      <div 
        onClick={isInternalAction ? () => setActiveAdDetail({
          title,
          subtitle,
          contact: ad.contact,
          image: ad.image
        }) : undefined}
        className="relative flex flex-row items-center justify-between w-full h-full min-h-[108px] sm:min-h-[116px] bg-[#282828] border border-white/20 rounded-xl px-4 py-3 sm:px-5 sm:py-4 shadow-sm hover:bg-[#3a3a3a] hover:border-[#ffe500]/60 transition duration-300 select-none overflow-hidden group gap-3"
      >
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between h-full w-full gap-3 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0 w-full text-left">
            <div className="w-11 h-11 rounded-lg bg-[#ffe500]/15 flex items-center justify-center text-[#ffe500] shrink-0 group-hover:scale-110 transition duration-300">
              {icon}
            </div>
            <div className="min-w-0 flex flex-col">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span className="text-[9px] text-[#ffe500] font-mono tracking-wider uppercase font-bold px-1.5 py-0.5 bg-black/50 rounded shadow whitespace-nowrap">
                  Advertisement
                </span>
                {ad.contact && (
                  <span className="text-[10px] text-slate-100 font-mono tracking-wider uppercase font-semibold px-1.5 py-0.5 bg-white/10 rounded max-w-full break-all">
                    {ad.contact}
                  </span>
                )}
              </div>
              <span className="text-sm sm:text-base font-extrabold text-white leading-snug break-words">
                {title}
              </span>
              <span className="text-xs text-slate-200 font-sans font-medium leading-snug break-words">
                {subtitle}
              </span>
            </div>
          </div>
          
          <div className="shrink-0 inline-flex items-center justify-center bg-[#ffe500] border border-[#ffe500] group-hover:bg-white group-hover:border-white px-4 py-2 rounded-lg text-xs sm:text-sm font-bold tracking-normal text-[#202020] shadow-sm transition duration-300">
            {ad.actionType === "phone" ? (lang === "ta" ? "இப்போது அழைக்கவும்" : lang === "ml" ? "വിളിക്കുക" : "CALL NOW") : 
             ad.actionType === "whatsapp" ? (lang === "ta" ? "உரையாடவும்" : lang === "ml" ? "വാട്സാപ്പ്" : "CHAT") : 
             ad.actionType === "website" ? (lang === "ta" ? "Website" : lang === "ml" ? "വെബ്സൈറ്റ്" : "VISIT") : 
             (lang === "ta" ? "விவரங்களைக் காண்க" : lang === "ml" ? "വിശദാംശങ്ങൾ" : "VIEW DETAILS")}
          </div>
        </div>
      </div>
    );

    if (!activeAction || isInternalAction) {
      return boxContent;
    }

    let href = "#";
    if (ad.actionType === "phone") href = `tel:${ad.contact}`;
    if (ad.actionType === "whatsapp") href = getWhatsAppLink(ad.contact);
    if (ad.actionType === "website") href = ad.externalUrl;

    return (
      <a 
        href={href} 
        target={ad.actionType === "website" ? "_blank" : undefined} 
        rel={ad.actionType === "website" ? "noopener noreferrer" : undefined}
        className="block w-full h-full"
      >
        {boxContent}
      </a>
    );
  };

  const results = getFilteredSearchResults();
  const totalResultsCount = results.news.length + results.events.length + results.directory.length;

  if (viewMode === "admin") {
    return (
      <AdminDashboard 
        onBack={() => {
          window.location.hash = "";
          setViewMode("news");
        }} 
      />
    );
  }

  return (
    <>
    {linkedArticleId && <ArticlePage
      showNewYearGreeting={isNewYearGreetingActive(currentTime)} story={selectedArticle} lang={lang} origin={window.location.origin} related={relatedArticles}
      loading={loading} failed={newsFailed} bookmarked={bookmarks.includes(linkedArticleId)}
      onBack={backToNews} onLanguage={selectLanguage} onRead={handleArticleClick}
      onBookmark={() => toggleBookmark(linkedArticleId)} onCard={() => setShareCardTarget(selectedArticle)}
    />}
    {homeMounted && <div hidden={Boolean(linkedArticleId)}>
    <div lang="en" className="min-h-screen bg-[#fcfcfb] dark:bg-[#090d16] text-gray-900 dark:text-slate-150 transition-colors duration-300 font-anek-english">
      
      {/* 2. CHIEF BRAND BANNER */}
      <header lang="en" className="bg-[#202020] text-white relative font-anek-english">
        <a href="#main-content" className="ao-skip-link">Skip to main content</a>
        
        {/* Keep the publication identity and language selector ahead of utilities. */}
        <div className="ao-masthead-surface">
          <div className="ao-masthead-row max-w-7xl mx-auto px-4 sm:px-6">
            <div className="ao-masthead-calendar" role="group" aria-label="Today's date and India Standard Time" title={getInternationalDay(currentTime) || undefined}>
              <span className="ao-masthead-calendar-day">{currentTime.toLocaleDateString("en-GB", { weekday: "long", timeZone: NEWS_TIME_ZONE })}</span>
              <time className="ao-masthead-calendar-date" dateTime={currentTime.toLocaleDateString("en-CA", { timeZone: NEWS_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" })}>{currentTime.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: NEWS_TIME_ZONE })}</time>
              <span className="ao-masthead-calendar-clock">
                {currentTime.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: NEWS_TIME_ZONE })} <abbr title="India Standard Time">IST</abbr>
              </span>
              <WeatherWidget lang={lang} />
            </div>
            <div className="ao-masthead-brand">
              <img src="/attappadi-mark.svg" alt="Attappadi Online brand mark" className="ao-brand-mark object-contain" />
              <div className="min-w-0">
                <h1 className="ao-header-wordmark text-[#202020] leading-none">
                  <button type="button" onClick={() => { openNewsTab("latest", true); setMobileHeaderExpanded(false); }} className="ao-brand-home cursor-pointer text-left hover:opacity-95">
                    attappadi <span className="text-[#83c900]">online</span>
                  </button>
                </h1>
                <p className="ao-masthead-tagline">ALL AROUND THE ATTAPPADI HILLS</p>
              </div>
            </div>
            <div className="ao-header-languages" role="group" aria-label="Content language">
              <button
                onClick={() => selectLanguage("ml")}
                lang="ml"
                aria-pressed={lang === "ml"}
                className={`font-anek-malayalam transition cursor-pointer ${lang === "ml" && !tamilMode ? 'font-bold' : ''}`}
              >
                മലയാളം
              </button>
              <button
                onClick={() => selectLanguage("en")}
                lang="en"
                aria-pressed={lang === "en"}
                className={`font-anek-english transition cursor-pointer ${lang === "en" && !tamilMode ? 'font-bold' : ''}`}
              >
                ENGLISH
              </button>
              <button onClick={() => selectLanguage("ta")} aria-pressed={tamilMode} className={`font-anek-tamil transition cursor-pointer ${tamilMode ? "font-bold" : ""}`} lang="ta">தமிழ்</button>
            </div>
          </div>
        </div>

        {isNewYearGreetingActive(currentTime) && <NewYearGreeting />}

        <div lang="en" className="ao-header-core max-w-7xl mx-auto px-4 sm:px-6">
            {/* Inline Compact App Launcher Strip */}
            <div className="ao-header-shortcuts select-none">
              
              {/* BUS SHORTCUT */}
              <button
                onClick={() => { setActiveSection("busTimings"); setSearchQuery(""); setMobileHeaderExpanded(false); }}
                className="group flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-amber-400 hover:text-[#202020] text-slate-100 transition duration-150 text-xs font-bold font-sans border border-white/5 active:scale-95 cursor-pointer"
                title={true ? "Bus Timings Tracker" : "ബസ് സമയവിവരങ്ങൾ"}
              >
                <Bus className="w-3.5 h-3.5 text-amber-400 group-hover:text-[#202020] transition duration-150" />
                <span>{true ? "Bus Timings" : "ബസ് സമയം"}</span>
              </button>

              {/* AUTO SHORTCUT */}
              <button
                onClick={() => { setActiveSection("autorikshaw"); setSearchQuery(""); setMobileHeaderExpanded(false); }}
                className="group flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-emerald-500 hover:text-white text-slate-100 transition duration-150 text-xs font-bold font-sans border border-white/5 active:scale-95 cursor-pointer"
                title={true ? "Hire Regional Auto & Taxis" : "ഓട്ടോ ടാക്സി വിളിപ്പടം"}
              >
                <Car className="w-3.5 h-3.5 text-emerald-400 group-hover:text-white transition duration-150" />
                <span>{true ? "Auto Taxi" : "ഓട്ടോ ടാക്സി"}</span>
              </button>

              {/* EXPLORE ATTAPPADI SHORTCUT */}
              <button
                onClick={openExplore}
                className="group flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-[#c5e99c] hover:text-[#202020] text-slate-100 transition duration-150 text-xs font-bold font-sans border border-white/5 active:scale-95 cursor-pointer"
                title="Explore places, food, culture and stays"
              >
                <Compass className="w-3.5 h-3.5 text-[#c5e99c] group-hover:text-[#202020] transition duration-150" />
                <span>Explore Attappadi</span>
              </button>

              {/* LOCAL SHOPPING SHORTCUT */}
              <button
                onClick={() => { setActiveSection("shopping"); setSearchQuery(""); setMobileHeaderExpanded(false); }}
                className="group flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-fuchsia-500 hover:text-white text-slate-100 transition duration-150 text-xs font-bold font-sans border border-white/5 active:scale-95 cursor-pointer"
                title={true ? "Shop & Order Online across Attappadi" : "പ്രാദേശിക വ്യാപാരശാലകളിൽ വാട്സാപ്പ് ഓർഡർ"}
              >
                <ShoppingBag className="w-3.5 h-3.5 text-fuchsia-400 group-hover:text-white transition duration-150" />
                <span>{true ? "Local Shopping" : "വ്യാപാരശാലകൾ"}</span>
              </button>

            </div>

          <button type="button" lang="en" className="ao-header-menu-toggle lg:hidden flex w-full items-center justify-between gap-2 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm font-bold hover:bg-white/15" onClick={() => setMobileHeaderExpanded(v => !v)} aria-expanded={mobileHeaderExpanded} aria-controls="ao-header-navigation">
            {mobileHeaderExpanded ? "Close navigation" : "Browse sections"}
            {mobileHeaderExpanded ? <X className="w-4 h-4" aria-hidden="true" /> : <Menu className="w-4 h-4" aria-hidden="true" />}
          </button>



          {/* Row 2: Search Bar & Persistent Navigation Menu */}
          <div id="ao-header-navigation" className={`${mobileHeaderExpanded ? "flex" : "hidden"} lg:flex min-w-0 flex-col items-stretch gap-2`}>
            
            {/* Persistent Search Bar Input - The Guardian Editorial Style */}
            <div lang="en" className="ao-header-search relative w-full lg:max-w-sm">
              <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-slate-300" />
              </div>
              <input
                type="search"
                aria-label="Search news, events and local directory"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  // Auto switch back to news list when typing search queries
                  if (activeSection !== "news") {
                    setActiveSection("news");
                  }
                }}
                placeholder={true ? "Search news, events, local directory..." : "വാർത്തകൾ, പരിപാടികൾ, ഡയറക്ടറി ഇവിടെ തിരയാം..."}
                className="w-full bg-white/10 hover:bg-white/15 focus:bg-white text-white focus:text-[#202020] placeholder-slate-300 focus:placeholder-slate-500 pl-10 pr-10 py-2 sm:py-2.5 rounded border border-white/20 focus:border-white focus:outline-none focus:ring-2 focus:ring-[#ffe500] text-xs sm:text-sm font-semibold transition shadow-inner"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery("")}
                  className="absolute inset-y-0 right-3 flex items-center text-slate-300 hover:text-red-500 cursor-pointer animate-fade-in"
                  title="Clear Search"
                >
                  <X className="w-4 h-4 font-black" />
                </button>
              )}
            </div>

            {/* Five primary destinations; less-used features stay in More. */}
            <nav aria-label="Primary navigation" lang="en" className="ao-primary-nav flex w-full flex-wrap items-center gap-1 text-sm font-bold">
              {[
                {section:"latest-updates", label:"Home", action:() => openNewsTab("latest",true)},
                {section:"news", label:"All News", action:() => openNewsTab("all",true)},
                {section:"events", label:"Events", action:() => {setActiveSection("events");setSearchQuery("");}},
                {section:"column", label:"Column", action:() => {setActiveSection("column");setSearchQuery("");}},
                {section:"local-services", label:"Local Services", action:() => {setActiveSection("local-services");setLocalServicesTab("lpg");setSearchQuery("");}},
              ].map(item => {
                const run = () => {item.action();setMoreExpanded(false);setMobileHeaderExpanded(false);};
                const className = activeSection===item.section?"ao-nav-active":"text-white";
                const current = activeSection===item.section?"page":undefined;
                const href = item.section === "latest-updates" ? "/" : item.section === "news" ? newsArchivePath(lang) : null;
                return href ? <a key={item.section} href={href} aria-current={current} className={className} onClick={event=>followArticleLink(event,run)}>{item.label}</a>
                  : <button key={item.section} type="button" aria-current={current} onClick={run} className={className}>{item.label}</button>;
              })}
              <a href="/virtual-attappadi/" className="text-white" aria-label="Virtual Attappadi">VIRTUAL ATTAPPADI</a>
              <button type="button" aria-expanded={moreExpanded} aria-controls="ao-more-navigation" onClick={() => setMoreExpanded(v=>!v)} className={["photos","videos","readers-column","bookmarks"].includes(activeSection)?"ao-nav-active":"text-white"}>More <span aria-hidden="true">{moreExpanded?"▴":"▾"}</span></button>
            </nav>
            {moreExpanded && <nav aria-label="More sections" id="ao-more-navigation" lang="en" className="ao-more-navigation">
              {([{section:"photos",label:"Photos"},{section:"videos",label:"Videos"},{section:"readers-column",label:"Readers' Column"},{section:"bookmarks",label:bookmarks.length? `Saved (${bookmarks.length})`:"Saved"}] as const).map(item=><button key={item.section} type="button" aria-current={activeSection===item.section?"page":undefined} onClick={()=>{setActiveSection(item.section);setSearchQuery("");setMoreExpanded(false);setMobileHeaderExpanded(false);}}>{item.label}</button>)}
              <a href={`/notices/${lang}`}>Notices &amp; Alerts</a><a href={`/about/${lang}`}>About</a><a href={`/contact/${lang}`}>Contact</a><a href={`/editorial-policy/${lang}`}>Editorial Policy</a><a href={`/privacy/${lang}`}>Privacy</a>
            </nav>}
        </div>
      </div>


      </header>

      {/* Broadcast-style news channel ticker: one alternating slot below the header. */}
      {showNewsTicker && tickerSlides.length > 0 && (
        <section aria-label="Breaking News" className="relative flex h-[82px] min-[380px]:h-[88px] sm:h-[106px] overflow-hidden border-y-2 border-white/20 shadow-lg bg-[#202020]">
          <div className="relative z-20 flex w-[54px] min-[380px]:w-[66px] sm:w-[130px] shrink-0 flex-col items-center justify-center gap-0.5 bg-white px-1 py-1.5 sm:gap-1 sm:px-2 sm:py-2 shadow-[5px_0_15px_rgba(0,0,0,0.25)]">
            <img src="/attappadi-mark.svg" alt="Attappadi Online" className="h-7 w-7 min-[380px]:h-8 min-[380px]:w-8 sm:h-12 sm:w-12 object-contain" />
            <span className="font-anek-english text-[7px] min-[380px]:text-[8px] sm:text-[11px] font-black tracking-tight text-[#202020] text-center leading-tight">ATTAPPADI ONLINE</span>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={(activeTickerSlide?.kind || "") + "-" + (activeTickerSlide?.slide || 0)}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.45, ease: "easeInOut" }}
              className={`relative flex min-w-0 flex-1 items-stretch ${activeTickerSlide?.kind === "quick" && activeTickerSlide.slide > 0 ? "bg-[#ffe4e6] text-[#b00018]" : "bg-[#d60016] text-white"}`}
            >
              <div className="z-10 flex w-[76px] min-[380px]:w-[94px] sm:w-[205px] shrink-0 items-center justify-center border-r border-white/25 px-1 min-[380px]:px-2 sm:px-4 text-center shadow-[4px_0_12px_rgba(0,0,0,0.16)] bg-[#d60016] text-white">
                <span lang="en" className="font-anek-english text-[11px] min-[380px]:text-[13px] sm:text-2xl md:text-[27px] font-black uppercase tracking-tight leading-none">
                  BREAKING NEWS
                </span>
              </div>
              <div className="relative flex flex-1 min-w-0 items-center overflow-hidden">
                <AnimatePresence mode="wait" initial={false}>
                  {currentTickerItem && (
                    <motion.button
                      key={`${currentTickerItem.id}-${tickerIndex}`}
                      type="button"
                      initial={{ y: "75%", opacity: 0, filter: "blur(5px)" }}
                      animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
                      exit={{ y: "-75%", opacity: 0, filter: "blur(5px)" }}
                      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                      onClick={() => {
                        if (tickerDemo || activeTickerSlide?.kind === "quick") return;
                        if (activeTickerSlide?.kind === "article") {
                          const story = news.find(item => item.id === currentTickerItem.id);
                          if (story) handleArticleClick(story);
                          else window.location.assign(articleShareUrl(window.location.origin, currentTickerItem.id, lang));
                        }
                      }}
                      lang={lang}
                      disabled={activeTickerSlide?.kind === "quick"}
                      className={`w-full px-2 min-[380px]:px-3 sm:px-7 py-2 text-left text-[13px] min-[380px]:text-[15px] sm:text-xl md:text-2xl font-bold leading-snug ${activeTickerSlide?.kind === "quick" ? "cursor-default hover:no-underline" : "hover:underline"} focus-visible:outline-2 focus-visible:outline-white ${lang === "ta" ? "font-anek-tamil" : lang === "ml" ? "font-anek-malayalam" : "font-anek-english"}`}
                    >
                      <span className={activeTickerSlide?.kind === "quick" ? "block whitespace-pre-line line-clamp-4 sm:line-clamp-2" : "block overflow-hidden text-ellipsis line-clamp-2"}>
                        {activeTickerSlide?.kind === "quick" ? quickTickerDisplayedText : (lang === "ta" ? (currentTickerItem.titleTa || currentTickerItem.titleEn || currentTickerItem.titleMl) : lang === "ml" ? (currentTickerItem.titleMl || currentTickerItem.titleEn || currentTickerItem.titleTa) : (currentTickerItem.titleEn || currentTickerItem.titleMl || currentTickerItem.titleTa))}
                      </span>
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </AnimatePresence>
        </section>
      )}

      {/* 4. MAIN THREE-COLUMN LAYOUT CONTEXT */}
      <main lang={lang} id="main-content" className="max-w-7xl mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 min-w-0">
      {isHomepage && homepageToday.length > 0 && (
        <section className="lg:col-span-12 space-y-3" aria-labelledby="homepage-daily-heading">
          <h2 className="ao-home-section-heading" id="homepage-daily-heading" lang="en">
            HEADLINES
          </h2>
          <LatestNews news={homepageToday} today={todayNewsDay} tab="updates" todayOnly showControls={false}
            lang={lang} activeRegion="all" onPostSelect={handleArticleClick} />
        </section>
      )}
      {showNewsTicker && (
        <NoticesWidget
          lang={lang}
          notices={announcements}
          status={noticesStatus}
          onRefresh={() => setNoticesRefresh(previous => previous + 1)}
        />
      )}

      {/* 3. HERO SLIDES SHOWCASE */}
      {sliderPosts.length > 0 && !isSearching && (activeSection === "news" || isHomepage) && (
        <section id="slider-hero" className="min-w-0 lg:col-span-12">
          <div lang={lang} className="ao-featured-hero relative bg-slate-900 rounded-2xl overflow-hidden min-h-[380px] sm:min-h-[420px] md:min-h-[460px] shadow-lg border border-slate-200/20 flex flex-col justify-end">
            
            {/* Slide Image */}
            <div className="absolute inset-0">
              <img 
                src={sliderPosts[sliderIndex].image}
                alt={tamilMode ? (sliderPosts[sliderIndex].titleTa || sliderPosts[sliderIndex].titleEn) : lang === "en" ? sliderPosts[sliderIndex].titleEn : sliderPosts[sliderIndex].titleMl}
                className="w-full h-full object-cover opacity-75 transition-transform duration-700"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent"></div>
            </div>

            {/* Slider Navigation arrows */}
            <div className="absolute top-4 right-4 flex gap-2 z-10">
              <button
                onClick={() => setCurrSliderIdx(prev => (prev - 1 + sliderPosts.length) % sliderPosts.length)}
                aria-label={true ? "Previous featured story" : "മുൻ വാർത്ത"}
                className="p-3 bg-slate-950/80 hover:bg-[#ffe500] text-white hover:text-slate-950 rounded-full transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrSliderIdx(prev => (prev + 1) % sliderPosts.length)}
                aria-label={true ? "Next featured story" : "അടുത്ത വാർത്ത"}
                className="p-3 bg-slate-950/80 hover:bg-[#ffe500] text-white hover:text-slate-950 rounded-full transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Slider Details text bubble */}
            <div className="relative p-5 pb-14 sm:p-8 sm:pb-14 md:p-12 md:pb-14 text-white max-w-4xl space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-[#ffe500] text-[#202020] font-extrabold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-sm">
                  {true ? "FEATURED REPORT" : "പ്രത്യേക റിപ്പോർട്ട്"}
                </span>
                
                {(sliderPosts[sliderIndex].regions || []).map(r => (
                  <span key={r} className="text-[10px] uppercase font-bold text-sky-200 bg-sky-950/80 border border-sky-800 px-2 py-0.5 rounded inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-yellow-300" />
                    {r}
                  </span>
                ))}
              </div>

              <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-serif-guardian font-extrabold text-white leading-tight tracking-tight" style={breakingHeadlineColor(sliderPosts[sliderIndex]) ? { backgroundColor: breakingHeadlineColor(sliderPosts[sliderIndex]), padding: "0.4em", borderRadius: "0.25em" } : undefined}>
                {true ? sliderPosts[sliderIndex].titleEn : sliderPosts[sliderIndex].titleMl}
              </h2>

              <p className="text-sm md:text-base text-slate-100 line-clamp-2 leading-relaxed max-w-2xl font-medium">
                {tamilMode ? (sliderPosts[sliderIndex].contentTa || sliderPosts[sliderIndex].contentEn) : lang === "en" ? sliderPosts[sliderIndex].contentEn : sliderPosts[sliderIndex].contentMl}
              </p>

              <button
                onClick={() => handleArticleClick(sliderPosts[sliderIndex])}
                className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#ffe500] px-5 py-2 text-sm font-extrabold text-[#202020] hover:bg-white focus-visible:outline-offset-4 transition"
              >
                {true ? "Read full article" : "വാർത്ത പൂർണ്ണമായി വായിക്കാം"} ➜
              </button>
            </div>

            {/* Dots Pointer indicator */}
            <div className="absolute bottom-3 left-4 sm:left-8 flex gap-1 z-10">
              {sliderPosts.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrSliderIdx(i)}
                  aria-label={`${true ? "Show featured story" : "വാർത്ത കാണിക്കുക"} ${i + 1}`}
                  aria-current={i === sliderIndex ? "true" : undefined}
                  className={`w-8 h-8 flex items-center justify-center rounded-full cursor-pointer transition ${i === sliderIndex ? "bg-[#ffe500] text-[#202020]" : "bg-white/20 text-white hover:bg-white/40"}`}
                ><span className="text-xs font-bold">{i + 1}</span></button>
              ))}
            </div>

          </div>
        </section>
      )}

        
        {/* LEFT COLUMN: Main News Feed or Search Results (Col spans 8 or 12) */}
        <section className={`${isNewsSection && !isHomepage ? "lg:col-span-8" : "lg:col-span-12"} min-w-0 space-y-4`}>
          {searchQuery.trim().length > 0 ? (
            <div className="bg-white border-t-4 border-[#202020] rounded-lg shadow-sm p-5 md:p-6 space-y-5" id="search-results-board">
              
              {/* Search Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-gray-100">
                <div>
                  <span className="text-[10px] bg-red-600 text-white font-black px-2 py-0.5 rounded uppercase tracking-wider mb-1 inline-block">
                    {lang === "en" ? "GLOBAL ARCHIVE INDEX" : "തിരച്ചിൽ ഫലങ്ങൾ"}
                  </span>
                  <h3 className="font-serif-guardian font-extrabold text-[#202020] text-lg sm:text-xl">
                    {lang === "en" ? `Search results for "${searchQuery}"` : `"${searchQuery}" ഫലങ്ങൾ`}
                  </h3>
                  <p className="text-xs text-gray-400">
                    {lang === "en" ? `Found ${totalResultsCount} matching listings` : `ആകെ ${totalResultsCount} വിവരങ്ങൾ ലഭിച്ചു` }
                  </p>
                </div>
                <button 
                  onClick={() => setSearchQuery("")}
                  className="px-2.5 py-1 text-xs font-bold text-gray-500 hover:text-red-500 hover:bg-red-50 border border-gray-200 rounded flex items-center gap-1 transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> {lang === "en" ? "Clear" : "ഒഴിവാക്കുക"}
                </button>
              </div>

              {/* Selector Categories Tab */}
              <div className="flex flex-wrap gap-1.5 border-b border-gray-100 pb-3">
                {[
                  { key: "all", label: `All (${totalResultsCount})` },
                  { key: "news", label: `News (${results.news.length})` },
                  { key: "events", label: `Events (${results.events.length})` },
                  { key: "directory", label: `Directory (${results.directory.length})` }
                ].map(tab => (
                  <button
                    key={tab.key}
                    onClick={() => setSearchFilter(tab.key as any)}
                    className={`px-3 py-1.5 text-[11px] font-black uppercase tracking-wide rounded cursor-pointer transition ${searchFilter === tab.key ? "bg-[#202020] text-[#ffe500]" : "bg-slate-50 text-gray-600 hover:bg-slate-100 border border-gray-200"}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Results stack list */}
              <div className="space-y-6">
                
                {/* NEWS LIST */}
                {(searchFilter === "all" || searchFilter === "news") && results.news.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-[#202020] border-b border-gray-100 pb-1 flex items-center gap-1.5">
                      <Newspaper className="w-3.5 h-3.5 text-[#202020]" />
                      {lang === "en" ? "News" : "വാർത്തകൾ"}
                    </h4>
                    <div className="space-y-3">
                      {results.news.map((item) => (
                        <a
                          key={item.id}
                          href={articleShareUrl(window.location.origin,item.id,lang)}
                          onClick={event => followArticleLink(event, () => handleArticleClick(item))}
                          className="p-3 bg-[#fcfcfb] border border-gray-100 rounded-lg hover:border-[#90c54c] hover:shadow-xs transition cursor-pointer flex gap-4 group"
                        >
                          {item.image && <img 
                            src={item.image}
                            alt="" 
                            className="w-16 h-16 object-cover rounded-md shrink-0 bg-gray-100 border border-gray-100" 
                            referrerPolicy="no-referrer" loading="lazy" decoding="async"
                          />}
                          <div className="min-w-0 space-y-1 flex-1">
                            <div className="flex items-center gap-2">
                              <NewsCategoryBadge story={item} />
                              <span className="text-[9px] text-gray-400 font-bold">{new Date(item.publishedAt).toLocaleDateString()}</span>
                            </div>
                            <h5 style={{ color: breakingHeadlineColor(item) }} className="font-serif-guardian font-extrabold text-sm text-[#202020] group-hover:text-[#c70000] leading-snug transition-colors line-clamp-1">
                              {lang === "ml" ? item.titleMl : lang === "ta" ? (item.titleTa || item.titleEn) : item.titleEn}
                            </h5>
                            <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                              {lang === "ml" ? item.contentMl : lang === "ta" ? (item.contentTa || item.contentEn) : item.contentEn}
                            </p>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* EVENTS LIST */}
                {(searchFilter === "all" || searchFilter === "events") && results.events.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-[#202020] border-b border-gray-100 pb-1 flex items-center gap-1.5">
                      <CalendarIcon className="w-3.5 h-3.5 text-[#202020]" />
                      {lang === "en" ? "Upcoming Gatherings" : "വരാനിരിക്കുന്ന പരിപാടികൾ"}
                    </h4>
                    <div className="space-y-3">
                      {results.events.map((ev) => (
                        <div 
                          key={ev.id}
                          className="p-3 bg-[#fcfcfb] border border-gray-100 rounded-lg hover:border-yellow-400 transition flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
                        >
                          <div className="space-y-1 min-w-0 flex-1">
                            <span className="text-[9px] font-extrabold text-[#ffe500] bg-black px-1.5 py-0.5 rounded uppercase">
                              Event ({ev.date})
                            </span>
                            <h5 className="font-bold text-sm text-gray-800 leading-snug">
                              {lang === "ml" ? ev.titleMl : lang === "ta" ? (ev.titleTa || ev.titleEn) : ev.titleEn}
                            </h5>
                            <p className="text-xs text-gray-500 line-clamp-1 italic">
                              {lang === "ml" ? ev.descriptionMl : lang === "ta" ? (ev.descriptionTa || ev.descriptionEn) : ev.descriptionEn}
                            </p>
                            <div className="flex gap-x-4 gap-y-1 text-[10px] text-gray-400">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-400" />
                                {ev.time}
                              </span>
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-red-500" />
                                {lang === "ml" ? ev.locationMl : lang === "ta" ? (ev.locationTa || ev.locationEn) : ev.locationEn}
                              </span>
                            </div>
                          </div>
                          {/* Event Share trigger */}
                          <div className="shrink-0 self-end sm:self-center">
                            <ShareButtons 
                              title={lang === "ml" ? ev.titleMl : lang === "ta" ? (ev.titleTa || ev.titleEn) : ev.titleEn}
                              url={`${window.location.origin}/#event-${ev.id}`}
                              layout="bubble"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* DIRECTORY SERVICES LIST */}
                {(searchFilter === "all" || searchFilter === "directory") && results.directory.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-[#202020] border-b border-gray-100 pb-1 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#202020]" />
                      {lang === "en" ? "Citizen Directory Contacts" : "ഫോൺ ഡയറക്ടറി"}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {results.directory.map((item) => (
                        <div 
                          key={item.id}
                          className="p-3 bg-[#fcfcfb] border border-gray-100 rounded-lg flex justify-between items-center hover:shadow-xs transition"
                        >
                          <div className="space-y-1 min-w-0 flex-1 pr-2 p-0.5">
                            <span className="text-[9px] font-bold text-gray-400 uppercase bg-gray-100 px-1 py-0.5 rounded">
                              {item.category}
                            </span>
                            <h5 className="font-bold text-xs text-gray-800 truncate mt-1">
                              {lang === "ml" ? item.nameMl : lang === "ta" ? (item.nameTa || item.nameEn) : item.nameEn}
                            </h5>
                            <p className="text-[10px] text-gray-400 truncate mt-1 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-red-500 shrink-0" />
                              {lang === "ml" ? item.locationMl : lang === "ta" ? (item.locationTa || item.locationEn) : item.locationEn}
                            </p>
                          </div>
                          <a 
                            href={`tel:${item.contact}`}
                            className="p-1.5 border border-[#202020] hover:bg-[#202020] hover:text-white text-[#202020] font-black text-[11px] rounded transition flex items-center gap-1 shrink-0"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{item.contact}</span>
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Empty state inside results block */}
                {totalResultsCount === 0 && (
                  <div className="text-center py-12 px-4 space-y-4">
                    <svg className="w-12 h-12 text-slate-300 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-gray-600">
                        {lang === "en" ? "No search results match your criteria" : "തിരച്ചിൽ ഫലങ്ങളൊന്നും കണ്ടെത്താനായില്ല"}
                      </p>
                      <p className="text-xs text-gray-400 max-w-sm mx-auto">
                        {lang === "en" ? "We couldn't find matches for word tags. Double check spelling terms or region values." : "തന്നിരിക്കുന്ന വാക്കുകൾക്ക് അനുയോജ്യമായ റിപ്പോർട്ടുകളോ സേവനങ്ങളോ ഡയറക്ടറിയിൽ ലഭ്യമല്ല."}
                      </p>
                    </div>
                    <button 
                      onClick={() => setSearchQuery("")}
                      className="px-4 py-2 bg-[#202020] hover:bg-slate-900 text-white font-black text-xs rounded transition uppercase tracking-wider cursor-pointer"
                    >
                      {lang === "en" ? "Show all news" : "എല്ലാ വാർത്തകളും വീണ്ടും കാണിക്കുക"}
                    </button>
                  </div>
                )}
                
              </div>

            </div>
          ) : activeSection === "busTimings" ? (
            <ExploreAttappadi lang={lang} initialTab="busTimings" hideTabsSelection={true} />
          ) : activeSection === "autorikshaw" ? (
            <DirectoryWidget lang={lang} onDownloadCard={setShareCardTarget} initialTab="autorikshaw" hideHeaderTabs={true} />
          ) : activeSection === "shopping" ? (
            <DirectoryWidget lang={lang} onDownloadCard={setShareCardTarget} initialTab="shopping" hideHeaderTabs={true} />
          ) : activeSection === "explore" ? (
            <div key={exploreNavigationRevision}><ExploreAttappadi lang={lang} initialTab="destinations" onOpenTransport={section=>{setActiveSection(section);setSearchQuery("");}} /></div>
          ) : activeSection === "photos" ? (
            <ExploreAttappadi lang={lang} initialTab="photos" hideTabsSelection={true} />
          ) : isHomepage ? (
            <div id="latest-news-section" className="space-y-6">
              {homepageToday.length > 0 && (
                <section aria-labelledby="homepage-latest-heading" className="space-y-3">
                  <h2 className="ao-home-section-heading" id="homepage-latest-heading">
                    {{ en: "Latest News", ml: "ഇന്നത്തെ വാർത്തകൾ", ta: "இன்றைய செய்திகள்" }[lang]}
                  </h2>
                  <LatestNews news={homepageToday} today={todayNewsDay} tab="latest" todayOnly showControls={false}
                    lang={lang} activeRegion="all" onPostSelect={handleArticleClick} onDownloadCard={setShareCardTarget}
                    bookmarks={bookmarks} onToggleBookmark={toggleBookmark} />
                </section>
              )}
              <section aria-labelledby="homepage-news-heading" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="ao-home-section-heading" id="homepage-news-heading">
                    {{ en: "News", ml: "വാർത്തകൾ", ta: "செய்திகள்" }[lang]}
                  </h2>
                  <nav aria-label="More news" className="ao-home-news-nav">
                    <a href={newsArchivePath(lang)} lang={lang} onClick={event => followArticleLink(event, () => openNewsTab("all", true))}>
                      {{ en: "All News", ml: "എല്ലാ വാർത്തകളും", ta: "அனைத்துச் செய்திகளும்" }[lang]}
                    </a>
                  </nav>
                </div>
                {(newsFailed || recentStatus === "error") && <p role="status" className="rounded-lg border border-[#dce7d8] bg-white p-3 text-sm">
                  {{ en: "Some news is temporarily unavailable.", ml: "ചില വാർത്തകൾ ഇപ്പോൾ ലഭ്യമല്ല.", ta: "சில செய்திகள் தற்காலிகமாகக் கிடைக்கவில்லை." }[lang]}
                </p>}
                {(homepageOlder.length > 0 || recentStatus !== "error") && (
                  <LatestNews news={homepageOlder} today={todayNewsDay} tab="all" showControls={false} compactGrid
                    loading={recentStatus === "loading" && homepageOlder.length === 0}
                    lang={lang} activeRegion="all" onPostSelect={handleArticleClick} onDownloadCard={setShareCardTarget}
                    bookmarks={bookmarks} onToggleBookmark={toggleBookmark} />
                )}
              </section>
            </div>
          ) : activeSection === "events" ? (
            <div lang={lang} className={`bg-white border border-gray-100 rounded-lg shadow-xs p-5 md:p-6 space-y-6 animate-fade-in ${lang === "ta" ? "font-anek-tamil" : lang === "ml" ? "font-anek-malayalam" : "font-anek-english"}`}>
              <div className="border-b pb-4">
                <span className="text-[10px] bg-[#202020] text-white font-extrabold px-2 py-0.5 rounded uppercase tracking-wider">
                  INTERACTIVE TIMELINE
                </span>
                <h2 className="font-anek-english font-extrabold text-[#202020] text-2xl mt-1" lang="en">
                  Community Events & Calendars
                </h2>
                <p className="text-sm leading-relaxed text-gray-500 mt-1">
                  {lang === "en" 
                    ? "Dates of local health camps, tribal festivals, agricultural melas, and regional updates."
                    : lang === "ta" ? "அட்டப்பாடியில் நடைபெறும் உள்ளூர் சுகாதார முகாம்கள், பழங்குடியினர் திருவிழாக்கள், விவசாயக் கண்காட்சிகள் மற்றும் சமூக நிகழ்வுகளின் விவரங்கள்." : "അട്ടപ്പാടി മേഖലയിലെ കൃഷി മേളകൾ, പൊതു സമ്പർക്ക പരിപാടികൾ, സൗജന്യ ചികിൽസാ ക്യാമ്പുകൾ എന്നിവയുടെ വിവരങ്ങൾ."}
                </p>
              </div>

              <CalendarWidget lang={lang} onDownloadCard={setShareCardTarget} />

              <div className="bg-[#202020]/5 border-l-4 border-[#202020] p-4 rounded-r mt-4">
                <h4 className="text-xs font-bold text-[#202020] uppercase mb-1">
                  {lang === "en" ? "Host a community event?" : lang === "ta" ? "சமூக நிகழ்வை நடத்துகிறீர்களா?" : "നാട്ടിൽ ഒരു പരിപാടി നടക്കുന്നുണ്ടോ?"}
                </h4>
                <p className="text-[11px] text-gray-500 leading-relaxed mb-3">
                  {lang === "en" 
                    ? "Submit notices of assemblies, agricultural exhibitions, health camps, or festivals to publish on our bulletin board for free."
                    : lang === "ta" ? "உங்கள் உள்ளூர் நிகழ்வுகள், விவசாயக் கண்காட்சிகள், சுகாதார முகாம்கள் அல்லது விழாக்கள் பற்றிய அறிவிப்புகளை இலவசமாக வெளியிட நிர்வாகக் குழுவைத் தொடர்புகொள்ளுங்கள்." : "നിങ്ങളുടെ തദ്ദേശ പൊതുപരിപാടികളും സാമൂഹ്യ നോട്ടിസുകളും ഇവിടെ സൗജന്യമായി പരസ്യപ്പെടുത്താൻ അഡ്മിൻ ഡെസ്ക്കുമായി ബന്ധപ്പെടുക."}
                </p>
                <div className="flex flex-wrap gap-2">
                  <a href="tel:+914912245353" className="bg-[#202020] hover:bg-slate-900 text-white text-[10px] font-bold px-3 py-1.5 rounded transition inline-flex items-center gap-1 uppercase">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{lang === "ta" ? "நிர்வாகக் குழுவை அழைக்கவும்" : lang === "ml" ? "അഡ്മിൻ ഡെസ്കിനെ വിളിക്കുക" : "Call Desk Manager"}</span>
                  </a>
                </div>
              </div>
            </div>
          ) : activeSection === "videos" ? (
            <section lang={lang} className={`bg-white border border-gray-100 rounded-lg shadow-xs p-5 md:p-6 space-y-6 animate-fade-in ${lang === "ta" ? "font-anek-tamil" : lang === "ml" ? "font-anek-malayalam" : "font-anek-english"}`}>
              <div className="border-b pb-4">
                <span lang="en" className="font-anek-english text-[10px] bg-red-600 text-white font-extrabold px-2 py-0.5 rounded uppercase tracking-wider">VISUAL STORIES</span>
                <h2 lang="en" className="font-anek-english font-extrabold text-[#202020] text-2xl mt-1">Attappadi Documentary & Video Hub</h2>
                <p className="text-sm leading-relaxed text-gray-500 mt-2">{lang === "ta" ? "அட்டப்பாடியின் ஆவணப்படங்கள், களச் செய்திகள் மற்றும் காணொளிகள் நிர்வாகக் குழு வெளியிட்ட பிறகு இங்கே தோன்றும்." : lang === "ml" ? "അട്ടപ്പാടിയിലെ ഡോക്യുമെന്ററികളും ദൃശ്യവാർത്തകളും അഡ്മിൻ പ്രസിദ്ധീകരിച്ച ശേഷം ഇവിടെ ലഭ്യമാകും." : "Documentaries, field reports and videos will appear here when published by the editorial team."}</p>
              </div>
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-600">{lang === "ta" ? "இதுவரை காணொளிகள் வெளியிடப்படவில்லை." : lang === "ml" ? "വീഡിയോകൾ ഇതുവരെ പ്രസിദ്ധീകരിച്ചിട്ടില്ല." : "No videos have been published yet."}</div>
            </section>
          ) : activeSection === "column" ? (
            <section lang={lang} className={`bg-white border border-gray-100 rounded-lg shadow-xs p-5 md:p-6 space-y-6 animate-fade-in ${lang === "ta" ? "font-anek-tamil" : lang === "ml" ? "font-anek-malayalam" : "font-anek-english"}`}>
              <div className="border-b pb-4">
                <span lang="en" className="font-anek-english text-[10px] bg-[#202020] text-[#ffe500] font-extrabold px-2 py-0.5 rounded uppercase tracking-wider">EDITORIAL DESK</span>
                <h2 lang="en" className="font-anek-english font-extrabold text-[#202020] text-2xl mt-1">Valley Columns & Commentary</h2>
                <p className="text-sm leading-relaxed text-gray-500 mt-2">{lang === "ta" ? "அட்டப்பாடி பற்றிய ஆய்வுக் கட்டுரைகளும் கருத்துப் பதிவுகளும் ஆசிரியர் குழு வெளியிட்ட பிறகு இங்கே தோன்றும்." : lang === "ml" ? "അട്ടപ്പാടിയെക്കുറിച്ചുള്ള ലേഖനങ്ങളും വിശകലനങ്ങളും എഡിറ്റോറിയൽ ടീം പ്രസിദ്ധീകരിച്ച ശേഷം ഇവിടെ ലഭ്യമാകും." : "Editorial articles and commentary will appear here after publication."}</p>
              </div>
              <OpinionsWidget lang={lang} section="editorial" />
            </section>
          ) : activeSection === "readers-column" ? (
            <div lang={lang} className={`bg-white border border-gray-100 rounded-lg shadow-xs p-5 md:p-6 space-y-6 animate-fade-in ${lang === "ta" ? "font-anek-tamil" : lang === "ml" ? "font-anek-malayalam" : "font-anek-english"}`}>
              <div className="border-b pb-4">
                <span className="text-[10px] bg-emerald-600 text-white font-extrabold px-2 py-0.5 rounded uppercase tracking-wider">
                  PUBLIC DOMAIN
                </span>
                <h2 lang="en" className="font-anek-english font-extrabold text-[#202020] text-2xl mt-1 leading-tight">
                  Beyond The Desk: Readers' Columns
                </h2>
                <p className="text-xs text-gray-400 mt-1">
                  {readersColumnSubtitle[lang]}
                </p>
              </div>

              <OpinionsWidget lang={lang}><CitizenJournalism lang={lang} /></OpinionsWidget>
            </div>
          ) : activeSection === "local-services" ? (
            <section lang={lang} className={`ao-services-page animate-fade-in ${lang === "ta" ? "font-anek-tamil" : lang === "ml" ? "font-anek-malayalam" : "font-anek-english"}`} aria-labelledby="local-services-title">
              <div className="ao-services-heading">
                <span lang="en" className="ao-services-eyebrow">ATTAPPADI ONLINE · COMMUNITY</span>
                <h2 lang="en" id="local-services-title">Local Services</h2>
                <p>{lang === "en" ? "Gas delivery routes, emergency numbers, local contacts and Lost & Found." : lang === "ta" ? "இன்றைய கேஸ் டெலிவரி, அவசர உதவி எண்கள், உள்ளூர் சேவைகள் மற்றும் Lost & Found." : "ഗ്യാസ് ഡെലിവറി, അടിയന്തര സഹായ നമ്പറുകൾ, നാട്ടിലെ സേവനങ്ങൾ, Lost & Found."}</p>
              </div>
              <DirectoryWidget lang={lang} onDownloadCard={setShareCardTarget} initialTab={localServicesTab} />
            </section>
          ) : activeSection === "bookmarks" ? (
            <div lang={lang} className={`bg-white border border-gray-100 rounded-lg shadow-xs p-5 md:p-6 space-y-6 animate-fade-in ${lang === "ta" ? "font-anek-tamil" : lang === "ml" ? "font-anek-malayalam" : "font-anek-english"}`}>
              <div className="border-b pb-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div>
                  <span className="text-[10px] bg-amber-500 text-slate-900 font-extrabold px-2.5 py-1 rounded-sm uppercase tracking-wider">
                    YOUR LIBRARY
                  </span>
                  <h2 lang="en" className="font-anek-english font-extrabold text-[#202020] text-2xl mt-1 leading-tight flex items-center gap-2">
                    <Bookmark className="w-5 h-5 fill-amber-500 text-amber-500" />
                    Bookmarked Stories
                  </h2>
                  <p className="text-xs text-gray-400 mt-1">
                    {lang === "en" 
                      ? "Saved articles kept on this device for offline or delayed reading."
                      : lang === "ta" ? "பின்னர் படிப்பதற்காக இந்தச் சாதனத்தில் சேமிக்கப்பட்ட செய்திகள்." : "നിങ്ങൾ പിന്നീട് വായിക്കാനായി ഈ ഡിവൈസിൽ മാത്രം സേവ് ചെയ്ത പ്രധാന വാർത്തകൾ."}
                  </p>
                </div>
                {bookmarks.length > 0 && (
                  <button
                    onClick={() => {
                      if (confirm(lang === "en" ? "Clear all saved bookmarks?" : "സേവ് ചെയ്ത വാർത്തകളെല്ലാം ഒഴിവാക്കണോ?")) {
                        setBookmarks([]);
                      }
                    }}
                    className="self-start sm:self-auto px-4 py-1.5 border border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 text-xs font-bold rounded-lg transition uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                  >
                    🗑️ {lang === "en" ? "Clear All" : "എല്ലാം ഒഴിവാക്കുക"}
                  </button>
                )}
              </div>

              {bookmarks.length === 0 ? (
                <div className="text-center py-16 px-4 bg-slate-50/50 rounded-xl border border-dashed border-gray-200/80 max-w-xl mx-auto space-y-4">
                  <div className="w-16 h-16 bg-[#202020]/5 text-[#202020]/80 font-bold rounded-full flex items-center justify-center mx-auto text-xl shadow-xs">
                    📂
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-serif-guardian font-bold text-base text-gray-800">
                      {lang === "ta" ? "சேமிக்கப்பட்ட செய்திகள் எதுவும் இல்லை" : lang === "ml" ? "സേവ് ചെയ്ത വാർത്തകളില്ല" : "Your saved list is empty"}
                    </h3>
                    <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
                      {lang === "en" 
                        ? "Browse regional bulletins or breaking stories and click the Bookmark button inside any article to save it here."
                        : "അട്ടപ്പാടി ഓൺലൈൻ വാർത്തകൾ വായിക്കുമ്പോൾ കാണുന്ന ബുക്ക്‌മാർക്ക് ബട്ടൺ ക്ലിക്ക് ചെയ്ത് വാർത്തകൾ ഇവിടെ സേവ് ചെയ്യാം."}
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveSection("news")}
                    className="px-5 py-2 bg-[#202020] hover:bg-slate-900 text-white font-bold text-xs rounded-lg transition uppercase tracking-widest cursor-pointer"
                  >
                    👉 {lang === "en" ? "Explore News Feed" : "വാർത്തകൾ കാണുക"}
                  </button>
                </div>
              ) : (
                <LatestNews 
                  news={news.filter(n => bookmarks.includes(n.id))}
                  today={todayNewsDay}
                  lang={lang}
                  activeRegion={"all"}
                  onPostSelect={handleArticleClick}
                  onDownloadCard={setShareCardTarget}
                  bookmarks={bookmarks}
                  onToggleBookmark={toggleBookmark}
                />
              )}
            </div>
          ) : (
            <>
              <div id="latest-news-section" className="border-b border-[#202020] pb-2 mb-4 flex justify-between items-center bg-slate-50 p-2.5 rounded border border-gray-100">
                <h3 lang={lang} className="ao-localized-content font-serif-guardian font-black text-[#202020] text-lg uppercase tracking-tight">
                  {{ en: "All News", ml: "എല്ലാ വാർത്തകളും", ta: "அனைத்துச் செய்திகளும்" }[lang]}
                </h3>
                
              </div>

              {newsFailed && <p role="status" className="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-slate-700">
                {lang === "en" ? "News is temporarily unavailable. Please try again later." : lang === "ta" ? "செய்திகள் தற்காலிகமாகக் கிடைக்கவில்லை. பிறகு மீண்டும் முயலுங்கள்." : "വാർത്തകൾ താൽക്കാലികമായി ലഭ്യമല്ല. പിന്നീട് വീണ്ടും ശ്രമിക്കുക."}
              </p>}
              <LatestNews 
                news={currentNews}
                today={todayNewsDay}
                tab="all"
                showTabs={false}
                loading={loadingNewsList}
                failed={newsFailed}
                lang={lang}
                activeRegion={activeRegion}
                onRegionChange={setActiveRegion}
                onPostSelect={handleArticleClick}
                onDownloadCard={setShareCardTarget}
                bookmarks={bookmarks}
                onToggleBookmark={toggleBookmark}
              />
            </>
          )}
        </section>

        {/* RIGHT COLUMN: Interactive utility Sidebar widget board (Col spans 4) */}
        {isNewsSection && !isHomepage && (
          <aside className="lg:col-span-4 space-y-6">
            {/* Bookmarked Stories Sidebar Widget */}
            <div className="bg-white border border-gray-100 rounded-lg shadow-sm p-4 space-y-4">
              <div className="border-b pb-2 flex justify-between items-center">
                <h4 lang="en" className="ao-fixed-ui font-serif-guardian font-extrabold text-[#202020] text-sm uppercase tracking-tight flex items-center gap-1.5">
                  <Bookmark className="w-4 h-4 fill-amber-500 text-amber-500" />
                  Saved News
                </h4>
                {bookmarks.length > 0 && (
                  <span className="text-[10px] bg-amber-100 text-[#202020] font-extrabold px-2 py-0.5 rounded-full font-mono">
                    {bookmarks.length}
                  </span>
                )}
              </div>
              
              {bookmarks.length === 0 ? (
                <p lang={lang} className="ao-localized-content text-[11px] text-gray-500 italic font-medium leading-relaxed">
                  {lang === "en" 
                    ? "No bookmarked articles. Click the Bookmark icon on any article to save it for quick access." 
                    : lang === "ta" ? "சேமிக்கப்பட்ட செய்திகள் இல்லை. பின்னர் படிக்க, செய்தியில் உள்ள புக்மார்க் சின்னத்தைத் தேர்ந்தெடுக்கவும்." : "വാർത്തകളൊന്നും സൂക്ഷിച്ചിട്ടില്ല. വേഗത്തിൽ വായിക്കാൻ വാർത്തകളിലെ ബുക്ക്‌മാർക്ക് ഐക്കൺ ക്ലിക്ക് ചെയ്യുക."}
                </p>
              ) : (
                <div className="space-y-3">
                  {news
                    .filter(n => bookmarks.includes(n.id))
                    .slice(0, 5) // Show top 5
                    .map((item) => (
                      <div 
                        key={item.id} 
                        onClick={() => handleArticleClick(item)}
                        className="flex gap-2.5 items-center group cursor-pointer hover:bg-slate-50 p-1.5 rounded transition duration-200"
                        title={lang === "en" ? "Read Article" : "വായിക്കുക"}
                      >
                        <img 
                          src={item.image} 
                          alt="" 
                          className="w-10 h-10 object-cover rounded shadow-inner shrink-0" 
                        />
                        <div className="flex-1 min-w-0">
                          <h5 className="font-black text-xs text-slate-800 leading-tight line-clamp-2 group-hover:text-[#3a3a3a] transition">
                            {lang === "ml" ? item.titleMl : lang === "ta" ? (item.titleTa || item.titleEn) : item.titleEn}
                          </h5>
                          <span className="text-[9px] text-gray-400 font-medium">
                            {new Date(item.publishedAt).toLocaleDateString()}
                          </span>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleBookmark(item.id);
                          }}
                          className="p-1 hover:bg-red-50 hover:text-red-600 rounded transition cursor-pointer text-slate-300"
                          title={lang === "en" ? "Remove" : "ഒഴിവാക്കുക"}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  {bookmarks.length > 5 && (
                    <button
                      onClick={() => setActiveSection("bookmarks")}
                      className="w-full text-center text-xs text-[#202020] font-extrabold hover:underline pt-1 block cursor-pointer"
                    >
                      {lang === "en" ? `View all ${bookmarks.length} bookmarks →` : `എല്ലാ ${bookmarks.length} വാർത്തകളും കാണുക →`}
                    </button>
                  )}
                </div>
              )}
            </div>


          </aside>
        )}

      </main>

      {/* Commercial promotions follow the editorial feed, keeping news above the fold. */}
      <section lang="en" className="ao-edition-strip ao-sponsored" aria-label="Sponsored and promotions">
          <h2 className="ao-sponsored-label">SPONSORED &amp; PROMOTIONS</h2>
          <div className="ao-edition-promos">
              {[0, 1].map(slot => (
                <div key={slot} className="ao-edition-promo relative min-w-0 overflow-hidden rounded-xl">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div key={String(adSlide % carouselForSlot(slot).length) + "-" + slot}
                      initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -28 }} transition={{ duration: 0.55 }}
                      className="w-full">
                      {renderCarouselAd(carouselForSlot(slot)[adSlide % carouselForSlot(slot).length])}
                    </motion.div>
                  </AnimatePresence>
                </div>
              ))}
          </div>
        </section>

      {/* 5. USER OPINIONS BROAD BOARD */}
      {isNewsSection && (
        <section className="bg-[#f4f8ef] border-y border-[#dce7d8] mt-5 py-8 px-4 md:py-12 md:px-8">
          <div className="max-w-7xl mx-auto">
            {isHomepage && <OpinionsWidget lang={lang} section="editorial" latestOnly onViewAll={() => { setActiveSection("column"); setSearchQuery(""); window.scrollTo({ top: 0, behavior: "smooth" }); }} />}
            <div className="border-b border-gray-200 pb-3 mb-8">
              <h3 lang="en" className="ao-home-section-heading font-anek-english uppercase">
                READERS' COLUMN
              </h3>
              <p lang={lang} className={`text-xs text-gray-500 mt-1 ${lang === "ta" ? "font-anek-tamil" : lang === "ml" ? "font-anek-malayalam" : "font-anek-english"}`}>
                {readersColumnSubtitle[lang]}
              </p>
            </div>
            <OpinionsWidget lang={lang}><CitizenJournalism lang={lang} /></OpinionsWidget>
          </div>
        </section>
      )}

      {/* 5. DYNAMIC SPONSORSHIP / AD DETAIL OVERLAY */}
      <AnimatePresence>
        {activeAdDetail && (
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-[100]">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl shadow-2xl max-w-sm w-full overflow-hidden border border-gray-150 flex flex-col text-xs text-slate-850"
            >
              {activeAdDetail.image ? (
                <div className="w-full h-44 relative bg-slate-900 shrink-0">
                  <img 
                    src={activeAdDetail.image} 
                    alt={activeAdDetail.title} 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-2 left-2 bg-black/60 text-yellow-400 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded shadow">
                    Verified Sponsor
                  </div>
                </div>
              ) : (
                <div className="w-full h-24 bg-gradient-to-br from-[#202020] to-[#282828] flex items-center justify-center p-4 text-center shrink-0">
                  <div className="text-yellow-400 uppercase font-black tracking-widest text-[10px]">
                    Sponsorship Partner
                  </div>
                </div>
              )}

              <div className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <h3 className="text-sm font-black text-slate-900 tracking-tight leading-tight">
                    {activeAdDetail.title}
                  </h3>
                  <p className="text-slate-550 leading-relaxed font-semibold text-[11px]">
                    {activeAdDetail.subtitle}
                  </p>
                </div>

                {activeAdDetail.contact && (
                  <div className="p-3 bg-slate-50 border rounded-lg flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">Contact Line</span>
                      <strong className="text-slate-800 text-xs font-mono">{activeAdDetail.contact}</strong>
                    </div>
                    <a 
                      href={`tel:${activeAdDetail.contact}`}
                      className="px-3 py-1.5 bg-[#202020] hover:bg-slate-900 text-[#ffe500] font-black text-[10px] rounded uppercase tracking-wider transition shadow-xs shrink-0"
                    >
                      Call Now
                    </a>
                  </div>
                )}

                <div className="flex gap-2 justify-end border-t pt-4">
                  <button
                    onClick={() => setActiveAdDetail(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded cursor-pointer transition text-[10px] uppercase font-sans tracking-wide"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FOOTER */}
      <footer lang="en" className="bg-[#171717] text-gray-300 py-12 px-6 md:px-12 border-t-4 border-[#a3f000] font-anek-english">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <div className="space-y-3">
            <div className="flex items-center gap-3"><img src="/attappadi-mark.svg" alt="" className="h-14 w-14 shrink-0 object-contain rounded-full bg-white p-1 ring-1 ring-white/30" /><span className="ao-brand-wordmark text-xl sm:text-2xl font-extrabold text-white">attappadi <span className="text-[#94d900]">online</span></span></div>
            <p className="text-xs leading-relaxed text-gray-400">
              Local news in Malayalam, English and Tamil, covering Mukkali, Thavalam, Agali, Kottathara, Sholayur, Pudur, Anaikatty, Jellippara, and Chittur. Elevating the tribal block’s native voice.
            </p>
          </div>

          <div className="space-y-3">
            <h5 className="text-sm font-bold text-[#fcfcfb] uppercase tracking-wider">Quick Geographical Desks</h5>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-xs text-slate-300 font-semibold uppercase">
              <button onClick={() => handleRegionClick("agali")} className="hover:text-[#a3f000] text-left transition cursor-pointer font-bold flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" /> Agali</button>
              <button onClick={() => handleRegionClick("mukkali")} className="hover:text-[#a3f000] text-left transition cursor-pointer font-bold flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" /> Mukkali</button>
              <button onClick={() => handleRegionClick("thavalam")} className="hover:text-[#a3f000] text-left transition cursor-pointer font-bold flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" /> Thavalam</button>
              <button onClick={() => handleRegionClick("kottathara")} className="hover:text-[#a3f000] text-left transition cursor-pointer font-bold flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" /> Kottathara</button>
              <button onClick={() => handleRegionClick("sholayur")} className="hover:text-[#a3f000] text-left transition cursor-pointer font-bold flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" /> Sholayur</button>
              <button onClick={() => handleRegionClick("pudur")} className="hover:text-[#a3f000] text-left transition cursor-pointer font-bold flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" /> Pudur</button>
              <button onClick={() => handleRegionClick("anaikkatty")} className="hover:text-[#a3f000] text-left transition cursor-pointer font-bold flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" /> Anaikatty</button>
              <button onClick={() => handleRegionClick("jellippara")} className="hover:text-[#a3f000] text-left transition cursor-pointer font-bold flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" /> Jellippara</button>
              <button onClick={() => handleRegionClick("chittur")} className="hover:text-[#a3f000] text-left transition cursor-pointer font-bold flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" /> Chittur</button>
            </div>
          </div>

          <div className="space-y-3">
            <h5 className="text-sm font-bold text-[#fcfcfb] uppercase tracking-wider">Editorial Standards</h5>
            <p className="text-xs text-gray-400 leading-relaxed">
              Local reporting, independent commentary and reader contributions for the Attappadi hills. Citizen submissions are reviewed before publication.
            </p>
            <nav aria-label="Publication information" className="grid grid-cols-2 gap-2 text-sm text-white">
              <a className="hover:text-[#a3f000] underline" href={`/about/${lang}`}>About</a>
              <a className="hover:text-[#a3f000] underline" href={`/contact/${lang}`}>Contact</a>
              <a className="hover:text-[#a3f000] underline" href={`/editorial-policy/${lang}`}>Editorial Policy</a>
              <a className="hover:text-[#a3f000] underline" href={`/privacy/${lang}`}>Privacy</a>
              <a className="hover:text-[#a3f000] underline" href={`/notices/${lang}`}>Notices &amp; Alerts</a>
            </nav>
            <a href="mailto:attappadi.online@gmail.com" className="block text-sm break-all hover:text-[#a3f000]">attappadi.online@gmail.com</a>
          </div>

        </div>

        <div className="max-w-7xl mx-auto mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-400">
          <p>
            © <span 
              onDoubleClick={() => { window.location.hash = "#admin-portal-attappadi"; }} 
              className="cursor-default select-none hover:text-[#a3f000] transition-colors font-medium"
              title="Editorial Desk"
            >2026</span> Attappadi Online. All rights reserved by the respective communities.
          </p>
        </div>
      </footer>

    </div>
    </div>}
    {shareCardTarget && <ShareCardModal isOpen onClose={() => setShareCardTarget(null)} data={shareCardTarget} lang={lang} />}
    </>
  );
}
