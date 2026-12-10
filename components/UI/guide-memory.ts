import { emptyGuides, type GuideUpdate, type Guides } from "@/lib/guides";

/**
 * Remembers which introductions this player has seen.
 * - Tour: members see it once per account (any device). Guests are reminded each time they open
 *   the site until they sign in; within one visit a reload does not repeat it.
 * - Checkpoint introductions: once per person, in this browser for guests, on the account for members.
 * AccountProvider connects the signed-in account; until then only the browser is consulted.
 */
const tourKey = "culture-hunt-guide:tour";
const introKey = "culture-hunt:sheet-intro-seen:";
let account: Guides | null = null;
let sync: ((update: GuideUpdate) => void) | null = null;

function storage() {
  try { return window.localStorage; } catch { return null; }
}

/** This visit only: cleared when the tab or browser is closed. */
function visitTour() {
  try { return window.sessionStorage.getItem(tourKey) === "seen"; } catch { return false; }
}

function deviceIntros() {
  const local = storage(), seen = new Set<string>();
  if (!local) return seen;
  for (let i = 0; i < local.length; i++) {
    const key = local.key(i);
    // Current keys are per checkpoint; older ones were per run ("…:<run>:<checkpoint>").
    if (key?.startsWith(introKey) && local.getItem(key) === "yes") seen.add(key.split(":").pop()!);
  }
  return seen;
}

/** Called by AccountProvider whenever the signed-in account (or its absence) is known. */
export function connectAccountGuides(guides: Guides | null, update: ((change: GuideUpdate) => void) | null) {
  account = guides;
  sync = update;
  if (!guides || !update) return;
  // A guest who saw introductions and then signed in keeps them seen on the account.
  if (visitTour() && !guides.tour) update({ tour: true });
  for (const id of deviceIntros()) if (!guides.intros.includes(id)) update({ intro: id });
}

export function hasSeenTour(guides: Guides | null = account) {
  return Boolean(guides?.tour) || visitTour();
}

export function rememberTour() {
  try { window.sessionStorage.setItem(tourKey, "seen"); } catch { /* Storage is optional. */ }
  sync?.({ tour: true });
}

export function hasSeenIntro(checkpoint: string) {
  return (account ?? emptyGuides).intros.includes(checkpoint) || deviceIntros().has(checkpoint);
}

export function rememberIntro(checkpoint: string) {
  try { storage()?.setItem(`${introKey}${checkpoint}`, "yes"); } catch { /* Storage is optional. */ }
  sync?.({ intro: checkpoint });
}
