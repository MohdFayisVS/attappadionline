/** Fit natural text layout inside an assigned canvas area, without truncation. */
export function fitCardContents(frame: HTMLElement, content: HTMLElement, anchor = "center") {
  if (!frame.clientWidth || !frame.clientHeight) return;
  const scale = Math.min(1, frame.clientWidth / Math.max(1, content.scrollWidth),
    frame.clientHeight / Math.max(1, content.scrollHeight));
  content.style.transformOrigin = anchor;
  content.style.transform = scale < 1 ? `scale(${scale})` : "none";
}
