import { articleCardLabel } from "../utils/articleTopics";
import { articleShareUrl } from "../utils/articleLinks";
import { useState, useEffect } from "react";
import { wrapCardText } from "../utils/cardText";
import { newsShareArtworkCrop } from "../utils/newsShareArtwork";
import { fitNewsShareHeadline, newsShareSummaryLines, NEWS_SHARE_HEIGHT, NEWS_SHARE_WIDTH } from "../utils/newsShareLayout";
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

  const summary = isNews
    ? (lang === "ta" ? ((data as NewsPost).contentTa || (data as NewsPost).contentEn) : lang === "ml" ? (data as NewsPost).contentMl : (data as NewsPost).contentEn)
    : isNotice
      ? (lang === "ta" ? ((data as NoticeItem).contentTa || (data as NoticeItem).contentEn) : lang === "ml" ? (data as NoticeItem).contentMl : (data as NoticeItem).contentEn)
      : isLpg
        ? (lang === "en" 
            ? `📍 Areas Covered:\n${(data as LpgDelivery).areasEn}\n\n⚡ Status: ${(data as LpgDelivery).statusEn === "Delivering Today" ? "Delivering Today" : (data as LpgDelivery).statusEn}\n📞 Helpline No.: ${(data as LpgDelivery).contact}`
            : `📍 ഉൾപ്പെടുന്ന മേഖലകൾ:\n${(data as LpgDelivery).areasMl}\n\n⚡ Status: ${((data as LpgDelivery).statusMl === "ഇന്നത്തെ ഡെലിവറി" || (data as LpgDelivery).statusMl === "ഇന്ന് വിതരണമുണ്ട്") ? "ഇന്ന് വിതരണമുണ്ട്" : (data as LpgDelivery).statusMl}\n📞 ഹെൽപ്‌ലൈൻ: ${(data as LpgDelivery).contact}`)
        : (lang === "ta" ? ((data as EventItem).descriptionTa || (data as EventItem).descriptionEn) : lang === "ml" ? (data as EventItem).descriptionMl : (data as EventItem).descriptionEn);

  const image = isNews 
    ? (data as NewsPost).image 
    : isNotice
      ? ((data as NoticeItem).image || "")
      : isLpg
        ? ""
        : "https://images.unsplash.com/photo-1508962914676-134849a727f0?q=80&w=1000&auto=format&fit=crop";

  const dateStr = isNews
    ? new Date((data as NewsPost).publishedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })
    : isNotice
      ? new Date((data as NoticeItem).date).toLocaleDateString(lang === "ml" ? "ml-IN" : lang === "ta" ? "ta-IN" : "en-US")
      : isLpg
        ? (data as LpgDelivery).date
        : new Date((data as EventItem).date).toLocaleDateString(lang === "ml" ? "ml-IN" : lang === "ta" ? "ta-IN" : "en-US");

  const badgeText = isNews 
    ? (articleCardLabel(data as NewsPost, lang) || "News").toUpperCase()
    : isNotice
      ? (data as NoticeItem).type.toUpperCase()
      : isLpg
        ? "LPG TODAY"
        : "EVENT";

  // Location representation
  const location = isNews
    ? ((data as NewsPost).regions && (data as NewsPost).regions[0] ? (data as NewsPost).regions[0] : "Attappadi")
    : isNotice
      ? "Attappadi"
      : isLpg
        ? "Attappadi Area"
        : (lang === "ta" ? ((data as EventItem).locationTa || (data as EventItem).locationEn) : lang === "ml" ? (data as EventItem).locationMl : (data as EventItem).locationEn);

  // Dynamic absolute share link
  const shareOrigin = typeof window !== "undefined" ? window.location.origin : "https://attappadionline.in";
  const cardShareUrl = isNews
    ? articleShareUrl(shareOrigin, data.id, lang)
    : `${shareOrigin}/?activeSection=${isNotice ? "notices" : isLpg ? "local-services" : "events"}&id=${encodeURIComponent(data.id)}`;

  const shareText = isLpg
    ? `LPG Gas Delivery: ${title}`
    : `Attappadi Online News: ${title}`;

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

  // Stamp the same official symbol on both canvas-generated card variants.
  const stampBrandMark = async (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    try {
      const mark = new Image();
      await new Promise<void>((resolve, reject) => {
        mark.onload = () => resolve();
        mark.onerror = () => reject(new Error("Brand mark unavailable"));
        mark.src = "/attappadi-mark.svg";
      });
      ctx.save();
      ctx.font = "italic 800 32px 'Playfair Display', Georgia, serif";
      const wordmarkWidth = ctx.measureText("attappadi online").width;
      ctx.drawImage(mark, canvas.width - 66 - wordmarkWidth - 52, canvas.height - 88, 46, 46);
      ctx.restore();
    } catch (error) {
      console.warn("Unable to stamp Attappadi brand mark", error);
    }
  };

  const paintNewsCard = async (): Promise<Blob | null> => {
    const ink = "#202020";
    const green = "#315d37";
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
    if (cover) {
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
    const fit = fitNewsShareHeadline(title, innerWidth, cover ? 344 : 570, (line, size) => {
      ctx.font = headlineFont(size);
      return ctx.measureText(line);
    });
    const summaryFont = `500 26px '${font}', sans-serif`;
    ctx.font = summaryFont;
    const summaryLines = includeSummary ? newsShareSummaryLines(summary, lang, innerWidth, line => ctx.measureText(line).width) : [];
    const summaryStep = 38;
    const summaryHeight = summaryLines.length ? summaryLines.length * summaryStep + 13 : 0;
    const blockHeight = fit.height + summaryHeight;
    const titleY = cover ? footerY - 32 - blockHeight : (footerY - blockHeight) / 2 + 28;
    const metaY = titleY - 42;
    const artTop = 26;
    const artHeight = metaY - 25 - artTop;
    canvas.width = NEWS_SHARE_WIDTH;
    canvas.height = NEWS_SHARE_HEIGHT;
    const scale = NEWS_SHARE_WIDTH / width;
    ctx.scale(scale, scale);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, NEWS_SHARE_HEIGHT / scale);
    ctx.fillStyle = "#90c54c";
    ctx.fillRect(0, 0, width, 6);

    if (cover) {
      const artX = 22;
      const artWidth = width - artX * 2;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(artX, artTop, artWidth, artHeight, 15);
      ctx.clip();
      if (crop) {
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

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `800 22px '${font}', sans-serif`;
    ctx.fillStyle = green;
    const topicWidth = Math.min(innerWidth - 200, ctx.measureText(badgeText).width);
    ctx.fillText(badgeText, pad, metaY, topicWidth);
    ctx.font = "600 21px 'Anek Latin', sans-serif";
    ctx.fillStyle = "#565e56";
    if (dateStr !== "Invalid Date") ctx.fillText(dateStr, pad + topicWidth + 24, metaY);

    ctx.textBaseline = "alphabetic";
    ctx.font = headlineFont(fit.size);
    ctx.fillStyle = ink;
    fit.lines.forEach((line, index) => ctx.fillText(line, pad, titleY + fit.ascent + index * fit.step));
    ctx.font = summaryFont;
    ctx.fillStyle = "#404940";
    summaryLines.forEach((line, index) => ctx.fillText(line, pad, titleY + fit.height + 39 + index * summaryStep));

    ctx.fillStyle = "#dce7d8";
    ctx.fillRect(pad, footerY, innerWidth, 2);
    const mark = await new Promise<HTMLImageElement | null>(resolve => {
      const img = new Image();
      const timer = setTimeout(() => resolve(null), 1500);
      img.onload = () => { clearTimeout(timer); resolve(img); };
      img.onerror = () => { clearTimeout(timer); resolve(null); };
      img.src = "/attappadi-mark.svg";
    });
    if (mark) ctx.drawImage(mark, pad, footerY + 20, 38, 38);
    ctx.fillStyle = ink;
    ctx.font = "italic 800 30px 'Playfair Display', Georgia, serif";
    ctx.textBaseline = "middle";
    ctx.fillText("attappadi online", pad + (mark ? 50 : 0), footerY + 39);
    return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  };

  // 100% ROBUST CANVAS-BASED GRAPHIC GENERATOR (No HTML parser crash risk!)
  const generateCanvasImageBlob = (): Promise<Blob | null> => {
    return new Promise(async (resolve) => {
      try {
        // Ensure Anek Malayalam and Playfair Display are loaded before painting canvas
        try {
          if (document.fonts) {
            await Promise.all([
              document.fonts.load("800 34px 'Anek Malayalam'", title || "അട്ടപ്പാടി"),
              document.fonts.load("800 34px 'Anek Tamil'", title || "அட்டப்பாடி"),
              document.fonts.load("700 22px 'Anek Tamil'"),
              document.fonts.load("500 26px 'Anek Tamil'"),
              document.fonts.load("500 26px 'Anek Malayalam'"),
              document.fonts.load("500 26px 'Anek Latin'"),
              document.fonts.load("800 34px 'Anek Latin'"),
              document.fonts.load("italic 800 34px 'Playfair Display'"),
              document.fonts.load("bold 18px 'Anek Malayalam'"),
              document.fonts.load("bold 16px 'Anek Malayalam'"),
              document.fonts.load("bold 18px system-ui"),
              document.fonts.load("bold 16px system-ui"),
              document.fonts.load("500 18px 'Anek Malayalam'"),
              document.fonts.load("500 18px system-ui")
            ]);
            await document.fonts.ready;
          }
        } catch (e) {
          console.warn("Font pre-loading failed/interrupted but continuing:", e);
        }

        if (isNews) { resolve(await paintNewsCard()); return; }

        // Pre-create a temporary context to measure text layout lines accurately
        const tempCanvas = document.createElement("canvas");
        const tempCtx = tempCanvas.getContext("2d");
        const getLinesCount = (value: string, font: string, width: number) => {
          if (!tempCtx) return 1;
          tempCtx.font = font;
          return wrapCardText(value, width, line => tempCtx.measureText(line).width).length;
        };
        const coverHeight = 450;

        let calculatedHeight = 1000;
        if (isNotice || isLpg) {
          let noticeY = 140; // Starts below header
          noticeY += 45; // Date banner height

          const titleFont = lang === "ml" ? "800 32px 'Anek Malayalam', sans-serif" : lang === "ta" ? "900 29px 'Anek Tamil', sans-serif" : "900 29px 'Anek Latin', sans-serif";
          const titleLines = getLinesCount(title || "", titleFont, 800 - 108); // paddingX is 54 (x2 = 108)
          noticeY += titleLines * 42 + 15;

          const contentFont = lang === "ml" ? "500 22px 'Anek Malayalam', sans-serif" : lang === "ta" ? "500 20px 'Anek Tamil', sans-serif" : "500 20px 'Anek Latin', sans-serif";
          const contentLines = getLinesCount(summary || "", contentFont, 800 - 108);
          noticeY += Math.min(contentLines, 10) * 32 + 25;

          if (!isLpg && (data as NoticeItem).image) {
            noticeY += 235; // 220 container height + 15 spacing
          }

          calculatedHeight = Math.max(540, noticeY + 140);
        } else {
          // News card height computation
          let newsY = coverHeight + 40;
          newsY += 45; // Date banner

          const titleFont = lang === "ml" ? "800 32px 'Anek Malayalam', sans-serif" : lang === "ta" ? "800 34px 'Anek Tamil', sans-serif" : "800 34px 'Anek Latin', sans-serif";
          const titleLineHeight = lang === "ml" ? 44 : 46;
          const titleLines = getLinesCount(title || "", titleFont, 800 - 96); // paddingX is 48 (x2 = 96)
          newsY += titleLines * titleLineHeight + 25;

          calculatedHeight = Math.max(coverHeight + 245, newsY + 140);
        }

        const canvas = document.createElement("canvas");
        // Maintain a beautiful, crisp vertical ratio ideal for messaging & status sharing matching the card ratio
        canvas.width = 800;
        canvas.height = calculatedHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }

        const wrapTextOnCanvas = (textStr: string, startX: number, startY: number, lineH: number, maxW: number, limitLines: number): number => {
          const lines = wrapCardText(textStr, maxW, line => ctx.measureText(line).width);
          let targetY = startY;
          lines.slice(0, limitLines).forEach((line, i) => {
            const clipped = i === limitLines - 1 && lines.length > limitLines;
            if (line) ctx.fillText(clipped ? line + "…" : line, startX, targetY, maxW);
            targetY += line ? lineH : lineH / 2;
          });
          return targetY;
        };

        if (isNotice || isLpg) {
          const isLpgItem = isLpg;
          let bgColor = "#f8fafc"; // bg-slate-50
          let headerColor = "#052962";
          let borderCol = "#cbd5e1"; // default slate-300/slate-200
          let badgeLabel = "";
          let alertIcon = "";

          if (isLpgItem) {
            bgColor = "#fffbeb"; // bg-amber-50 / LPG warm color
            headerColor = "#b45309"; // amber-700
            borderCol = "#fde68a"; // amber-200
            badgeLabel = lang === "ta" ? "எரிவாயு விநியோகம்" : lang === "ta" ? "எரிவாயு விநியோகம்" : lang === "ml" ? "എൽ.പി.ജി ഗ്യാസ് വിതരണം" : "LPG TODAY DELIVERY";
            alertIcon = "🚚";
          } else {
            const noticeItem = data as NoticeItem;
            const isHigh = noticeItem.severity === "high";
            const isCaution = noticeItem.type === "caution";
            badgeLabel = lang === "ta" ? "அதிகாரப்பூர்வ அறிவிப்பு" : lang === "ml" ? "ഔദ്യോഗിക അറിയിപ്പ്" : "OFFICIAL NOTICE";
            alertIcon = "📢";

            if (isHigh) {
              bgColor = "#fff1f2"; // bg-rose-50
              headerColor = "#be123c"; // rose-700
              borderCol = "#fecdd3"; // rose-200
              badgeLabel = lang === "ta" ? "அவசர எச்சரிக்கை" : lang === "ml" ? "അടിയന്തര ജാഗ്രത" : "CRITICAL ALERT";
              alertIcon = "⚠️";
            } else if (isCaution) {
              bgColor = "#fffbeb"; // bg-amber-50
              headerColor = "#d97706"; // amber-650 / amber-600
              borderCol = "#fde68a"; // amber-200
              badgeLabel = lang === "ta" ? "எச்சரிக்கை அறிவிப்பு" : lang === "ml" ? "ജാഗ്രതാ നിർദ്ദേശം" : "CAUTION ALERT";
              alertIcon = "⚠️";
            }
          }

          // 1. Fill beautiful notification background
          ctx.fillStyle = bgColor;
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // 1.5 Draw a thick top colored border representing the top stripe
          ctx.fillStyle = headerColor;
          ctx.fillRect(0, 0, canvas.width, 24);

          // 1.6 Draw remaining sides thin border
          ctx.strokeStyle = borderCol;
          ctx.lineWidth = 3;
          ctx.strokeRect(1.5, 1.5, canvas.width - 3, canvas.height - 3);

          // 1.7 Draw Official Alert Badge as full width capsule of the content area
          const paddingX = 54;
          ctx.fillStyle = headerColor;
          const badgeX = paddingX;
          const badgeW = canvas.width - (paddingX * 2); // 692 px
          const badgeH = 50;
          const badgeY = 56;
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 12) : ctx.rect(badgeX, badgeY, badgeW, badgeH);
          ctx.fill();

          ctx.fillStyle = "#ffffff";
          ctx.font = lang === "ml" ? "bold 24px 'Anek Malayalam', sans-serif" : lang === "ta" ? "bold 22px 'Anek Tamil', sans-serif" : "bold 22px 'Anek Latin', sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(`${alertIcon}  ${badgeLabel}`, canvas.width / 2, badgeY + badgeH / 2);

          // Reset text alignment for subsequent content
          ctx.textAlign = "left";
          ctx.textBaseline = "top";

          let currentY = 140;

          // 2. Date info
          ctx.fillStyle = "#64748b"; // Slate-500
          ctx.font = lang === "ml" ? "bold 22px 'Anek Malayalam', sans-serif" : lang === "ta" ? "bold 20px 'Anek Tamil', sans-serif" : "bold 20px 'Anek Latin', sans-serif";
          ctx.fillText(`📅  ${dateStr}`, paddingX, currentY);
          currentY += 45;

          // 3. Title (Notice title or Gas Agency title)
          ctx.fillStyle = "#0f172a"; // Slate-900
          ctx.font = lang === "ml" ? "800 32px 'Anek Malayalam', sans-serif" : lang === "ta" ? "900 29px 'Anek Tamil', sans-serif" : "900 29px 'Anek Latin', sans-serif";
          
          const maxTextWidth = canvas.width - (paddingX * 2);
          currentY = wrapTextOnCanvas(title, paddingX, currentY, 42, maxTextWidth, Infinity);
          currentY += 15;

          // 4. Content (Description of Notice or Gas route summary)
          ctx.fillStyle = "#334155"; // Slate-700
          ctx.font = lang === "ml" ? "500 22px 'Anek Malayalam', sans-serif" : lang === "ta" ? "500 20px 'Anek Tamil', sans-serif" : "500 20px 'Anek Latin', sans-serif";
          
          currentY = wrapTextOnCanvas(summary, paddingX, currentY, 32, maxTextWidth, 10);
          currentY += 25;

          // 5. Draw Image Attachment inside card-like box if exists
          if (!isLpgItem) {
            const noticeItem = data as NoticeItem;
            if (noticeItem.image) {
              await new Promise<void>((imgResolve) => {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.src = noticeItem.image || "";
                img.onload = () => {
                  const maxImgH = 220;
                  const imgW = canvas.width - (paddingX * 2);
                  
                  // Draw a beautiful container box with standard rounded corners and thin border
                  ctx.fillStyle = "#ffffff";
                  ctx.strokeStyle = "#cbd5e1";
                  ctx.lineWidth = 1.5;
                  ctx.beginPath();
                  ctx.roundRect ? ctx.roundRect(paddingX, currentY, imgW, maxImgH, 12) : ctx.rect(paddingX, currentY, imgW, maxImgH);
                  ctx.fill();
                  ctx.stroke();

                  ctx.save();
                  ctx.beginPath();
                  ctx.roundRect ? ctx.roundRect(paddingX + 2, currentY + 2, imgW - 4, maxImgH - 4, 10) : ctx.rect(paddingX + 2, currentY + 2, imgW - 4, maxImgH - 4);
                  ctx.clip();

                  const imgRatio = img.width / img.height;
                  const targetRatio = (imgW - 4) / (maxImgH - 4);
                  let drawW = imgW - 4;
                  let drawH = maxImgH - 4;
                  let offsetX = paddingX + 2;
                  let offsetY = currentY + 2;

                  if (imgRatio > targetRatio) {
                    drawH = (imgW - 4) / imgRatio;
                    offsetY += (maxImgH - 4 - drawH) / 2;
                  } else {
                    drawW = (maxImgH - 4) * imgRatio;
                    offsetX += (imgW - 4 - drawW) / 2;
                  }

                  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
                  ctx.restore();
                  imgResolve();
                };
                img.onerror = () => {
                  imgResolve();
                };
                setTimeout(imgResolve, 2500);
              });
            }
          }

          // 6. Horizontal rule above footer
          const footerBorderY = canvas.height - 110;
          ctx.strokeStyle = `${headerColor}30`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(paddingX, footerBorderY);
          ctx.lineTo(canvas.width - paddingX, footerBorderY);
          ctx.stroke();

          // 7. Footer elements
          const footerTextY = canvas.height - 70;
          ctx.fillStyle = "#94a3b8"; // Slate-400
          ctx.font = "bold 18px 'JetBrains Mono', monospace, sans-serif";
          ctx.fillText(isLpgItem ? "LPG GAS DISTRIBUTION" : "NOTICE/ALERTS", paddingX, footerTextY);

          // Draw Branding Wordmark on Right
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          ctx.font = "italic 800 32px 'Playfair Display', Georgia, serif";

          const textPartOnline = "online";
          const textPartAttapadi = "attappadi";
          const onlineWidth = ctx.measureText(textPartOnline).width;

          ctx.fillStyle = "#83c900"; // online in brand lime
          ctx.fillText(textPartOnline, canvas.width - paddingX, footerTextY + 9);

          ctx.fillStyle = "#202020"; // attappadi in charcoal
          ctx.fillText(textPartAttapadi, canvas.width - paddingX - onlineWidth - 3, footerTextY + 9);

          // Reset baseline
          ctx.textAlign = "left";
          ctx.textBaseline = "top";

          // Export as Blob
          await stampBrandMark(ctx, canvas);
          canvas.toBlob((blob) => {
            resolve(blob);
          }, "image/png");

          return;
        }

        // 1. Draw solid pristine background
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 2. Load and draw Image
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = image || "/attappadi-mark.svg";

        await new Promise<void>((imgResolve) => {
          img.onload = () => {
            // Object-cover crop logic
            const targetWidth = canvas.width;
            const targetHeight = coverHeight;
            const imgRatio = img.width / img.height;
            const targetRatio = targetWidth / targetHeight;

            let srcX = 0, srcY = 0, srcWidth = img.width, srcHeight = img.height;
            if (imgRatio > targetRatio) {
              srcWidth = img.height * targetRatio;
              srcX = (img.width - srcWidth) / 2;
            } else {
              srcHeight = img.width / targetRatio;
              srcY = (img.height - srcHeight) / 2;
            }

            ctx.drawImage(img, srcX, srcY, srcWidth, srcHeight, 0, 0, targetWidth, targetHeight);
            imgResolve();
          };
          img.onerror = () => {
            const gradient = ctx.createLinearGradient(0, 0, canvas.width, coverHeight);
            gradient.addColorStop(0, "#052962");
            gradient.addColorStop(1, "#005689");
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, coverHeight);

            // Large abstract news brand monogram in center
            ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
            ctx.font = "italic 800 120px 'Playfair Display', Georgia, serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("attappadi", canvas.width / 2, coverHeight / 2);
            imgResolve();
          };
          setTimeout(imgResolve, 3000);
        });

        // 3. Draw Category stamp (Y: 40)
        ctx.fillStyle = "#052962";
        const badgeX = 40;
        const badgeY = 56;
        const badgeFont = lang === "ml" ? "800 18px 'Anek Malayalam', sans-serif" : lang === "ta" ? "800 18px 'Anek Tamil', sans-serif" : "800 18px 'Anek Latin', sans-serif";
        ctx.font = badgeFont;
        const badgeW = Math.min(canvas.width - 80, Math.max(112, ctx.measureText(badgeText).width + 32));
        const badgeH = 42;
        const br = 4;
        
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(badgeX, badgeY, badgeW, badgeH, br) : ctx.rect(badgeX, badgeY, badgeW, badgeH);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = badgeFont;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2, badgeW - 24);

        // Reset text alignment for content
        ctx.textAlign = "left";
        ctx.textBaseline = "top";

        // 4. Content section
        const paddingX = 48;
        let currentY = coverHeight + 40;

        // 5. Calendar Icon & Date
        ctx.fillStyle = "#94a3b8"; // Slate color
        ctx.font = lang === "ml" ? "bold 18px 'Anek Malayalam', sans-serif" : lang === "ta" ? "bold 18px 'Anek Tamil', sans-serif" : "bold 18px 'Anek Latin', sans-serif";
        ctx.fillText(`📅  ${dateStr}`, paddingX, currentY);
        currentY += 45;

        // 6. Draw Headline Title with elegant 'Playfair Display' / Serif font styling
        ctx.fillStyle = "#052962";
        ctx.font = lang === "ml" ? "800 32px 'Anek Malayalam', sans-serif" : lang === "ta" ? "800 34px 'Anek Tamil', sans-serif" : "800 34px 'Anek Latin', sans-serif";
        const titleLineHeight = lang === "ml" ? 44 : 46;
        const maxTextWidth = canvas.width - (paddingX * 2);

        currentY = wrapTextOnCanvas(title, paddingX, currentY, titleLineHeight, maxTextWidth, Infinity);

        // 8. Footer Horizontal rule divider
        const footerBorderY = canvas.height - 110;
        ctx.strokeStyle = "#f1f5f9";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(paddingX, footerBorderY);
        ctx.lineTo(canvas.width - paddingX, footerBorderY);
        ctx.stroke();

        // 9. Footer Components: Small Location Badge on left, and Elegant Brand typography wordmark on right
        const footerElementsY = footerBorderY + 30;

        ctx.font = lang === "ml" ? "bold 16px 'Anek Malayalam', sans-serif" : lang === "ta" ? "bold 16px 'Anek Tamil', sans-serif" : "bold 16px 'Anek Latin', sans-serif";
        const displayLocText = `📍 ${location.toUpperCase()}`;
        const locWidth = ctx.measureText(displayLocText).width + 24;
        const locHeight = 38;

        ctx.fillStyle = "rgba(0, 86, 137, 0.08)";
        ctx.beginPath();
        ctx.roundRect 
          ? ctx.roundRect(paddingX, footerElementsY, locWidth, locHeight, 6) 
          : ctx.rect(paddingX, footerElementsY, locWidth, locHeight);
        ctx.fill();

        ctx.fillStyle = "#005689";
        ctx.fillText(displayLocText, paddingX + 12, footerElementsY + 10);

        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.font = "italic bold 30px 'Playfair Display', Georgia, serif";

        const textPartOnline = "online";
        const textPartAttapadi = "attappadi";
        const onlineWidth = ctx.measureText(textPartOnline).width;

        ctx.fillStyle = "#005689";
        ctx.fillText(textPartOnline, canvas.width - paddingX, footerElementsY + 19);

        ctx.fillStyle = "#052962";
        ctx.fillText(textPartAttapadi, canvas.width - paddingX - onlineWidth - 3, footerElementsY + 19);

        ctx.textAlign = "left";
        ctx.textBaseline = "top";

        // Export as Blob
        await stampBrandMark(ctx, canvas);
        canvas.toBlob((blob) => {
          resolve(blob);
        }, "image/png");
      } catch (e) {
        console.error("Canvas drawing failed", e);
        resolve(null);
      }
    });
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
            <img src={currentOutput.url} alt={title || "Attappadi Online card"} lang={lang}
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
                  Download or share the exact card shown in the preview.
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
                ⚡ Share article link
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
