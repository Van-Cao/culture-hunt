"use client";

import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowDown, Check } from "lucide-react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import "./sheet-actions.css";

export const SheetActionTarget = createContext<HTMLElement | null>(null);

export function SheetActions({ children, hint, busy }: {
  children: ReactNode;
  hint?: string | false;
  busy?: boolean;
}) {
  const target = useContext(SheetActionTarget);
  const { t } = useLanguage();
  if (!target) return children;
  const message = busy ? t("Đang lưu câu trả lời…", "Saving your answer…") : hint;
  return createPortal(
    <div className="sheet-actions">
      {message && <p className="sheet-action-hint" role="status">{message}</p>}
      {children}
    </div>,
    target,
  );
}

export function revealSheetControl(target: HTMLElement | null) {
  if (!target) return;
  target.scrollIntoView({
    block: "nearest",
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });
}

export function SheetSubmit({ form, busy, ready = true, hint, fields, children }: {
  form: string;
  busy: boolean;
  ready?: boolean;
  hint?: string;
  fields?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <SheetActions busy={busy} hint={!ready && (hint ?? t("Chọn một đáp án để tiếp tục.", "Choose an answer to continue."))}>
      {fields}
      <button className="pf-primary" form={form} type="submit" disabled={busy || !ready}>{children}</button>
    </SheetActions>
  );
}

export function SheetJump({ label, target, disabled = false }: { label: string; target: string; disabled?: boolean }) {
  const slot = useContext(SheetActionTarget);
  const { t } = useLanguage();
  if (!slot) return null;
  return (
    <SheetActions hint={disabled && t("Chờ thao tác hiện tại hoàn tất.", "Wait for the current action to finish.")}>
      <button className="pf-primary" type="button" disabled={disabled} onClick={() => {
        const control = slot.closest(".palace-front")?.querySelector<HTMLElement>(target) ?? null;
        control?.focus({ preventScroll: true });
        revealSheetControl(control);
      }}>
        {label}<ArrowDown size={16} aria-hidden="true" />
      </button>
    </SheetActions>
  );
}

export function SheetTaskProgress({ labels, active, complete, disabled, onSelect }: {
  labels: string[];
  active: number | null;
  complete: boolean[];
  disabled: boolean;
  onSelect: (index: number) => void;
}) {
  const { t } = useLanguage();
  return (
    <nav className="pf-route sheet-task-progress" aria-label={t("Nhiệm vụ của trạm", "Checkpoint tasks")}>
      <span>{t("Nhiệm vụ", "Tasks")} {complete.filter(Boolean).length}/{labels.length}</span>
      <div className="sheet-task-buttons">
        {labels.map((label, index) => (
          <button
            key={index}
            type="button"
            disabled={disabled}
            aria-current={active === index ? "step" : undefined}
            aria-label={`${index + 1}. ${label}${complete[index] ? t(" · Đã mở", " · Revealed") : ""}`}
            onClick={() => onSelect(index)}
          >
            {complete[index] ? <Check size={16} aria-hidden="true" /> : index + 1}
          </button>
        ))}
      </div>
    </nav>
  );
}
