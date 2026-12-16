export const CARD_BRAND = {
  mark: "/attappadi-mark.svg",
  name: "attappadi online",
  font: '"Playfair Display", Georgia, serif',
  ink: "#202020",
  green: "#315d37",
  accent: "#90c54c",
  paper: "#f4f8ef",
  rule: "#dce7d8",
} as const;

export function loadCardMark(): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    const image = new Image();
    const finish = (value: HTMLImageElement | null) => { clearTimeout(timer); resolve(value); };
    const timer = setTimeout(() => finish(null), 1500);
    image.onload = () => finish(image);
    image.onerror = () => finish(null);
    image.src = CARD_BRAND.mark;
  });
}

export function paintCardBrand(ctx: CanvasRenderingContext2D, mark: HTMLImageElement | null, x: number, baseline: number, size: number) {
  if (mark) ctx.drawImage(mark, x, baseline - size / 2, size, size);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = CARD_BRAND.ink;
  ctx.font = `italic 800 ${Math.round(size * 0.79)}px ${CARD_BRAND.font}`;
  ctx.fillText(CARD_BRAND.name, x + (mark ? size + 12 : 0), baseline);
}
