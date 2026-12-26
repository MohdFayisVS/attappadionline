import { lpgRouteCardContent, renderLpgRouteCard } from "../utils/lpgRouteCard";
import { CARD_BRAND, loadCardMark, paintCardBrand } from "../utils/portraitCardBrand";
import { articleCategoryBadge, articleCategoryLabel } from "../utils/articleTopics";
import { noticePath } from "../utils/noticeLinks";
import { articleShareUrl } from "../utils/articleLinks";
import { useState, useEffect } from "react";
import { wrapCardText } from "../utils/cardText";
import { newsShareArtworkCrop } from "../utils/newsShareArtwork";
import { breakingNewsShareStyle, fitNewsShareHeadline, newsShareSummaryLines, NEWS_SHARE_HEIGHT, NEWS_SHARE_WIDTH } from "../utils/newsShareLayout";
import { X, Download, Share2, Copy, Check, Languages } from "lucide-react";
import { NewsPost, EventItem, NoticeItem, LpgDelivery } from "../types";

interface ShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: NewsPost | EventItem | NoticeItem | LpgDelivery | null;
  lang: "en" | "ml" | "ta";
}

export default function ShareCardModal({ isOpen, onClose, data, lang: defaultLang }: ShareCardModalProps) {
  if (!isOpen || !data) return null;
  return <ShareCardContent data={data} lang={defaultLang} onClose={onClose} />;
}

function ShareCardContent({ data, lang: defaultLang, onClose }: Omit<ShareCardModalProps, "isOpen" | "data"> & { data: NonNullable<ShareCardModalProps["data"]> }) {

  // Determine if it is a NewsPost, an EventItem, a NoticeItem, or an LpgDelivery
  const isNews = "category" in data;
  const isNotice = "severity" in data;
  const isLpg = "agencyNameEn" in data;
  
  // State tracking for language preference toggle
  const [lang, setLang] = useState<"ml" | "en" | "ta">(defaultLang || "ml");
  const [includeSummary, setIncludeSummary] = useState(false);
  const [output, setOutput] = useState<{ blob: Blob; url: string; lang: typeof lang; source: typeof data; includeSummary: boolean } | null>(null);
  const [renderFailed, setRenderFailed] = useState(false);
  const currentOutput = output?.lang === lang && output.source === data && output.includeSummary === includeSummary ? output : null;
  const [isSharing, setIsSharing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [copied, setCopied] = useState(false);

  // Parse fields safely based on type
  const title = isNews 
    ? (lang === "ta" ? ((data as NewsPost).titleTa || (data as NewsPost).titleEn) : lang === "ml" ? (data as NewsPost).titleMl : (data as NewsPost).titleEn)
    : isNotice
      ? (lang === "ta" ? ((data as NoticeItem).titleTa || (data as NoticeItem).titleEn) : lang === "ml" ? (data as NoticeItem).titleMl : (data as NoticeItem).titleEn)
      : isLpg
        ? (lang === "ta" ? ((data as LpgDelivery).agencyNameTa || (data as LpgDelivery).agencyNameEn) : lang === "ml" ? (data as LpgDelivery).agencyNameMl : (data as LpgDelivery).agencyNameEn)
        : (lang === "ta" ? ((data as EventItem).titleTa || (data as EventItem).titleEn) : lang === "ml" ? (data as EventItem).titleMl : (data as EventItem).titleEn);

  const lpg = isLpg ? data as LpgDelivery : null;
  const event = !isNews && !isNotice && !isLpg ? data as EventItem : null;
  const lpgRoute = lpg ? lpgRouteCardContent(lpg, lang) : null;

  const summary = isNews
    ? (lang === "ta" ? ((data as NewsPost).contentTa || (data as NewsPost).contentEn) : lang === "ml" ? (data as NewsPost).contentMl : (data as NewsPost).contentEn)
    : isNotice
      ? (lang === "ta" ? ((data as NoticeItem).contentTa || (data as NoticeItem).contentEn) : lang === "ml" ? (data as NoticeItem).contentMl : (data as NoticeItem).contentEn)
      : event ? [
            [event.time, lang === "ta" ? event.locationTa || event.locationEn : lang === "ml" ? event.locationMl : event.locationEn].filter(Boolean).join(" · "),
            lang === "ta" ? event.descriptionTa || event.descriptionEn : lang === "ml" ? event.descriptionMl : event.descriptionEn,
          ].filter(Boolean).join("\n") : "";

  const image = isNews 
    ? (data as NewsPost).image 
    : isNotice
      ? ((data as NoticeItem).image || "")
      : "";

  const dateStr = isNews
    ? new Date((data as NewsPost).publishedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })
    : isNotice
      ? new Date((data as NoticeItem).date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })
      : isLpg
        ? (data as LpgDelivery).date
        : new Date((data as EventItem).date).toLocaleDateString(lang === "ml" ? "ml-IN" : lang === "ta" ? "ta-IN" : "en-US");

  const badgeText = isNews 
    ? (articleCategoryLabel(data as NewsPost, lang) || "News").toUpperCase()
    : isNotice
      ? (lang === "ml"
          ? ({ caution: "ജാഗ്രത", attention: "ശ്രദ്ധിക്കുക" }[data.type] || "അറിയിപ്പ്")
          : lang === "ta"
            ? ({ caution: "எச்சரிக்கை", attention: "கவனம்" }[data.type] || "அறிவிப்பு")
            : ({ caution: "CAUTION", attention: "ATTENTION" }[data.type] || "NOTICE"))
      : isLpg
        ? (lang === "ml" ? "എൽപിജി വിതരണം" : lang === "ta" ? "எரிவாயு விநியோகம்" : "LPG DELIVERY")
        : (lang === "ml" ? "പരിപാടി" : lang === "ta" ? "நிகழ்ச்சி" : "EVENT");

  // Dynamic absolute share link
  const shareOrigin = typeof window !== "undefined" ? window.location.origin : "https://attappadionline.in";
  const cardShareUrl = isNews
    ? articleShareUrl(shareOrigin, data.id, lang)
    : isNotice ? new URL(noticePath(data.id, lang), shareOrigin).href
    : `${shareOrigin}/?activeSection=${isLpg ? "local-services" : "events"}&id=${encodeURIComponent(data.id)}`;

  const shareText = isLpg
    ? `LPG Gas Delivery: ${title}`
    : `Attappadi Online ${isNotice ? "Notice" : "News"}: ${title}`;

  // Direct Social Share links
  const socialShares = {
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText + "\n" + cardShareUrl)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(cardShareUrl)}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(cardShareUrl)}&text=${encodeURIComponent(shareText)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(cardShareUrl)}&text=${encodeURIComponent(shareText)}`
  };

  const handleShareClick = (platform: "whatsapp" | "facebook" | "twitter" | "telegram") => {
    window.open(socialShares[platform], "_blank", "width=600,height=450,resizable=yes");
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(cardShareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const paintEditorialCard = async (): Promise<Blob | null> => {
    const ink = CARD_BRAND.ink;
    const green = CARD_BRAND.green;
    const breakingStyle = breakingNewsShareStyle(isNews ? (data as NewsPost).category : undefined);
    const width = 800;
    const pad = 44;
    const innerWidth = width - pad * 2;
    const font = lang === "ml" ? "Anek Malayalam" : lang === "ta" ? "Anek Tamil" : "Anek Latin";
    const headlineFont = (size: number) => `800 ${size}px '${font}', sans-serif`;

    const cover = await new Promise<HTMLImageElement | null>((resolve) => {
      if (!image || image === "/attappadi-mark.svg") { resolve(null); return; }
      const img = new Image();
      img.crossOrigin = "anonymous";
      const timer = setTimeout(() => resolve(null), 3000);
      img.onload = () => { clearTimeout(timer); resolve(img); };
      img.onerror = () => { clearTimeout(timer); resolve(null); };
      img.src = image;
    });

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;

    // Probe a small thumbnail so a full-sized photo is never read back.
    let crop: ReturnType<typeof newsShareArtworkCrop> = null;
    if (cover && !isNotice) {
      canvas.width = 160;
      canvas.height = 90;
      ctx.drawImage(cover, 0, 0, 160, 90);
      const thumb = ctx.getImageData(0, 0, 160, 90).data;
      crop = newsShareArtworkCrop(cover.naturalWidth, cover.naturalHeight, (x, y) => {
        const offset = 4 * (Math.floor(y * 90 / cover.naturalHeight) * 160 + Math.floor(x * 160 / cover.naturalWidth));
        return [thumb[offset], thumb[offset + 1], thumb[offset + 2]];
      });
    }
    const footerY = 902;
    const utility = Boolean(event);
    const titleBudget = utility ? 240 : isNotice ? (cover ? 230 : 290) : (cover ? 344 : 570);
    const fit = fitNewsShareHeadline(title, innerWidth, titleBudget, (line, size) => {
      ctx.font = headlineFont(size);
      return ctx.measureText(line);
    });

    let summaryFont = `500 26px '${font}', sans-serif`;
    let summaryStep = 38;
    let summaryLines: string[] = [];
    ctx.font = summaryFont;
    if ((isNotice || utility) && summary?.trim()) {
      // Fit the notice details before abbreviating. Keep the headline intact and
      // preserve a readable body size, even for a long multilingual notice.
      const paragraphs = utility ? summary.trim().split("\n") : [summary.trim().replace(/\s+/gu, " ")];
      const bodyBudget = cover ? 290 : utility ? 360 : 435;
      for (let size = 30; size >= 22; size--) {
        summaryFont = `500 ${size}px '${font}', sans-serif`;
        summaryStep = Math.ceil(size * 1.4);
        ctx.font = summaryFont;
        const measure = (line: string) => ctx.measureText(line).width;
        const maxLines = Math.floor((bodyBudget - 39) / summaryStep) + 1;
        summaryLines = paragraphs.flatMap(body => wrapCardText(body, innerWidth, measure));
        if (summaryLines.length <= maxLines) break;
        if (size === 22) {
          summaryLines = paragraphs.flatMap(body => wrapCardText(body, innerWidth - measure("…"), measure)).slice(0, maxLines);
          summaryLines[maxLines - 1] = summaryLines[maxLines - 1].replace(/[,;:]+$/u, "") + "…";
        }
      }
    } else if (includeSummary) {
      summaryLines = newsShareSummaryLines(summary, lang, innerWidth, line => ctx.measureText(line).width);
    }
    const summaryHeight = summaryLines.length ? summaryLines.length * summaryStep + 13 : 0;
    const blockHeight = fit.height + summaryHeight;
    const titleY = utility ? Math.max(290, footerY - 50 - blockHeight) : cover ? footerY - 32 - blockHeight : (footerY - blockHeight) / 2 + 28;
    const metaY = titleY - 42;
    const artTop = 26;
    const artHeight = metaY - 25 - artTop;
    canvas.width = NEWS_SHARE_WIDTH;
    canvas.height = NEWS_SHARE_HEIGHT;
    const scale = NEWS_SHARE_WIDTH / width;
    ctx.scale(scale, scale);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, NEWS_SHARE_HEIGHT / scale);
    ctx.fillStyle = breakingStyle?.banner || CARD_BRAND.accent;
    ctx.fillRect(0, 0, width, 6);

    if (cover) {
      const artX = 22;
      const artWidth = width - artX * 2;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(artX, artTop, artWidth, artHeight, 15);
      ctx.clip();
      if (isNotice) {
        // Notice attachments can be signed documents; do not crop them.
        ctx.fillStyle = "#f4f8ef";
        ctx.fillRect(artX, artTop, artWidth, artHeight);
        const k = Math.min((artWidth - 24) / cover.naturalWidth, (artHeight - 24) / cover.naturalHeight);
        const w = cover.naturalWidth * k;
        const h = cover.naturalHeight * k;
        ctx.drawImage(cover, (width - w) / 2, artTop + (artHeight - h) / 2, w, h);
      } else if (crop) {
        ctx.fillStyle = "#f4f8ef";
        ctx.fillRect(artX, artTop, artWidth, artHeight);
        const k = Math.min((artWidth - 24) / crop.width, (artHeight - 24) / crop.height);
        const w = crop.width * k;
        const h = crop.height * k;
        ctx.globalCompositeOperation = "multiply";
        ctx.drawImage(cover, crop.x, crop.y, crop.width, crop.height, (width - w) / 2, artTop + (artHeight - h) / 2, w, h);
      } else {
        const k = Math.max(artWidth / cover.naturalWidth, artHeight / cover.naturalHeight);
        const w = artWidth / k;
        const h = artHeight / k;
        ctx.drawImage(cover, (cover.naturalWidth - w) / 2, (cover.naturalHeight - h) / 2, w, h, artX, artTop, artWidth, artHeight);
      }
      ctx.restore();
    }

    if (utility) {
      const top = 30, h = artHeight, center = width / 2;
      ctx.fillStyle = CARD_BRAND.paper;
      ctx.beginPath(); ctx.roundRect(22, top, width - 44, h, 16); ctx.fill();
      ctx.save();
      ctx.translate(center, top + h / 2);
      const size = Math.min(h * 0.72, 310);
      ctx.scale(size / 100, size / 100);
      ctx.lineWidth = 2.8;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.strokeStyle = CARD_BRAND.ink;
      ctx.fillStyle = "#d8e9ca";
      ctx.beginPath(); ctx.ellipse(0, 0, 54, 47, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.roundRect(-33, -28, 66, 62, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-33, -10); ctx.lineTo(33, -10); ctx.moveTo(-17, -35); ctx.lineTo(-17, -21); ctx.moveTo(17, -35); ctx.lineTo(17, -21); ctx.stroke();
      ctx.fillStyle = CARD_BRAND.accent;
      ctx.beginPath(); ctx.roundRect(-8, 1, 16, 17, 3); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `800 22px '${isNews ? "Anek Latin" : font}', sans-serif`;
    const topicPadding = breakingStyle?.horizontalPadding || 0;
    const topicWidth = Math.min(innerWidth - 200 - topicPadding * 2, ctx.measureText(badgeText).width);
    if (breakingStyle) {
      ctx.fillStyle = breakingStyle.banner;
      ctx.beginPath();
      ctx.roundRect(pad, metaY - breakingStyle.height / 2, topicWidth + topicPadding * 2, breakingStyle.height, 6);
      ctx.fill();
    }
    ctx.fillStyle = breakingStyle?.label || (isNews ? (articleCategoryBadge(data as NewsPost, true)?.style.color || green) : green);
    ctx.fillText(badgeText, pad + topicPadding, metaY, topicWidth);
    ctx.font = "600 21px 'Anek Latin', sans-serif";
    ctx.fillStyle = "#565e56";
    if (dateStr !== "Invalid Date") ctx.fillText(dateStr, pad + topicWidth + topicPadding * 2 + 24, metaY);

    ctx.textBaseline = "alphabetic";
    ctx.font = headlineFont(fit.size);
    ctx.fillStyle = breakingStyle?.banner || ink;
    fit.lines.forEach((line, index) => ctx.fillText(line, pad, titleY + fit.ascent + index * fit.step));
    ctx.font = summaryFont;
    ctx.fillStyle = "#404940";
    summaryLines.forEach((line, index) => ctx.fillText(line, pad, titleY + fit.height + 39 + index * summaryStep));

    ctx.fillStyle = CARD_BRAND.rule;
    ctx.fillRect(pad, footerY, innerWidth, 2);
    paintCardBrand(ctx, await loadCardMark(), pad, footerY + 39, 38);
    return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  };

  const generateCanvasImageBlob = async (): Promise<Blob | null> => {
    try {
      if (lpg) return await renderLpgRouteCard(lpg, lang);
      const families = ["Anek Latin", "Anek Malayalam", "Anek Tamil"];
      await Promise.allSettled([
        ...families.flatMap(family => [document.fonts.load(`800 34px '${family}'`, title), document.fonts.load(`500 26px '${family}'`, summary)]),
        document.fonts.load("italic 800 34px 'Playfair Display'"),
      ]);
      await document.fonts.ready;
      return await paintEditorialCard();
    } catch (error) {
      console.error("Card rendering failed", error);
      return null;
    }
  };

  useEffect(() => {
    let active = true;
    let url: string | undefined;
    setRenderFailed(false);
    setIsSuccess(false);
    void generateCanvasImageBlob().then(blob => {
      if (!active) return;
      if (!blob) { setRenderFailed(true); return; }
      url = URL.createObjectURL(blob);
      setOutput({ blob, url, lang, source: data, includeSummary });
    });
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [lang, data, includeSummary]);

  const filename = `attappadionline_card_${data.id.replace(/[^\w-]/g, "") || "news"}.png`;

  const handleDownloadCard = () => {
    if (!currentOutput) return;
    const link = document.createElement("a");
    link.href = currentOutput.url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setIsSuccess(true);
  };

  const handleShareCard = async () => {
    if (!currentOutput) return;
    const file = new File([currentOutput.blob], filename, { type: "image/png" });
    if (!navigator.share || !navigator.canShare?.({ files: [file] })) {
      handleDownloadCard();
      return;
    }
    setIsSharing(true);
    try { await navigator.share({ files: [file], title: title || "Attappadi Online" }); }
    catch (error) { if ((error as Error).name !== "AbortError") handleDownloadCard(); }
    finally { setIsSharing(false); }
  };

  return (
    <div id="share-card-modal-container" className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[120] flex items-center justify-center p-4 overflow-y-auto">
      
      {/* Container Modals Grid */}
      <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl max-w-4xl w-full flex flex-col md:flex-row overflow-hidden shadow-2xl my-auto max-h-[92vh] overflow-y-auto">
        
        {/* Left Aspect: Display identical looking card previews */}
        <div className="flex-1 p-6 md:p-8 flex flex-col items-center justify-center bg-slate-950 border-b md:border-b-0 md:border-r border-slate-800 relative min-h-[420px] md:min-h-[520px]">
          <span className="absolute top-4 left-4 text-[10px] text-slate-500 font-extrabold uppercase tracking-widest select-none">
            Card Output Preview
          </span>

          {currentOutput ? (
            <img src={currentOutput.url} alt={lpgRoute ? [...lpgRoute.stops, lpgRoute.agency, lpgRoute.date, lpgRoute.status, lpgRoute.phone].filter(Boolean).join(" · ") : title || "Attappadi Online card"} lang={lang}
              className="mt-5 h-auto w-full max-w-[420px] rounded-lg shadow-xl" />
          ) : <p role="status" className="my-10 text-sm text-slate-300">
            {renderFailed ? "Could not create the card. Close it and try again." : "Rendering card preview…"}
          </p>}
        </div>

        {/* Right Aspect: Controls */}
        <div className="w-full md:w-[350px] p-6 md:p-8 flex flex-col justify-between bg-slate-900">
          
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-[#ffe500] font-black text-xs tracking-widest uppercase flex items-center gap-1.5">
                  📁 DOWNLOAD & SHARE
                </h3>
                <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                  1080 × 1350 · Download or share the exact card shown.
                </p>
              </div>
              <button 
                onClick={onClose}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Language Switch Toggle control */}
            <div className="space-y-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                <Languages className="w-3.5 h-3.5" /> Toggle Card Language
              </span>
              <div className="grid grid-cols-3 bg-slate-950 p-1 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => setLang("ml")}
                  className={`py-1.5 text-xs font-bold rounded-md transition ${lang === "ml" ? "bg-[#ffe500] text-slate-950" : "text-slate-400 hover:text-white"}`}
                >
                  മലയാളം
                </button>
                <button type="button" onClick={() => setLang("ta")} className={`py-1.5 text-xs font-bold rounded-md transition ${lang === "ta" ? "bg-[#ffe500] text-slate-950" : "text-slate-400 hover:text-white"}`}>
                  தமிழ்
                </button>
                <button
                  type="button"
                  onClick={() => setLang("en")}
                  className={`py-1.5 text-xs font-bold rounded-md transition ${lang === "en" ? "bg-[#ffe500] text-slate-950" : "text-slate-400 hover:text-white"}`}
                >
                  English
                </button>
              </div>
            </div>

            {isNews && summary?.trim() && (
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                <input type="checkbox" checked={includeSummary} onChange={event => setIncludeSummary(event.target.checked)}
                  className="h-4 w-4 accent-[#90c54c]" />
                {lang === "ml" ? "ചുരുക്കം ചേർക്കുക" : lang === "ta" ? "சுருக்கத்தைச் சேர்க்கவும்" : "Include summary"}
              </label>
            )}

            {/* Direct Platform Quick Shares */}
            <div className="space-y-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                ⚡ {isNotice ? "Share notice link" : "Share article link"}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleShareClick("whatsapp")}
                  className="py-2 px-3 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <span>WhatsApp</span>
                </button>
                <button
                  onClick={() => handleShareClick("facebook")}
                  className="py-2 px-3 bg-[#1877F2] hover:bg-[#155fc2] text-white rounded text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <span>Facebook</span>
                </button>
                <button
                  onClick={() => handleShareClick("twitter")}
                  className="py-2 px-3 bg-[#000000] border border-slate-700 hover:bg-slate-800 text-white rounded text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <span>X / Twitter</span>
                </button>
                <button
                  onClick={() => handleShareClick("telegram")}
                  className="py-2 px-3 bg-[#0088cc] hover:bg-[#0077b5] text-white rounded text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <span>Telegram</span>
                </button>
              </div>
            </div>

            {/* Clipboard Copy link */}
            <div className="pt-2">
              <button
                onClick={handleCopyLink}
                className="w-full py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 rounded text-xs text-slate-300 font-bold flex items-center justify-center gap-2 transition"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-400">Copied to Clipboard!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy Web Share Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-800 space-y-3 mt-4 md:mt-0">
            {isSuccess && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-2 rounded text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Card saved successfully to device download storage!</span>
              </div>
            )}

            {/* Core Action Buttons */}
            <div className="flex flex-col gap-2">
              {/* Share directly using browser dialogs */}
              <button
                onClick={handleShareCard}
                disabled={isSharing || !currentOutput}
                className="w-full py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs uppercase tracking-widest rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Share2 className="w-4 h-4" />
                <span>{isSharing ? "Sharing Dialog Active..." : "Share Card Image"}</span>
              </button>

              {/* Download image file */}
              <button
                onClick={handleDownloadCard}
                disabled={!currentOutput}
                className="w-full py-2.5 bg-[#ffe500] hover:bg-[#e6ce00] text-slate-950 font-extrabold text-xs uppercase tracking-widest rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-md"
              >
                {!currentOutput && !renderFailed ? (
                  <>
                    <span className="animate-spin text-slate-950 text-xs">⏳</span>
                    <span>Saving Card...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 text-slate-950" />
                    <span>Download Card</span>
                  </>
                )}
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
