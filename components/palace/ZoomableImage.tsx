"use client";

import Image from "next/image";
import { ImageOff, Maximize2, Minus, Plus, RotateCcw, X, ZoomIn } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import "./zoomable-image.css";

type Point = { x: number; y: number };
type Size = { width: number; height: number };
type View = Point & { scale: number };
type Media = Size & { alt: string; src?: string; children?: ReactNode };
type SurfaceProps = Media & {
  large?: boolean;
  // Normalized image center and magnification relative to a filled inline frame.
  inlineFocus?: Point & { magnification: number };
  expanded?: boolean;
  sizes?: string;
  disabled?: boolean;
  marker?: number[] | null;
  onPoint?: (point: [number, number]) => void;
  onKeyboardChoice?: () => void;
  toolbarEnd?: ReactNode;
  compact?: boolean;
};

const panThreshold = 7;
const doubleTapDelay = 280;
const sheetSizes = "(max-width: 700px) 100vw, (max-width: 1120px) 90vw, 980px";
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

function zoomLimits(media: Size, viewport: Size) {
  const fit = Math.min(viewport.width / media.width, viewport.height / media.height);
  const cover = Math.max(viewport.width / media.width, viewport.height / media.height);
  return { fit, cover };
}

function constrain(view: View, image: Size, viewport: Size, maxScale: number): View {
  const scale = Math.max(1, Math.min(maxScale, view.scale));
  const xLimit = Math.max(0, (image.width * scale - viewport.width) / 2);
  const yLimit = Math.max(0, (image.height * scale - viewport.height) / 2);
  return {
    scale,
    x: Math.max(-xLimit, Math.min(xLimit, view.x)),
    y: Math.max(-yLimit, Math.min(yLimit, view.y)),
  };
}

function Picture({ src, alt, sizes }: { src: string; alt: string; sizes: string }) {
  const { t } = useLanguage();
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
  return (
    <div className="zoom-picture" data-state={status}>
      {status === "error" ? (
        <span className="zoom-image-error" role="img" aria-label={alt || t("Không tải được ảnh", "Image unavailable")}>
          <ImageOff size={24} aria-hidden="true" />{t("Không tải được ảnh", "Image unavailable")}
        </span>
      ) : (
        <Image src={src} alt={alt} fill sizes={sizes} draggable={false} onLoad={() => setStatus("loaded")} onError={() => setStatus("error")} />
      )}
    </div>
  );
}

function ZoomSurface({
  src, alt, width, height, children, large, inlineFocus, expanded, disabled, marker, onPoint, onKeyboardChoice, toolbarEnd, compact = false, sizes = sheetSizes,
}: SurfaceProps) {
  const { t } = useLanguage();
  const surface = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [view, setView] = useState<View | null>(null);
  const latestView = useRef<View | null>(null);
  const held = useRef(new Map<number, Point>());
  const dragOrigin = useRef<Point | null>(null);
  const moved = useRef(false);
  const tap = useRef<{ position: Point; timer: number } | null>(null);
  const beforeDoubleTap = useRef<View | null>(null);
  const pointHandler = useRef(onPoint);
  const content = useRef<HTMLDivElement | null>(null);
  useEffect(() => { pointHandler.current = disabled ? undefined : onPoint; }, [disabled, onPoint]);
  useEffect(() => {
    const element = surface.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setViewport({ width, height });
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      if (tap.current) window.clearTimeout(tap.current.timer);
    };
  }, []);

  const limits = zoomLimits({ width, height }, viewport);
  const measured = limits.fit > 0;
  const base = { width: width * limits.fit, height: height * limits.fit };
  const focus = expanded ? undefined : inlineFocus;
  const initialScale = (large || focus) && src && !expanded && measured
    ? limits.cover / limits.fit * (focus?.magnification ?? 1)
    : 1;
  const maxScale = Math.max(4, initialScale * 2);
  const resting = {
    x: focus ? (0.5 - focus.x) * base.width * initialScale : 0,
    y: focus ? (0.5 - focus.y) * base.height * initialScale : 0,
    scale: initialScale,
  };
  const rendered = constrain(view ?? resting, base, viewport, maxScale);
  // Ask Next Image for the painted width, not just the visible crop. Debounce
  // source upgrades so a continuous pinch doesn't request a new image per move.
  const [rasterWidth, setRasterWidth] = useState(0);
  const requestedWidth = Math.min(width, Math.ceil(base.width * rendered.scale / 160) * 160);
  useEffect(() => {
    if (!src || !requestedWidth) return;
    const timer = window.setTimeout(() => setRasterWidth(requestedWidth), 120);
    return () => window.clearTimeout(timer);
  }, [src, requestedWidth]);

  function current() {
    return constrain(latestView.current ?? resting, base, viewport, maxScale);
  }
  function update(next: View) {
    const bounded = constrain(next, base, viewport, maxScale);
    latestView.current = bounded;
    setView(bounded);
  }
  function zoom(scale: number, from?: Point, to = from) {
    const viewportRect = surface.current?.getBoundingClientRect();
    if (!viewportRect || !measured) return;
    const previous = current();
    const next = Math.min(maxScale, Math.max(1, scale));
    const factor = next / previous.scale;
    const center = { x: viewportRect.left + viewportRect.width / 2, y: viewportRect.top + viewportRect.height / 2 };
    const anchor = from ?? center;
    const destination = to ?? center;
    update({
      scale: next,
      x: destination.x - center.x - (anchor.x - center.x - previous.x) * factor,
      y: destination.y - center.y - (anchor.y - center.y - previous.y) * factor,
    });
  }
  function cancelTap() {
    if (!tap.current) return;
    window.clearTimeout(tap.current.timer);
    tap.current = null;
  }
  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const position = { x: event.clientX, y: event.clientY };
    if (held.current.size === 0) {
      dragOrigin.current = position;
      moved.current = false;
    } else {
      cancelTap();
      moved.current = true;
    }
    held.current.set(event.pointerId, position);
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const before = held.current.get(event.pointerId);
    if (!before) return;
    const after = { x: event.clientX, y: event.clientY };
    const other = [...held.current].find(([id]) => id !== event.pointerId)?.[1];
    held.current.set(event.pointerId, after);
    if (other) {
      const factor = distance(after, other) / Math.max(1, distance(before, other));
      zoom(current().scale * factor, midpoint(before, other), midpoint(after, other));
      return;
    }
    const origin = dragOrigin.current ?? before;
    if (!moved.current && distance(origin, after) < panThreshold) return;
    const reference = moved.current ? before : origin;
    moved.current = true;
    cancelTap();
    const previous = current();
    update({ ...previous, x: previous.x + after.x - reference.x, y: previous.y + after.y - reference.y });
  }
  function pointerEnd(event: PointerEvent<HTMLDivElement>) {
    if (!held.current.delete(event.pointerId) || held.current.size) return;
    if (event.type !== "pointerup" || moved.current || (dragOrigin.current && distance(dragOrigin.current, { x: event.clientX, y: event.clientY }) >= panThreshold)) return;
    const position = { x: event.clientX, y: event.clientY };
    if (tap.current && distance(tap.current.position, position) < 30) {
      cancelTap();
      if (beforeDoubleTap.current) {
        update(beforeDoubleTap.current);
        beforeDoubleTap.current = null;
      } else {
        beforeDoubleTap.current = current();
        if (current().scale >= maxScale - 0.02) update({ x: 0, y: 0, scale: 1 });
        else zoom(current().scale * 1.75, position);
      }
      return;
    }
    cancelTap();
    // The image layer's painted box shares the original image aspect ratio,
    // so normalized coordinates remain the same after zoom or pan.
    const rect = content.current?.getBoundingClientRect();
    const x = rect?.width ? (position.x - rect.left) / rect.width : -1;
    const y = rect?.height ? (position.y - rect.top) / rect.height : -1;
    tap.current = {
      position,
      timer: window.setTimeout(() => {
        tap.current = null;
        if (x >= 0 && x <= 1 && y >= 0 && y <= 1)
          pointHandler.current?.([Math.round(x * 100), Math.round(y * 100)]);
      }, doubleTapDelay),
    };
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const previous = current();
    const directions: Record<string, Point> = {
      ArrowLeft: { x: 40, y: 0 }, ArrowRight: { x: -40, y: 0 },
      ArrowUp: { x: 0, y: 40 }, ArrowDown: { x: 0, y: -40 },
    };
    const shift = directions[event.key];
    const canPan = base.width * previous.scale > viewport.width + 1 || base.height * previous.scale > viewport.height + 1;
    if (shift && canPan) update({ ...previous, x: previous.x + shift.x, y: previous.y + shift.y });
    else if (event.key === "+" || event.key === "=") zoom(previous.scale + 0.5);
    else if (event.key === "-") zoom(previous.scale - 0.5);
    else if (event.key === "0") update({ x: 0, y: 0, scale: 1 });
    else if (onKeyboardChoice && (event.key === "Enter" || event.key === " ")) {
      if (!disabled) onKeyboardChoice();
    } else return;
    event.preventDefault();
  }

  const contentStyle: CSSProperties | undefined = measured ? {
    width: base.width * rendered.scale,
    height: base.height * rendered.scale,
    transform: `translate(-50%, -50%) translate(${rendered.x}px, ${rendered.y}px)`,
  } : undefined;
  return (
    <>
      {compact ? toolbarEnd : <div className="zoom-image-toolbar">
        <button type="button" disabled={!measured || rendered.scale <= 1.01} aria-label={t("Thu nhỏ ảnh", "Zoom out")} onClick={() => zoom(current().scale - 0.5)}><Minus size={18} aria-hidden="true" /></button>
        <output className="zoom-level" aria-live="off" aria-label={t("Mức phóng to", "Zoom level")}>{Math.round(rendered.scale * 100)}%</output>
        <button type="button" disabled={!measured || rendered.scale >= maxScale - 0.01} aria-label={t("Tăng mức phóng to", "Zoom in")} onClick={() => zoom(current().scale + 0.5)}><Plus size={18} aria-hidden="true" /></button>
        <button type="button" aria-label={t("Xem toàn bộ ảnh", "Fit the full image")} onClick={() => update({ x: 0, y: 0, scale: 1 })}><RotateCcw size={17} aria-hidden="true" /></button>
        {toolbarEnd}
      </div>}
      <div
        ref={surface}
        className={`zoom-viewport palace-image-frame${!expanded ? " palace-image-frame--observation" : ""}${expanded ? " zoom-viewport-expanded" : ""}${onPoint ? " station-painting-target" : ""}`}
        style={{ touchAction: expanded || compact || rendered.scale > initialScale + 0.02 ? "none" : "pan-y" }}
        role={onPoint ? "button" : "group"}
        tabIndex={0}
        aria-disabled={onPoint ? disabled : undefined}
        aria-label={onKeyboardChoice
          ? t("Tranh tương tác: dùng mũi tên để di chuyển, +/− để phóng, Enter để chọn nhanh.", "Interactive painting: use arrows to pan, +/− to zoom, and Enter for quick choices.")
          : t(`${alt}. Dùng phím mũi tên để di chuyển, +/− để phóng to hoặc thu nhỏ.`, `${alt}. Use the arrow keys to pan or +/− to zoom.`)}
        onKeyDown={onKeyDown}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerEnd}
        onPointerCancel={pointerEnd}
        onLostPointerCapture={pointerEnd}
        onClick={event => { if (event.detail === 0 && !disabled && !(event.nativeEvent as MouseEvent & { pointerType?: string }).pointerType) onKeyboardChoice?.(); }}
      >
        <div className="zoom-image-content" ref={content} style={contentStyle}>
          {src ? <Picture key={src} src={src} alt={alt} sizes={rasterWidth ? `${rasterWidth}px` : sizes} /> : children}
          {marker && <span className="station-tap-marker" style={{ left: `${marker[0]}%`, top: `${marker[1]}%` }} aria-hidden="true" />}
        </div>
      </div>
    </>
  );
}

export default function ZoomableImage({ thumbnail = false, compact = false, ...props }: Omit<SurfaceProps, "expanded" | "toolbarEnd"> & { thumbnail?: boolean }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const afterClose = useRef<(() => void) | null>(null);
  function show() {
    dialog.current?.showModal();
    setOpen(true);
  }
  const expandLabel = t("Phóng to", "Enlarge");
  const trigger = (
    <button ref={opener} type="button" className={thumbnail ? "zoom-thumbnail palace-image-frame palace-image-frame--thumbnail" : compact ? "zoom-expand-compact" : "zoom-expand"} aria-label={`${expandLabel}: ${props.alt}`} onClick={show}>
      {thumbnail && props.src && <Picture key={props.src} src={props.src} alt={props.alt} sizes={props.sizes ?? "(max-width: 700px) 48vw, 350px"} />}
      {compact && !thumbnail ? <Maximize2 size={18} aria-hidden="true" /> : <span className={thumbnail ? "palace-image-expand" : undefined}><ZoomIn size={18} aria-hidden="true" />{expandLabel}</span>}
    </button>
  );
  return (
    <div className={`observation-image${thumbnail ? " observation-thumbnail" : ""}`}>
      {thumbnail ? trigger : <ZoomSurface {...props} compact={compact} toolbarEnd={trigger} />}
      <dialog className="zoom-image-dialog" ref={dialog} aria-label={props.alt} onClose={() => {
        setOpen(false);
        const action = afterClose.current;
        afterClose.current = null;
        if (action) action();
        else opener.current?.focus();
      }} onClick={event => {
        event.stopPropagation();
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}>
        <div className="zoom-dialog-sheet">
          <header>
            <strong>{props.alt}</strong>
            <button autoFocus type="button" aria-label={t("Đóng ảnh", "Close photo")} onClick={() => dialog.current?.close()}>
              <X size={22} aria-hidden="true" />
            </button>
          </header>
          {open && <ZoomSurface
            {...props}
            expanded
            onPoint={props.onPoint && (point => { dialog.current?.close(); props.onPoint?.(point); })}
            onKeyboardChoice={props.onKeyboardChoice && (() => {
              afterClose.current = props.onKeyboardChoice ?? null;
              dialog.current?.close();
            })}
          />}
        </div>
      </dialog>
    </div>
  );
}
