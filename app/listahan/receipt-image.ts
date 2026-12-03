import { marketBrand, marketWordmark, type MarketReceipt } from "@/lib/market-receipt";
import { stickerPath } from "@/lib/pantry-stickers";

// Work in export pixels so the image includes the entire list, independent of the drawer's scroll position.
const width = 840, margin = 42, right = width - margin;
const bodyTop = 232, maxBodyHeight = 2740;
const sans = '"Ulam Montserrat", "Segoe UI", sans-serif';
const ink = "#36271e", muted = "#685d4e", green = "#30543d";
const nameFont = "650 27px " + sans;
type Row = { lines: string[]; height: number; item: MarketReceipt["items"][number] };
type Sheet = { rows: Row[]; height: number };

function loadArt(path: string): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = path;
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, available: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? line + " " + word : word;
    if (ctx.measureText(next).width <= available) { line = next; continue; }
    if (line) lines.push(line);
    line = "";
    for (const letter of Array.from(word)) {
      if (line && ctx.measureText(line + letter).width > available) { lines.push(line); line = ""; }
      line += letter;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function paginate(ctx: CanvasRenderingContext2D, receipt: MarketReceipt) {
  const sheets: Sheet[] = [];
  let sheet: Sheet = { rows: [], height: 0 };
  ctx.font = nameFont;
  for (const item of receipt.items) {
    const lines = wrap(ctx, item.name, 379);
    const height = 23 + lines.length * 33;
    if (sheet.rows.length && sheet.height + height > maxBodyHeight) {
      sheets.push(sheet);
      sheet = { rows: [], height: 0 };
    }
    sheet.rows.push({ item, lines, height });
    sheet.height += height;
  }
  if (sheet.rows.length) sheets.push(sheet);
  return sheets;
}

export async function receiptImages(receipt: MarketReceipt): Promise<File[]> {
  const [logo, greens, tomato] = await Promise.all([
    loadArt(marketWordmark), loadArt(stickerPath("Pechay")), loadArt(stickerPath("Kamatis")),
    document.fonts.load(nameFont).catch(() => []),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image export unavailable");
  const text = (value: string, x: number, y: number, font: string, color = ink, align: CanvasTextAlign = "left", maxWidth?: number) => {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align;
    ctx.fillText(value, x, y, maxWidth);
  };
  const rule = (y: number, dashed = false) => {
    ctx.beginPath(); ctx.setLineDash(dashed ? [7, 7] : []); ctx.strokeStyle = "#d9cbb8";
    ctx.moveTo(margin, y + .5); ctx.lineTo(right, y + .5); ctx.stroke();
    ctx.setLineDash([]);
  };
  const sheets = paginate(ctx, receipt);
  const files: File[] = [];
  for (let index = 0; index < sheets.length; index++) {
    const sheet = sheets[index];
    const last = index === sheets.length - 1;
    const totalY = bodyTop + sheet.height + 15;
    const totalHeight = receipt.note ? 124 : 90;
    canvas.height = totalY + (last ? totalHeight : 0);
    ctx.fillStyle = "#fffaf0"; ctx.fillRect(0, 0, width, canvas.height);
    const orange = ctx.createLinearGradient(0, 0, width, 150);
    orange.addColorStop(0, "#983c10"); orange.addColorStop(.65, "#c74b18"); orange.addColorStop(1, "#f98d27");
    ctx.fillStyle = orange; ctx.fillRect(0, 0, width, 151);
    if (logo) ctx.drawImage(logo, margin, 19, 238, 113);
    else text(marketBrand, margin, 91, "750 46px " + sans, "#fff6dc");
    if (greens) ctx.drawImage(greens, right - 184, 12, 119, 119);
    if (tomato) ctx.drawImage(tomato, right - 110, 33, 110, 110);
    text(receipt.date, margin, 200, "500 24px " + sans, muted);
    const itemCount = receipt.count + (receipt.count === 1 ? " item" : " items");
    const page = sheets.length > 1 ? ` · ${index + 1}/${sheets.length}` : "";
    text(itemCount + page, right, 200, "600 24px " + sans, muted, "right");
    rule(221, true);
    let y = bodyTop;
    for (const row of sheet.rows) {
      const baseline = y + 37;
      row.lines.forEach((line, n) => text(line, margin, baseline + n * 33, nameFont));
      text(row.item.quantity, 447, baseline, "500 24px " + sans, muted, "left", 152);
      text(row.item.price, right, baseline, "650 25px " + sans, green, "right", 185);
      if (row !== sheet.rows[sheet.rows.length - 1]) rule(y + row.height);
      y += row.height;
    }
    if (last) {
      ctx.fillStyle = "#e9efdf"; ctx.fillRect(0, totalY, width, totalHeight);
      text(receipt.label, margin, totalY + 54, "650 28px " + sans, green);
      text(receipt.total, right, totalY + 57, "bold 42px Georgia, serif", green, "right", 382);
      if (receipt.note) text(receipt.note, margin, totalY + 94, "500 23px " + sans, green);
    }
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(result => result ? resolve(result) : reject(new Error("Image unavailable")), "image/png");
    });
    const suffix = sheets.length > 1 ? "-" + (index + 1) : "";
    files.push(new File([blob], "ma-ano-ulam-listahan-" + receipt.day + suffix + ".png", { type: "image/png" }));
  }
  canvas.width = canvas.height = 0;
  return files;
}
