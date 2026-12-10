import { checkpointIds } from "@/lib/palace/checkpoints";

/**
 * Which introductions a player has already been shown. Members keep it on their account
 * (Supabase user metadata) so a new device does not repeat them; guests keep it in the browser.
 */
export type Guides = { tour: boolean; intros: string[] };
export type GuideUpdate = { tour?: true; intro?: string };

export const emptyGuides: Guides = { tour: false, intros: [] };

export function isGuideIntro(id: unknown): id is string {
  return typeof id === "string" && (checkpointIds as readonly string[]).includes(id);
}

export function readGuides(value: unknown): Guides {
  if (!value || typeof value !== "object") return emptyGuides;
  const raw = value as { tour?: unknown; intros?: unknown };
  return {
    tour: raw.tour === true,
    intros: Array.isArray(raw.intros) ? [...new Set(raw.intros.filter(isGuideIntro))] : [],
  };
}

export function mergeGuides(guides: Guides, update: GuideUpdate): Guides {
  return {
    tour: guides.tour || update.tour === true,
    intros: update.intro && isGuideIntro(update.intro) && !guides.intros.includes(update.intro) ? [...guides.intros, update.intro] : guides.intros,
  };
}

export function coversGuides(guides: Guides, update: GuideUpdate) {
  return (!update.tour || guides.tour) && (!update.intro || guides.intros.includes(update.intro));
}
