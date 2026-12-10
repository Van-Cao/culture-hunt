export type ModelPoint = { x: number; y: number; z: number };

export function projectDioramaPoint(x: number, y: number, z = 0) {
  return { x: (x - y) * .78 - 35, y: (x + y) * .32 - z - 65 };
}

// Elevation is a screen-space vertical offset, never a floor-space translation.
export function floorTransform(z = 0) {
  return `matrix(.78 .32 -.78 .32 -35 ${-65 - z})`;
}

// Local +Y points out of the seat. Rotate in the floor plane before projection.
export function facingAngle(x: number, y: number, targetX: number, targetY: number) {
  return Math.atan2(x - targetX, targetY - y);
}

export function orientPoint(x: number, y: number, z: number, centerX: number, centerY: number, angle: number): ModelPoint {
  return {
    x: centerX + x * Math.cos(angle) - y * Math.sin(angle),
    y: centerY + x * Math.sin(angle) + y * Math.cos(angle),
    z,
  };
}

export const cabinetTable = { x: 150, y: 106, rx: 110, ry: 64, innerRx: 68, innerRy: 34, height: 35 };
export const cabinetSeats = Array.from({ length: 12 }, (_, i) => {
  const theta = i / 12 * Math.PI * 2;
  const x = cabinetTable.x + Math.cos(theta) * 128;
  const y = cabinetTable.y + Math.sin(theta) * 84;
  return { x, y, angle: facingAngle(x, y, cabinetTable.x, cabinetTable.y), theta };
}).sort((a, b) => a.x + a.y - b.x - b.y);
