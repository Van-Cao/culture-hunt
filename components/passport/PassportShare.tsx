"use client";
import { useEffect, useRef, useState } from "react";
import { formatDate, stampDate } from "@/lib/dates";
import Image from "next/image";
import { Check, Copy, Download, LoaderCircle, Share2 } from "lucide-react";
import GameDialog from "@/components/UI/GameDialog";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { getCheckpoints, PALACE_XP } from "@/lib/palace/checkpoints";
import { passportBadges, reviewPieces, type PassportStamp } from "@/lib/passport/model";
import Stamp, { stampStyle } from "./Stamp";

type Locale = "vi" | "en";
type Format = "post" | "story";
export type PassportShareTarget = { kind: "stamp"; index: number } | { kind: "passport" };

const W = 1080;
const C = { paper: "#f3ead6", ink: "#1f2a24", green: "#1d3b33", gold: "#c9a35a", goldSoft: "#e6cd8f", muted: "#6f6552", rule: "#cdbb92" };
const TILT = [-9, 6, -4, 9, -6];
const pad = (n: number) => String(n).padStart(2, "0");
const formatDay = (iso: string | null | undefined, locale: Locale) => formatDate(iso, locale);

type Fonts = { serif: string; sans: string; mono: string };
type Art = { photos: Map<string, HTMLImageElement>; stamps: Map<string, HTMLImageElement> };

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Image unavailable: ${src}`));
    image.src = src;
  });
}

/** Turns a rendered <Stamp> into an image, carrying the page's ink filter with it. */
function stampImage(svg: SVGSVGElement) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", "600"); clone.setAttribute("height", "600");
  const filter = document.getElementById("passport-ink");
  if (filter) { const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs"); defs.appendChild(filter.cloneNode(true)); clone.prepend(defs); }
  // CSS variables do not exist inside an SVG image: fall back to plain system fonts.
  const markup = new XMLSerializer().serializeToString(clone).replace(/var\(--[^)]*\),\s*/g, "");
  return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.replace(/\s*\S+$/, "");
  kept[maxLines - 1] = `${last}…`;
  return kept;
}

function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, font: string, color: string, options: { align?: CanvasTextAlign; spacing?: number } = {}) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = options.align ?? "left";
  ctx.letterSpacing = `${options.spacing ?? 0}px`;
  ctx.fillText(value, x, y);
  ctx.letterSpacing = "0px";
}

function cover(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, w: number, h: number, radius: number, focusY = .5) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const sw = w / scale, sh = h / scale;
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.clip();
  ctx.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) * focusY, sw, sh, x, y, w, h);
  ctx.restore();
}

function shade(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number) {
  const gradient = ctx.createLinearGradient(0, y + h * .2, 0, y + h);
  gradient.addColorStop(0, "rgba(12,22,18,0)"); gradient.addColorStop(.45, "rgba(12,22,18,.5)"); gradient.addColorStop(1, "rgba(12,22,18,.88)");
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.clip(); ctx.fillStyle = gradient; ctx.fillRect(x, y, w, h); ctx.restore();
}

function stamp(ctx: CanvasRenderingContext2D, image: HTMLImageElement | undefined, cx: number, cy: number, size: number, tilt: number, empty = false) {
  if (!image) return;
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(tilt * Math.PI / 180);
  ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = empty ? .7 : .93;
  ctx.drawImage(image, -size / 2, -size / 2, size, size);
  ctx.restore();
}

/** Paper, header band, frame. */
function page(ctx: CanvasRenderingContext2D, h: number, fonts: Fonts, right: string) {
  ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, h);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) { ctx.fillStyle = random() > .5 ? "rgba(90,70,30,.05)" : "rgba(255,255,255,.18)"; ctx.fillRect(random() * W, random() * h, 2, 2); }
  const vignette = ctx.createRadialGradient(W / 2, h / 2, h * .3, W / 2, h / 2, h * .75);
  vignette.addColorStop(0, "rgba(120,90,40,0)"); vignette.addColorStop(1, "rgba(120,90,40,.16)");
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, W, h);
  ctx.fillStyle = C.green; ctx.fillRect(0, 0, W, 96);
  ctx.fillStyle = C.gold; ctx.fillRect(0, 96, W, 4);
  text(ctx, "✦  CULTURE HUNT", 64, 60, `600 26px ${fonts.sans}`, C.goldSoft, { spacing: 4 });
  text(ctx, right, W - 64, 59, `500 19px ${fonts.sans}`, "#d9d3bd", { align: "right", spacing: 3 });
  ctx.strokeStyle = C.rule; ctx.lineWidth = 2; ctx.strokeRect(28, 124, W - 56, h - 152);
  ctx.lineWidth = 1; ctx.strokeRect(36, 132, W - 72, h - 168);
}

function footer(ctx: CanvasRenderingContext2D, h: number, fonts: Fonts, left: string | undefined, sub: string, mrz: string) {
  ctx.strokeStyle = C.rule; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.moveTo(64, h - 160); ctx.lineTo(W - 64, h - 160); ctx.stroke(); ctx.setLineDash([]);
  if (left) text(ctx, left, 64, h - 116, `600 26px ${fonts.sans}`, C.ink);
  text(ctx, sub, 64, left ? h - 84 : h - 104, `400 20px ${fonts.sans}`, C.muted);
  text(ctx, "#CultureHunt", W - 64, h - 116, `600 24px ${fonts.sans}`, C.green, { align: "right" });
  text(ctx, "#DinhĐộcLập · #SaigonStories", W - 64, h - 84, `400 19px ${fonts.sans}`, C.muted, { align: "right" });
  ctx.font = `500 21px ${fonts.mono}`;
  let line = mrz.padEnd(60, "<");
  while (ctx.measureText(line).width > W - 128) line = line.slice(0, -1);
  text(ctx, line, 64, h - 42, `500 21px ${fonts.mono}`, "#9a8f74");
}

const mrzName = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[đĐ]/g, "D").toUpperCase().replace(/[^A-Z0-9]+/g, "<");

const BADGES = {
  "first-stamp": { vi: "Bước chân đầu tiên", en: "First footsteps" },
  halfway: { vi: "Nửa chặng đường", en: "Halfway there" },
  "palace-explorer": { vi: "Nhà thám hiểm Dinh", en: "Palace explorer" },
} as const;

/** The best badge the player holds, for the headline of a card. */
function topBadge(stamps: PassportStamp[], locale: Locale) {
  const earned = passportBadges(stamps).filter(b => b.earned).at(-1);
  return earned ? BADGES[earned.id][locale] : null;
}

/** A row of big achievement numbers, divided by thin rules. */
function band(ctx: CanvasRenderingContext2D, top: number, fonts: Fonts, items: [string, string][], accent: string) {
  const pw = W - 128, col = pw / items.length;
  ctx.strokeStyle = C.rule; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(64, top); ctx.lineTo(W - 64, top); ctx.moveTo(64, top + 150); ctx.lineTo(W - 64, top + 150); ctx.stroke();
  items.forEach(([value, label], i) => {
    const x = 64 + i * col + (i ? 22 : 0);
    if (i) { ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(64 + i * col, top + 30); ctx.lineTo(64 + i * col, top + 120); ctx.stroke(); }
    text(ctx, value, x, top + 80, `400 ${items.length > 3 ? 52 : 60}px ${fonts.serif}`, i ? C.green : accent);
    ctx.font = `600 18px ${fonts.sans}`;
    wrap(ctx, label.toUpperCase(), col - 34, 2).forEach((line, k) => text(ctx, line, x, top + 114 + k * 22, `600 17px ${fonts.sans}`, C.muted, { spacing: 2 }));
  });
}

function medal(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, on: boolean, fonts: Fonts) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = on ? C.green : "#e4dbc4"; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = on ? C.gold : "#cbbf9f"; ctx.beginPath(); ctx.arc(x, y, r - 7, 0, Math.PI * 2); ctx.stroke();
  text(ctx, "✦", x, y + r * .36, `400 ${Math.round(r)}px ${fonts.serif}`, on ? C.goldSoft : "#b7ab8a", { align: "center" });
}

function drawStamp(ctx: CanvasRenderingContext2D, h: number, format: Format, index: number, stamps: PassportStamp[], locale: Locale, fonts: Fonts, art: Art, name: string | undefined) {
  const vi = locale === "vi", story = format === "story";
  const checkpoint = getCheckpoints(locale)[index - 1];
  const id = stamps[index - 1].id, style = stampStyle[id];
  const count = stamps.filter(s => s.done).length;
  const day = formatDay(stamps[index - 1].at, locale);
  page(ctx, h, fonts, vi ? "HỘ CHIẾU DI SẢN · DINH ĐỘC LẬP" : "HERITAGE PASSPORT · INDEPENDENCE PALACE");

  // Where it happened.
  const px = 64, py = 148, pw = W - 128, ph = story ? 640 : 390;
  const photo = art.photos.get(checkpoint.photo);
  if (photo) cover(ctx, photo, px, py, pw, ph, 18, .45);
  shade(ctx, px, py, pw, ph, 18);
  text(ctx, `${vi ? "TRẠM" : "STOP"} ${pad(index)} / 05 · ${checkpoint.floor.toUpperCase()}`, px + 40, py + ph - 100, `600 22px ${fonts.sans}`, C.goldSoft, { spacing: 4 });
  text(ctx, vi ? "Dinh Độc Lập · TP. Hồ Chí Minh" : "Independence Palace · Ho Chi Minh City", px + 40, py + ph - 48, `400 34px ${fonts.serif}`, "#fffaf0");

  // What the player achieved, with the stamp itself beside it.
  const y0 = py + ph + 74, stampSize = story ? 340 : 320;
  stamp(ctx, art.stamps.get(id), W - 64 - stampSize / 2 + 8, y0 + (story ? 150 : 130), stampSize, TILT[index - 1]);
  text(ctx, vi ? "✦ THÀNH TÍCH MỚI" : "✦ NEW ACHIEVEMENT", 64, y0, `700 20px ${fonts.sans}`, style.ink, { spacing: 4 });
  const lead = name ? (vi ? `${name} vừa nhận được` : `${name} just earned`) : vi ? "Mình vừa nhận được" : "I just earned";
  ctx.font = `400 30px ${fonts.serif}`;
  const leadLines = wrap(ctx, lead, 600, 2);
  leadLines.forEach((line, i) => text(ctx, line, 64, y0 + 52 + i * 38, `400 30px ${fonts.serif}`, C.ink));
  const titleY = y0 + 52 + leadLines.length * 38 + 30;
  ctx.font = `400 60px ${fonts.serif}`;
  const title = wrap(ctx, vi ? `Con dấu ${checkpoint.name}` : `The ${checkpoint.name} stamp`, 590, 2);
  title.forEach((line, i) => text(ctx, line, 64, titleY + i * 66, `400 60px ${fonts.serif}`, style.ink));
  let y = titleY + (title.length - 1) * 66 + 54;
  text(ctx, vi ? "✓  Giải trọn 4/4 mảnh ghép" : "✓  Solved all 4 pieces", 64, y, `500 24px ${fonts.sans}`, "#3d4a40");
  const badge = topBadge(stamps, locale);
  if (badge) { y += 38; text(ctx, vi ? `✦  Huy hiệu “${badge}”` : `✦  “${badge}” badge`, 64, y, `600 24px ${fonts.sans}`, "#94763b"); }

  // Story format: the four pieces solved here, ticked off.
  if (story) {
    const pieces = reviewPieces(id, locale), top = h - 650, gap = 16, tw = (pw - gap * 3) / 4;
    text(ctx, vi ? "4 MẢNH GHÉP ĐÃ CHINH PHỤC" : "4 PIECES CONQUERED", 64, top, `700 20px ${fonts.sans}`, C.muted, { spacing: 4 });
    pieces.forEach((piece, i) => {
      const x = px + i * (tw + gap), thumb = art.photos.get(piece.thumb);
      if (thumb) cover(ctx, thumb, x, top + 22, tw, 160, 12);
      ctx.fillStyle = C.green; ctx.beginPath(); ctx.arc(x + tw - 26, top + 48, 18, 0, Math.PI * 2); ctx.fill();
      text(ctx, "✓", x + tw - 26, top + 56, `700 22px ${fonts.sans}`, C.goldSoft, { align: "center" });
      ctx.font = `600 19px ${fonts.sans}`;
      wrap(ctx, piece.label.replace(/^\d+\.\s*/, ""), tw - 4, 1).forEach(line => text(ctx, line, x + 2, top + 212, `600 19px ${fonts.sans}`, C.ink));
    });
  }

  band(ctx, h - 345, fonts, [
    ["4/4", vi ? "Mảnh ghép đã giải" : "Pieces solved"],
    [`+${PALACE_XP}`, vi ? "XP nhận được" : "XP earned"],
    [`${count}/5`, vi ? "Con dấu trong hộ chiếu" : "Stamps in my passport"],
  ], style.ink);
  footer(ctx, h, fonts, name, `${vi ? "Đóng dấu" : "Stamped"}${day ? ` ${vi ? "ngày" : "on"} ${day}` : ""} · Nº ${style.no}`,
    `P<VNMDINH<DOC<LAP<<${mrzName(style.label.en)}<<${style.no}<<`);
}

function drawPassport(ctx: CanvasRenderingContext2D, h: number, format: Format, stamps: PassportStamp[], locale: Locale, fonts: Fonts, art: Art, name: string | undefined) {
  const vi = locale === "vi", story = format === "story";
  const checkpoints = getCheckpoints(locale);
  const count = stamps.filter(s => s.done).length, all = count === stamps.length;
  const badges = passportBadges(stamps);
  page(ctx, h, fonts, vi ? "HỘ CHIẾU DI SẢN · SÀI GÒN" : "HERITAGE PASSPORT · SAIGON");

  // The headline is the player's progress, over the Palace.
  const px = 64, py = 148, pw = W - 128, ph = story ? 500 : 380;
  const photo = art.photos.get("/images/palace-exterior.webp");
  if (photo) cover(ctx, photo, px, py, pw, ph, 18, .5);
  shade(ctx, px, py, pw, ph, 18);
  const owner = name ? (vi ? `HỘ CHIẾU CỦA ${name.toUpperCase()}` : `${name.toUpperCase()}’S PASSPORT`) : vi ? "HỘ CHIẾU DINH ĐỘC LẬP" : "INDEPENDENCE PALACE PASSPORT";
  ctx.font = `400 62px ${fonts.serif}`;
  const headline = wrap(ctx, all ? (vi ? "Mình đã đi trọn Dinh Độc Lập!" : "I explored the whole Palace!") : vi ? `Mình đã có ${count}/5 con dấu Dinh Độc Lập` : `${count} of 5 Independence Palace stamps`, pw - 80, 2);
  headline.forEach((line, i) => text(ctx, line, px + 40, py + ph - 44 - (headline.length - 1 - i) * 70, `400 62px ${fonts.serif}`, "#fffaf0"));
  text(ctx, owner, px + 40, py + ph - 44 - (headline.length - 1) * 70 - 78, `600 22px ${fonts.sans}`, C.goldSoft, { spacing: 4 });

  band(ctx, py + ph + 34, fonts, [
    [`${count}/5`, vi ? "Con dấu" : "Stamps"],
    [`${count * 4}/20`, vi ? "Mảnh ghép" : "Pieces"],
    [`${count * PALACE_XP}`, "XP"],
    [`${badges.filter(b => b.earned).length}/3`, vi ? "Huy hiệu" : "Badges"],
  ], C.green);

  // Five stamps scattered like a real passport page; spaces still to fill stay dashed.
  const size = story ? 260 : 220, rowGap = story ? 245 : 196, gridTop = py + ph + 34 + 150 + (story ? 160 : 132);
  const slots = [[W * .22, 0], [W * .5, 12], [W * .78, -6], [W * .36, rowGap], [W * .64, rowGap + 10]];
  stamps.forEach((s, i) => stamp(ctx, art.stamps.get(s.done ? s.id : `${s.id}:empty`), slots[i][0], gridTop + slots[i][1], size, s.done ? TILT[i] : 0, !s.done));

  if (story) {
    // Badges, then the places visited.
    const by = gridTop + rowGap + 190, col = pw / 3;
    badges.forEach((b, i) => {
      const x = 64 + i * col;
      medal(ctx, x + 34, by, 34, b.earned, fonts);
      ctx.font = `600 21px ${fonts.sans}`;
      text(ctx, wrap(ctx, BADGES[b.id][locale], col - 90, 1)[0], x + 82, by - 4, `600 21px ${fonts.sans}`, b.earned ? C.ink : "#9a8f74");
      text(ctx, b.earned ? (vi ? "Đã nhận" : "Earned") : `${b.progress}/${b.total}`, x + 82, by + 24, `400 18px ${fonts.sans}`, b.earned ? "#94763b" : C.muted);
    });
    const top = h - 400, gap = 14, tw = (pw - gap * 4) / 5;
    text(ctx, vi ? "NHỮNG NƠI MÌNH ĐÃ ĐẾN" : "WHERE I HAVE BEEN", 64, top, `700 20px ${fonts.sans}`, C.muted, { spacing: 4 });
    checkpoints.forEach((checkpoint, i) => {
      const x = px + i * (tw + gap), image = art.photos.get(checkpoint.photo), done = stamps[i].done;
      ctx.save(); if (!done) { ctx.filter = "grayscale(1)"; ctx.globalAlpha = .4; }
      if (image) cover(ctx, image, x, top + 22, tw, 120, 12);
      ctx.restore();
      if (done) { ctx.fillStyle = C.green; ctx.beginPath(); ctx.arc(x + tw - 20, top + 44, 14, 0, Math.PI * 2); ctx.fill(); text(ctx, "✓", x + tw - 20, top + 51, `700 17px ${fonts.sans}`, C.goldSoft, { align: "center" }); }
      ctx.font = `600 17px ${fonts.sans}`;
      text(ctx, wrap(ctx, checkpoint.name, tw, 1)[0], x, top + 170, `600 17px ${fonts.sans}`, done ? C.ink : "#9a8f74");
    });
  }

  const dates = stamps.map(s => s.at).filter((at): at is string => Boolean(at)).sort();
  const from = formatDay(dates[0], locale), to = formatDay(dates.at(-1), locale);
  footer(ctx, h, fonts, name, from ? `${vi ? "Hành trình" : "Journey"} ${from}${to && to !== from ? ` – ${to}` : ""} · ${vi ? "Dinh Độc Lập, TP.HCM" : "Independence Palace, HCMC"}` : vi ? "Dinh Độc Lập, TP.HCM" : "Independence Palace, HCMC",
    `P<VNMDINH<DOC<LAP<<${name ? mrzName(name) : "EXPLORER"}<<0${count}<<`);
}

async function render(target: PassportShareTarget, format: Format, stamps: PassportStamp[], locale: Locale, host: HTMLElement, name: string | undefined) {
  await document.fonts.ready;
  const css = getComputedStyle(document.documentElement);
  const font = (variable: string, fallback: string) => `${css.getPropertyValue(variable).trim() || fallback}`;
  const fonts = { serif: font("--font-editorial", "Georgia, serif"), sans: font("--font-vietnamese-body", "Arial, sans-serif"), mono: font("--font-field-mono", "monospace") };
  const checkpoints = getCheckpoints(locale);
  const photoSources = target.kind === "stamp"
    ? [checkpoints[target.index - 1].photo, ...(format === "story" ? reviewPieces(stamps[target.index - 1].id, locale).map(p => p.thumb) : [])]
    : ["/images/palace-exterior.webp", ...(format === "story" ? checkpoints.map(c => c.photo) : [])];
  const holders = [...host.querySelectorAll<HTMLElement>("[data-stamp]")];
  const [photos, stampImages] = await Promise.all([
    Promise.all([...new Set(photoSources)].map(async src => [src, await loadImage(src).catch(() => null)] as const)),
    Promise.all(holders.map(async holder => [holder.dataset.stamp!, await stampImage(holder.querySelector("svg")!).catch(() => null)] as const)),
  ]);
  const art: Art = {
    photos: new Map(photos.filter((p): p is [string, HTMLImageElement] => Boolean(p[1]))),
    stamps: new Map(stampImages.filter((s): s is [string, HTMLImageElement] => Boolean(s[1]))),
  };
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = format === "story" ? 1920 : 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.textBaseline = "alphabetic";
  if (target.kind === "stamp") drawStamp(ctx, canvas.height, format, target.index, stamps, locale, fonts, art, name);
  else drawPassport(ctx, canvas.height, format, stamps, locale, fonts, art, name);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Image unavailable")), "image/png"));
}

export default function PassportShare({ target, stamps, name, onClose }: { target: PassportShareTarget; stamps: PassportStamp[]; name: string | null; onClose: () => void }) {
  const { locale, t } = useLanguage();
  const [format, setFormat] = useState<Format>("post");
  const [showName, setShowName] = useState(true);
  const [preview, setPreview] = useState("");
  const [renderedFor, setRenderedFor] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const file = useRef<File | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const signature = `${format}:${locale}:${showName}:${JSON.stringify(target)}`;
  const ready = Boolean(preview) && renderedFor === signature;
  const checkpoint = target.kind === "stamp" ? getCheckpoints(locale)[target.index - 1] : null;
  const count = stamps.filter(s => s.done).length;

  useEffect(() => {
    let cancelled = false, objectUrl = "";
    file.current = null;
    (async () => {
      try {
        if (!host.current) return;
        const blob = await render(target, format, stamps, locale, host.current, showName && name ? name : undefined);
        if (cancelled) return;
        const slug = target.kind === "stamp" ? stamps[target.index - 1].id : "passport";
        file.current = new File([blob], `culture-hunt-dinh-doc-lap-${slug}-${format}.png`, { type: "image/png" });
        objectUrl = URL.createObjectURL(blob); setPreview(objectUrl); setRenderedFor(signature);
      } catch { if (!cancelled) setNotice(t("Chưa tạo được ảnh. Hãy thử lại trên trình duyệt khác.", "Could not create the image. Please try another browser.")); }
    })();
    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [target, format, stamps, locale, name, showName, signature, t]);

  const badge = topBadge(stamps, locale);
  const shareText = checkpoint
    ? t(`Mình vừa chinh phục trạm “${checkpoint.name}” ở Dinh Độc Lập: giải trọn 4/4 mảnh ghép, +${PALACE_XP} XP, hộ chiếu đã có ${count}/5 con dấu!${badge ? ` Mở khóa huy hiệu “${badge}”.` : ""} Bạn có dám thử không? #CultureHunt #DinhĐộcLập`,
      `I just conquered the “${checkpoint.name}” stop at the Independence Palace: all 4 pieces solved, +${PALACE_XP} XP, ${count}/5 stamps in my passport!${badge ? ` Unlocked the “${badge}” badge.` : ""} Can you beat it? #CultureHunt`)
    : t(count === 5 ? `Mình đã đi trọn Dinh Độc Lập trên Culture Hunt: đủ 5/5 con dấu, 20 mảnh ghép, ${count * PALACE_XP} XP và huy hiệu “Nhà thám hiểm Dinh”! Bạn có dám thử không? #CultureHunt #DinhĐộcLập`
      : `Hộ chiếu Dinh Độc Lập của mình đã có ${count}/5 con dấu, ${count * 4} mảnh ghép và ${count * PALACE_XP} XP trên Culture Hunt! Còn ${5 - count} trạm nữa thôi. #CultureHunt #DinhĐộcLập`,
      count === 5 ? `I explored the whole Independence Palace on Culture Hunt: 5/5 stamps, 20 pieces, ${count * PALACE_XP} XP and the “Palace explorer” badge! Can you beat it? #CultureHunt`
      : `My Independence Palace passport has ${count}/5 stamps, ${count * 4} pieces and ${count * PALACE_XP} XP on Culture Hunt! ${5 - count} stops to go. #CultureHunt`);

  function download() {
    if (!file.current) return;
    const url = URL.createObjectURL(file.current), a = document.createElement("a");
    a.href = url; a.download = file.current.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice(t("Đã tải ảnh PNG về máy.", "PNG downloaded."));
  }
  async function copy() {
    try { await navigator.clipboard.writeText(shareText); setNotice(t("Đã sao chép nội dung chia sẻ.", "Share text copied.")); }
    catch { setNotice(t("Bạn có thể sao chép nội dung trong ô bên dưới.", "You can copy the text below.")); }
  }
  async function share() {
    if (!file.current || busy) return;
    setBusy(true);
    try {
      if (navigator.canShare?.({ files: [file.current] })) await navigator.share({ title: "Culture Hunt", text: shareText, files: [file.current] });
      else if (navigator.share) await navigator.share({ title: "Culture Hunt", text: shareText });
      else { await copy(); return; }
      setNotice(t("Đã gửi tới bảng chia sẻ của thiết bị.", "Sent to your device’s share sheet."));
    } catch (error) { if (!(error instanceof DOMException && error.name === "AbortError")) setNotice(t("Chia sẻ chưa khả dụng. Hãy tải ảnh hoặc sao chép nội dung.", "Sharing is unavailable. Download the image or copy the text.")); }
    finally { setBusy(false); }
  }

  return <GameDialog label={checkpoint ? t("Chia sẻ con dấu", "Share stamp") : t("Chia sẻ hộ chiếu", "Share passport")} onClose={onClose} wide animateEntry={false}>
    {/* Stamps drawn here once, then copied into the image. */}
    <div ref={host} hidden>{stamps.flatMap(s => [
      <span key={s.id} data-stamp={s.id}><Stamp id={s.id} locale={locale} label="" date={stampDate(s.at, locale)}/></span>,
      <span key={`${s.id}:empty`} data-stamp={`${s.id}:empty`}><Stamp id={s.id} locale={locale} label="" empty/></span>,
    ])}</div>
    <div className="atlas-share-editor">
      <div className="atlas-share-preview">{preview ? <Image src={preview} alt={t("Xem trước ảnh chia sẻ", "Share image preview")} width={1080} height={format === "post" ? 1350 : 1920} unoptimized/> : <LoaderCircle className="spin" size={28}/>}</div>
      <div className="atlas-share-options">
        <span className="atlas-eyebrow">{checkpoint ? t(`CON DẤU Nº ${stampStyle[stamps[target.kind === "stamp" ? target.index - 1 : 0].id].no}`, `STAMP Nº ${stampStyle[stamps[target.kind === "stamp" ? target.index - 1 : 0].id].no}`) : t("HỘ CHIẾU DINH ĐỘC LẬP", "INDEPENDENCE PALACE PASSPORT")}</span>
        <h2>{checkpoint ? t("Khoe con dấu vừa nhận.", "Show off your new stamp.") : t("Khoe cuốn hộ chiếu của bạn.", "Show off your passport.")}</h2>
        <p>{checkpoint ? t(`Ảnh khoe con dấu ${checkpoint.name}, số mảnh ghép, XP và huy hiệu bạn đã đạt được.`, `The image shows off your ${checkpoint.name} stamp, the pieces you solved, your XP and badges.`)
          : t("Ảnh khoe số con dấu, mảnh ghép, XP và huy hiệu bạn đã đạt được ở Dinh Độc Lập.", "The image shows off your stamps, pieces, XP and badges at the Independence Palace.")}</p>
        <fieldset><legend>{t("Định dạng ảnh", "Image format")}</legend><div className="atlas-format-options">
          <button aria-pressed={format === "post"} onClick={() => setFormat("post")}>4:5 <small>{t("Bài đăng", "Post")}</small></button>
          <button aria-pressed={format === "story"} onClick={() => setFormat("story")}>9:16 <small>{checkpoint ? t("Story · thêm 4 mảnh ghép", "Story · adds the 4 pieces") : t("Story · thêm huy hiệu và nơi đã đến", "Story · adds badges and places")}</small></button>
        </div></fieldset>
        {name && <label className="atlas-check"><input type="checkbox" checked={showName} onChange={e => setShowName(e.target.checked)}/>{t("Hiện tên của tôi", "Show my name")}</label>}
        <button className="atlas-primary" disabled={!ready || busy} onClick={share}><Share2 size={16}/>{t("Chia sẻ ảnh", "Share image")}</button>
        <div className="atlas-share-actions"><button className="atlas-secondary" disabled={!ready} onClick={download}><Download size={15}/>{t("Tải PNG", "Download PNG")}</button><button className="atlas-secondary" onClick={copy}><Copy size={15}/>{t("Sao chép", "Copy text")}</button></div>
        <label className="atlas-share-text">{t("Nội dung chia sẻ", "Share text")}<textarea readOnly value={shareText} rows={4}/></label>
        {notice && <p className="atlas-feedback" role="status"><Check size={14}/>{notice}</p>}
      </div>
    </div>
  </GameDialog>;
}


