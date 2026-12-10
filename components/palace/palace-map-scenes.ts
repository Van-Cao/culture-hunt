import { checkpointIds, type CheckpointId } from "@/lib/palace/checkpoints";

// A narrative arrangement of the five stops, not a geographical floor plan.
export const palaceScenes: Record<CheckpointId, { x: number; y: number; width: number }> = {
  facade: { x: 460, y: 1020, width: 680 },
  reception: { x: 1050, y: 720, width: 550 },
  cabinet: { x: 610, y: 180, width: 550 },
  rooftop: { x: 1370, y: -170, width: 590 },
  bunker: { x: 700, y: -690, width: 550 },
};
export const palaceWorld = { left: -220, top: -1150, width: 2220, height: 2780 };
export const palaceRoutes = [
  "M460 1170C700 1330 1220 1220 1050 870",
  "M1050 870C950 850 880 950 750 750S330 570 610 330",
  "M610 330C780 480 1110 370 1190 220S1570 180 1370-20",
  "M1370-20C1150 10 1270-370 1050-390S850-440 700-540",
];

export function sceneVisibility(id: CheckpointId, current: CheckpointId, completed: readonly CheckpointId[], journal: boolean) {
  if (completed.includes(id)) return "discovered";
  if (!journal && id === current) return "current";
  if (!journal && checkpointIds.indexOf(id) === checkpointIds.indexOf(current) + 1) return "preview";
  return "hidden";
}

export function cameraForScene(id: CheckpointId, width: number, height: number, zoom: number, overview: boolean) {
  const scene = palaceScenes[id];
  const scale = overview
    ? Math.min(width / palaceWorld.width, height / palaceWorld.height) * .92
    : Math.min((width - 28) / scene.width, height / 585, 1.35) * zoom;
  const nextId = checkpointIds[checkpointIds.indexOf(id) + 1];
  const next = nextId ? palaceScenes[nextId] : scene;
  // A slight look ahead lets the upcoming silhouette enter the edge of the frame.
  const centerX = overview ? palaceWorld.left + palaceWorld.width / 2 : scene.x + (next.x - scene.x) * (width < 700 ? .03 : .08);
  const centerY = overview ? palaceWorld.top + palaceWorld.height / 2 : scene.y + 30 + (next.y - scene.y) * .04;
  return { x: width / 2 - centerX * scale, y: height / 2 - centerY * scale, scale };
}

export function clampCamera(x: number, y: number, scale: number, width: number, height: number) {
  const worldWidth = palaceWorld.width * scale, worldHeight = palaceWorld.height * scale;
  return {
    x: worldWidth <= width ? (width - worldWidth) / 2 - palaceWorld.left * scale
      : Math.max(width - (palaceWorld.left + palaceWorld.width) * scale, Math.min(-palaceWorld.left * scale, x)),
    y: worldHeight <= height ? (height - worldHeight) / 2 - palaceWorld.top * scale
      : Math.max(height - (palaceWorld.top + palaceWorld.height) * scale, Math.min(-palaceWorld.top * scale, y)),
    scale,
  };
}
