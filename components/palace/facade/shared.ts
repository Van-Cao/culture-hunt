import type { QuestionAnswer } from "@/lib/palace/question-types";
import type { ReactNode } from "react";
export type GameProps = {
  knowledge?: ReactNode;
  solved: boolean; busy: boolean;
  onSubmit: (answer: QuestionAnswer) => Promise<boolean | null>;
};
export type FacadeDraft = {
  angles: [number, number]; material: number | null; weight: number;
  order: number[]; slots: (number | null)[]; viewed: number; revealed: string[];
  introSeen: boolean;
};
export const freshDraft = (): FacadeDraft => ({ angles: [52, -78], material: null, weight: 150, order: [2, 0, 3, 1], slots: [null, null], viewed: 0, revealed: [], introSeen: false });
export function restoreDraft(raw: string | null): FacadeDraft {
  const initial = freshDraft();
  try {
    const value = JSON.parse(raw || "null");
    if (!value || typeof value !== "object") return initial;
    initial.introSeen = value.introSeen === true;
    if (Array.isArray(value.angles) && value.angles.length === 2 && value.angles.every((n: unknown) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 180)) initial.angles = value.angles;
    if (Number.isInteger(value.material) && value.material >= 0 && value.material < 4) initial.material = value.material;
    if (Number.isInteger(value.weight) && value.weight >= 50 && value.weight <= 800 && value.weight % 50 === 0) initial.weight = value.weight;
    if (Array.isArray(value.order) && value.order.length === 4 && new Set(value.order).size === 4 && value.order.every((n: unknown) => Number.isInteger(n) && Number(n) >= 0 && Number(n) < 4)) initial.order = value.order;
    if (Array.isArray(value.slots) && value.slots.length === 2 && value.slots.every((n: unknown) => n === null || (Number.isInteger(n) && Number(n) >= 0 && Number(n) < 4))) initial.slots = value.slots;
    if (Number.isInteger(value.viewed) && value.viewed >= 0 && value.viewed < 6) initial.viewed = value.viewed;
    if (Array.isArray(value.revealed)) initial.revealed = value.revealed.filter((x: unknown): x is string => typeof x === "string");
  } catch { /* Corrupt or unavailable storage never grants completion. */ }
  return initial;
}
