"use client";

import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Compass, MousePointer2, X } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import "./spotlight.css";

type GuideMode = "off" | "tour" | "playing" | "collection";
export type SpotlightStep = {
  id: string;
  target: string;
  title: string;
  description: string;
  instruction: string;
  number: number;
  priority?: number;
  focus?: string;
  button?: string;
  action?: "play" | "finish";
  finishOnTarget?: boolean;
};
type GuideContext = {
  mode: GuideMode;
  register: (key: string, step: SpotlightStep) => () => void;
  discoverySaved: () => void;
};
const Guide = createContext<GuideContext>({ mode: "off", register: () => () => {}, discoverySaved: () => {} });
export const useSpotlight = () => useContext(Guide);

// Screens describe their real controls; advancing never simulates a game action.
export function useSpotlightStep(step: SpotlightStep | null) {
  const { mode, register } = useSpotlight();
  const key = useId();
  const { id, target, title, description, instruction, number, priority, focus, button, action, finishOnTarget } = step || {};
  useEffect(() => {
    if (mode !== "tour" || !id || !target || !title || !description || !instruction || !number) return;
    return register(key, { id, target, title, description, instruction, number, priority, focus, button, action, finishOnTarget });
  }, [mode, register, key, id, target, title, description, instruction, number, priority, focus, button, action, finishOnTarget]);
}

export function SpotlightProvider({ request, onSeen, children }: { request: number; onSeen: () => void; children: ReactNode }) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<GuideMode>(request ? "tour" : "off");
  const [steps, setSteps] = useState<Record<string, SpotlightStep>>({});
  const previousRequest = useRef(request);
  const seen = useRef(onSeen);
  useEffect(() => { seen.current = onSeen; }, [onSeen]);
  useEffect(() => {
    if (previousRequest.current === request) return;
    previousRequest.current = request;
    if (request) queueMicrotask(() => setMode("tour"));
  }, [request]);
  const register = useCallback((key: string, step: SpotlightStep) => {
    setSteps(current => ({ ...current, [key]: step }));
    return () => setSteps(current => { const next = { ...current }; delete next[key]; return next; });
  }, []);
  const discoverySaved = useCallback(() => setMode(current => current === "playing" ? "collection" : current), []);
  const context = useMemo(() => ({ mode, register, discoverySaved }), [mode, register, discoverySaved]);
  const finish = useCallback(() => { seen.current(); setMode("off"); }, []);
  const play = useCallback(() => { seen.current(); setMode("playing"); }, []);
  const selected = Object.values(steps).sort((a, b) => (b.priority || 0) - (a.priority || 0))[0];
  const step: SpotlightStep | undefined = mode === "collection" ? {
    id: "discovery-saved", target: '[data-spotlight="collection"]',
    title: t("Dấu ấn của bạn đã được lưu", "Your discovery is yours to keep"),
    description: t("Mở Dấu ấn để xem con dấu, nghe lại câu chuyện và chia sẻ hộ chiếu. Bạn cũng có thể tiếp tục trạm kế tiếp.", "Open Collection to revisit stamps and stories or share your passport. You can also continue to the next stop."),
    instruction: t("Chọn Dấu ấn để xem bộ sưu tập", "Choose Collection to see your discoveries"),
    number: 4, button: t("Tiếp tục hành trình", "Keep exploring"), action: "finish", finishOnTarget: true,
  } : mode === "tour" ? selected : undefined;
  return <Guide.Provider value={context}>
    {children}
    <SpotlightLayer step={step} onSkip={finish} onAction={step?.action === "play" ? play : finish} />
  </Guide.Provider>;
}

type Rect = { x: number; y: number; width: number; height: number };
type Geometry = { rects: Rect[]; width: number; height: number };
const interactive = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]';
const visible = (element: Element) => {
  const rect = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none";
};
const round = (n: number) => Math.round(n * 2) / 2;

function SpotlightLayer({ step, onSkip, onAction }: { step?: SpotlightStep; onSkip: () => void; onAction: () => void }) {
  const { locale, t } = useLanguage();
  const reduced = useReducedMotion();
  const maskId = useId().replace(/:/g, "");
  const descriptionId = useId();
  const [geometry, setGeometry] = useState<Geometry | null>(null);
  const [suspended, setSuspended] = useState(false);
  const [cardSize, setCardSize] = useState({ width: 348, height: 230 });
  const card = useRef<HTMLDivElement>(null);
  const targets = useRef<HTMLElement[]>([]);
  const callbacks = useRef({ onSkip, onAction, step });
  const priorFocus = useRef<HTMLElement | null>(null);
  const stepId = step?.id, targetSelector = step?.target, focusSelector = step?.focus;
  const active = Boolean(step && geometry && !suspended);
  useEffect(() => { callbacks.current = { onSkip, onAction, step }; }, [onSkip, onAction, step]);

  useEffect(() => {
    if (!stepId) return;
    const observer = new ResizeObserver(entries => {
      const panel = entries[0]?.target;
      if (!panel) return;
      const width = round(panel.getBoundingClientRect().width);
      const height = panel.scrollHeight + 2;
      setCardSize(previous => previous.width === width && previous.height === height ? previous : { width, height });
    });
    if (card.current) observer.observe(card.current);
    return () => observer.disconnect();
  }, [active, stepId]);

  useEffect(() => {
    if (!active) return;
    priorFocus.current = document.activeElement as HTMLElement | null;
    const allowed = (node: Node | null) => Boolean(node && (card.current?.contains(node) || targets.current.some(target => target.contains(node))));
    const guard = (event: Event) => {
      if (allowed(event.target as Node)) return;
      event.preventDefault(); event.stopImmediatePropagation();
    };
    const click = (event: MouseEvent) => {
      guard(event);
      if (!event.defaultPrevented && callbacks.current.step?.finishOnTarget && targets.current.some(target => target.contains(event.target as Node))) callbacks.current.onAction();
    };
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); callbacks.current.onSkip(); return; }
      if (event.key !== "Tab") return;
      const controls = targets.current.flatMap(target => [...(target.matches(interactive) ? [target] : []), ...target.querySelectorAll<HTMLElement>(interactive)])
        .concat(Array.from(card.current?.querySelectorAll<HTMLElement>(interactive) || []))
        .filter(element => visible(element) && !element.closest("[inert]"));
      const unique = [...new Set(controls)];
      if (!unique.length) return;
      event.preventDefault(); event.stopImmediatePropagation();
      const index = unique.indexOf(document.activeElement as HTMLElement);
      const next = index < 0 ? event.shiftKey ? unique.length - 1 : 0 : (index + (event.shiftKey ? -1 : 1) + unique.length) % unique.length;
      unique[next].focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", guard, true);
    document.addEventListener("click", click, true);
    document.addEventListener("keydown", keydown, true);
    return () => {
      document.removeEventListener("pointerdown", guard, true);
      document.removeEventListener("click", click, true);
      document.removeEventListener("keydown", keydown, true);
      const previous = priorFocus.current;
      // Keep focus inside an open game dialog when the guide finishes there.
      const dialog = document.querySelector<HTMLElement>('.game-dialog[role="dialog"]');
      if (dialog && !dialog.contains(previous)) dialog.focus({ preventScroll: true });
      else if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [active]);

  useEffect(() => {
    if (!stepId || !targetSelector) { targets.current = []; return; }
    let frame = 0;
    let scrolled = false;
    let focused = false;
    const described = new Map<HTMLElement, string | null>();
    const sizes = new ResizeObserver(() => schedule());
    const measure = () => {
      frame = 0;
      const found = Array.from(document.querySelectorAll<HTMLElement>(targetSelector)).filter(visible);
      // A follow-up cue must wait until a scanner/story dialog has closed.
      if (document.querySelector(".account-dialog") || stepId === "discovery-saved" && document.querySelector('.game-dialog[role="dialog"]')) { targets.current = []; setSuspended(true); return; }
      setSuspended(false);
      targets.current = found;
      if (!found.length) { setGeometry(null); return; }
      const width = document.documentElement.clientWidth;
      const height = window.innerHeight;
      if (!scrolled) {
        scrolled = true;
        const first = found[0].getBoundingClientRect();
        if (first.top < 16 || first.bottom > height - 160 || first.left < 0 || first.right > width) found[0].scrollIntoView({ block: "center", inline: "nearest", behavior: reduced ? "instant" : "smooth" });
      }
      for (const target of found) {
        if (!described.has(target)) {
          sizes.observe(target);
          described.set(target, target.getAttribute("aria-describedby"));
          target.setAttribute("aria-describedby", [target.getAttribute("aria-describedby"), descriptionId].filter(Boolean).join(" "));
        }
      }
      const rects = found.map(target => {
        const r = target.getBoundingClientRect();
        const x = Math.max(6, Math.min(width - 6, r.left - 7));
        const y = Math.max(6, Math.min(height - 6, r.top - 7));
        return { x: round(x), y: round(y), width: round(Math.max(0, Math.min(width - 6, r.right + 7) - x)), height: round(Math.max(0, Math.min(height - 6, r.bottom + 7) - y)) };
      });
      setGeometry(current => JSON.stringify(current) === JSON.stringify({ rects, width, height }) ? current : { rects, width, height });
      if (!focused && rects.some(r => r.width > 0 && r.height > 0)) {
        focused = true;
        const control = focusSelector ? found[0].querySelector<HTMLElement>(focusSelector) : found[0].matches(interactive) ? found[0] : found[0].querySelector<HTMLElement>(interactive);
        if (control || card.current) (control || card.current)?.focus({ preventScroll: true });
        else focused = false;
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const changes = new MutationObserver(schedule);
    const app = document.querySelector(".culture-app");
    if (app) changes.observe(app, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "style", "hidden", "open", "disabled"] });
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    window.visualViewport?.addEventListener("resize", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame); changes.disconnect(); sizes.disconnect();
      window.removeEventListener("resize", schedule); window.removeEventListener("scroll", schedule, true);
      window.visualViewport?.removeEventListener("resize", schedule);
      for (const [target, original] of described) {
        if (original === null) target.removeAttribute("aria-describedby"); else target.setAttribute("aria-describedby", original);
      }
    };
  }, [stepId, targetSelector, focusSelector, reduced, descriptionId]);

  const anchor = useMemo(() => geometry?.rects.filter(r => r.width > 0 && r.height > 0).reduce<Rect | null>((union, rect) => union ? {
    x: Math.min(union.x, rect.x), y: Math.min(union.y, rect.y),
    width: Math.max(union.x + union.width, rect.x + rect.width) - Math.min(union.x, rect.x),
    height: Math.max(union.y + union.height, rect.y + rect.height) - Math.min(union.y, rect.y),
  } : rect, null), [geometry]);
  const width = geometry?.width || 390, height = geometry?.height || 844;
  const cardWidth = Math.min(348, width - 24), cardHeight = cardSize.height;
  const gap = 18, margin = 12;
  let maxCardHeight = height - 2 * margin;
  let x = (width - cardWidth) / 2, y = height - Math.min(cardHeight, maxCardHeight) - margin;
  if (anchor) {
    if (width - anchor.x - anchor.width >= cardWidth + gap + margin) { x = anchor.x + anchor.width + gap; y = anchor.y + (anchor.height - cardHeight) / 2; }
    else if (anchor.x >= cardWidth + gap + margin) { x = anchor.x - cardWidth - gap; y = anchor.y + (anchor.height - cardHeight) / 2; }
    else {
      const above = Math.max(0, anchor.y - gap - margin);
      const below = Math.max(0, height - anchor.y - anchor.height - gap - margin);
      const placeBelow = below >= cardHeight || (above < cardHeight && below >= above);
      maxCardHeight = placeBelow ? below : above;
      x = anchor.x + (anchor.width - cardWidth) / 2;
      y = placeBelow ? anchor.y + anchor.height + gap : anchor.y - Math.min(cardHeight, maxCardHeight) - gap;
    }
  }
  x = Math.max(margin, Math.min(width - cardWidth - margin, x));
  y = Math.max(margin, Math.min(height - Math.min(cardHeight, maxCardHeight) - margin, y));
  useEffect(() => {
    const needed = Math.min(cardHeight, 180);
    if (!active || !anchor || maxCardHeight >= needed || anchor.height + needed + gap + margin * 2 > height) return;
    // If the guide would be too short to read, move the target before placing it.
    const timer = window.setTimeout(() => {
      const target = targets.current[0];
      if (!target) return;
      let scroller: HTMLElement | null = target.parentElement;
      while (scroller && !(scroller.scrollHeight > scroller.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
      const moveUp = anchor.y + anchor.height + gap + needed + margin - height;
      const moveDown = anchor.y - needed - gap - margin;
      const scrollTop = scroller?.scrollTop ?? window.scrollY;
      const remaining = scroller ? scroller.scrollHeight - scroller.clientHeight - scrollTop : document.documentElement.scrollHeight - window.innerHeight - scrollTop;
      const delta = remaining >= moveUp && moveUp > 0 ? moveUp : scrollTop >= -moveDown && moveDown < 0 ? moveDown : 0;
      if (Math.abs(delta) > 1) (scroller || window).scrollBy({ top: delta, behavior: reduced ? "instant" : "smooth" });
    }, 140);
    return () => window.clearTimeout(timer);
  }, [active, cardHeight, height, maxCardHeight, anchor, reduced]);
  const transition = { duration: reduced ? 0 : 0.36, ease: [0.22, 1, 0.36, 1] as const };

  if (typeof document === "undefined") return null;
  return createPortal(<AnimatePresence>{step && geometry && !suspended && <motion.div className="culture-spotlight" lang={locale} data-step={step.id}
    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.18 }}>
    <svg className="spotlight-scrim" width="100%" height="100%" aria-hidden="true">
      <defs><mask id={maskId}><rect width="100%" height="100%" fill="white" />
        {geometry.rects.map((rect, i) => <motion.rect key={i} fill="black" rx={14} initial={false} animate={{ x: rect.x, y: rect.y, width: rect.width, height: rect.height }} transition={transition} />)}
      </mask></defs>
      <rect width="100%" height="100%" fill="#102e2adb" mask={`url(#${maskId})`} />
      {geometry.rects.map((rect, i) => <motion.rect key={i} fill="none" stroke="#e5d49a" strokeWidth={2} rx={14} initial={false} animate={{ x: rect.x, y: rect.y, width: rect.width, height: rect.height }} transition={transition} />)}
    </svg>
    <motion.div ref={card} tabIndex={-1} role="region" aria-label={t("Hướng dẫn tương tác", "Interactive guide")}
      className="spotlight-card" style={{ width: cardWidth, maxHeight: maxCardHeight }}
      initial={false} animate={{ x, y }} transition={transition}>
      <div className="spotlight-topline"><span><Compass aria-hidden="true" size={16} />{t("CÙNG KHÁM PHÁ", "LET’S EXPLORE")}</span>
        <button onClick={onSkip} className="spotlight-skip">{t("Bỏ qua", "Skip")}<X aria-hidden="true" size={15} /></button></div>
      {step.id === "discovery-saved" ? <div className="spotlight-saved"><Check aria-hidden="true" size={15} />{t("Dấu ấn đã lưu", "Discovery saved")}</div> : <div className="spotlight-progress" aria-label={`${t("Bước", "Step")} ${step.number}/4`}>
        {[1, 2, 3, 4].map(n => <i key={n} className={n <= step.number ? "is-complete" : ""} />)}<span>{step.number}/4</span>
      </div>}
      <AnimatePresence mode="wait" initial={false}><motion.div key={step.id} data-spotlight-copy={step.id} className="spotlight-copy" aria-live="polite"
        initial={{ opacity: 0, y: reduced ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -4 }} transition={{ duration: reduced ? 0 : 0.14 }}>
        <h2>{step.title}</h2><p id={descriptionId}>{step.description}</p>
        <div className="spotlight-instruction"><MousePointer2 aria-hidden="true" size={16} /><span>{step.instruction}</span></div>
      </motion.div></AnimatePresence>
      {step.button && <button className="spotlight-done" onClick={onAction}>{step.action === "play" ? <Check aria-hidden="true" size={17} /> : null}{step.button}<ArrowRight aria-hidden="true" size={17} /></button>}
    </motion.div>
  </motion.div>}</AnimatePresence>, document.body);
}
