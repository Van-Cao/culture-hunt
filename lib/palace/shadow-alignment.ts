/** Canonical angles are persisted; unbounded angles drive springs across the seam. */
export function normalizeAngle(value: number) { return ((value + 180) % 360 + 360) % 360 - 180; }
export function shadowDistance(x: number, y: number) { return Math.hypot(normalizeAngle(x), normalizeAngle(y)); }
export function isShadowAligned(x: number, y: number) { return shadowDistance(x, y) <= 8; }
