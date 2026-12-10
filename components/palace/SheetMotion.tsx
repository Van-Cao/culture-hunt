"use client";

import { useEffect, useRef, type RefObject } from "react";
import { flushSync } from "react-dom";
import { Check, CircleAlert, Sparkles, X } from "lucide-react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import "./sheet-motion.css";

const introKey = "culture-hunt:sheet-intro-seen:";

export function hasSeenSheetIntro(runId: string, checkpoint: string) {
  try { return localStorage.getItem(`${introKey}${runId}:${checkpoint}`) === "yes"; } catch { return false; }
}

export function rememberSheetIntro(runId: string, checkpoint: string) {
  try { localStorage.setItem(`${introKey}${runId}:${checkpoint}`, "yes"); } catch { /* Optional preference. */ }
}

export function useSheetNavigation(
  region: RefObject<HTMLDivElement | null>,
  active: number | null,
  onSelect: (next: number | null) => void,
) {
  const transition = useRef<ViewTransition | null>(null);
  useEffect(() => () => {
    const pending = transition.current;
    transition.current = null;
    pending?.skipTransition();
  }, []);
  return (next: number | null) => {
    const previous = transition.current;
    if (previous) {
      transition.current = null;
      previous.skipTransition();
      onSelect(next);
      return;
    }
    const panel = region.current;
    if (next === active || !panel) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const direction = (next ?? -1) > (active ?? -1) ? 1 : -1;
    if (!document.startViewTransition || reduced) {
      onSelect(next);
      panel.getAnimations().forEach(animation => animation.cancel());
      panel.animate([{ opacity: 0.82 }, { opacity: 1 }], { duration: 120 });
      return;
    }
    const root = document.documentElement;
    root.dataset.sheetSlide = direction > 0 ? "next" : "back";
    const pending = document.startViewTransition(() => {
      if (transition.current === pending) flushSync(() => onSelect(next));
    });
    transition.current = pending;
    void pending.finished.catch(() => {}).finally(() => {
      if (transition.current && transition.current !== pending) return;
      transition.current = null;
      delete root.dataset.sheetSlide;
    });
  };
}

export function SheetFeedback({ correct = false, detail, onDismiss }: {
  correct?: boolean;
  detail?: string;
  onDismiss?: () => void;
}) {
  const { t } = useLanguage();
  const Icon = correct ? Check : CircleAlert;
  return <div className={`sheet-feedback ${correct ? "is-correct" : "is-wrong"}`}>
    <div role={correct ? "status" : "alert"} className="sheet-feedback-message">
      <Icon size={20} aria-hidden="true" />
      <div><strong>{correct ? t("Chính xác!", "Correct!") : t("Chưa đúng. Thử lại nhé!", "Not quite. Try again!")}</strong>
        {detail && <p>{detail}</p>}
      </div>
    </div>
    {correct && <SheetSparkle />}
    {onDismiss && <button type="button" onClick={onDismiss} aria-label={t("Đóng gợi ý", "Dismiss hint")}><X size={18} aria-hidden="true" /></button>}
  </div>;
}

export function SheetSparkle() {
  return <Sparkles className="sheet-sparkle" size={24} aria-hidden="true" />;
}

export function SheetSkeleton({ className = "" }: { className?: string }) {
  return <span className={`sheet-skeleton ${className}`} aria-hidden="true" />;
}
