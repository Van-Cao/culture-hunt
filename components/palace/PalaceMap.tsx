"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { Check, Compass, LocateFixed, LockKeyhole, Map as MapIcon, Maximize2, Minimize2, Minus, Plus } from "lucide-react";
import { checkpointIds, getCheckpoints, type CheckpointId } from "@/lib/palace/checkpoints";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { Explorer } from "./PalaceScenery";
import { PalaceDiorama } from "./PalaceDioramas";
import PalaceLandscape from "./PalaceLandscape";
import { cameraForScene, clampCamera, palaceRoutes, palaceScenes, palaceWorld, sceneVisibility } from "./palace-map-scenes";
import "./palace-map.css";
import "./palace-journey-map.css";

type Props = {
  completed: CheckpointId[]; recognized?: CheckpointId[]; available?: CheckpointId;
  selected: CheckpointId; actor: CheckpointId; journal?: boolean; paused?: boolean;
  onSelect: (id: CheckpointId) => void;
};

export default function PalaceMap({ completed, recognized = [], available, selected, actor, journal = false, paused = false, onSelect }: Props) {
  const { locale, t } = useLanguage();
  const checkpoints = getCheckpoints(locale);
  const currentId = available ?? actor;
  const currentIndex = checkpointIds.indexOf(currentId);
  const [focusRequest, setFocusRequest] = useState<{ selection: CheckpointId; current: CheckpointId; id: CheckpointId } | null>(null);
  const selectionId = completed.includes(selected) || recognized.includes(selected) || selected === currentId ? selected : currentId;
  const focusId = focusRequest?.selection === selected && focusRequest.current === currentId ? focusRequest.id : selectionId;
  const focusStop = checkpoints.find(cp => cp.id === focusId)!;
  const previewId = !journal ? checkpointIds[currentIndex + 1] : undefined;
  const preview = checkpoints.find(cp => cp.id === previewId);
  const [zoom, setZoom] = useState(1);
  const [overview, setOverview] = useState(false);
  const [size, setSize] = useState({ width: 900, height: 500 });
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const atlas = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const previousActor = useRef(currentId);
  const cameraPosition = useRef({ x: 0, y: 0, scale: 1 });
  const renderedCamera = useRef({ x: 0, y: 0 });
  const dragging = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const reduced = useReducedMotion();
  const camera = useAnimationControls();
  const walker = useAnimationControls();
  const uid = useId().replace(/:/g, "");
  const targetCamera = cameraForScene(focusId, size.width, size.height, zoom, overview);
  const plaqueScale = 1 / targetCamera.scale;
  const center = palaceScenes[focusId];

  const moveCamera = useCallback((x: number, y: number, scale: number, smooth = true) => {
    const target = clampCamera(x, y, scale, size.width, size.height);
    cameraPosition.current = target;
    if (smooth && !reduced) void camera.start({ ...target, transition: { duration: .85, ease: [.22, 1, .36, 1] } });
    else camera.set(target);
  }, [camera, reduced, size]);
  const focusCheckpoint = useCallback((id: CheckpointId, showOverview = false) => {
    const target = cameraForScene(id, size.width, size.height, zoom, showOverview);
    moveCamera(target.x, target.y, target.scale);
  }, [moveCamera, size, zoom]);

  useEffect(() => {
    const container = viewport.current;
    if (!container) return;
    const observer = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      if (width > 0 && height > 0) setSize({ width, height });
      setCanFullscreen(Boolean(document.fullscreenEnabled));
    });
    observer.observe(container);
    const update = () => setFullscreen(document.fullscreenElement === atlas.current);
    document.addEventListener("fullscreenchange", update);
    return () => { observer.disconnect(); document.removeEventListener("fullscreenchange", update); };
  }, []);
  useEffect(() => {
    if (!paused) focusCheckpoint(focusId, overview);
  }, [focusCheckpoint, focusId, overview, paused]);
  useEffect(() => {
    if (paused) return;
    const oldIndex = checkpointIds.indexOf(previousActor.current), newIndex = checkpointIds.indexOf(currentId);
    const path = pathRefs.current[oldIndex], point = palaceScenes[currentId];
    if (!reduced && newIndex === oldIndex + 1 && path) {
      const length = path.getTotalLength();
      const points = Array.from({ length: 50 }, (_, i) => path.getPointAtLength(length * i / 49));
      void walker.start({ x: points.map(p => p.x - 100), y: points.map(p => p.y - 52), transition: { duration: 2.3, ease: "easeInOut" } });
    } else walker.set({ x: point.x - 100, y: point.y + 98 });
    previousActor.current = currentId;
    return () => walker.stop();
  }, [currentId, paused, reduced, walker]);

  function focusCurrent() {
    setOverview(false);
    setFocusRequest({ selection: selected, current: currentId, id: journal ? focusId : currentId });
    focusCheckpoint(journal ? focusId : currentId);
  }
  async function chooseStop(id: CheckpointId) {
    const reachable = completed.includes(id) || recognized.includes(id) || (!journal && id === available);
    if (reachable) setFocusRequest(null);
    // Checkpoint dialogs render outside the map's fullscreen element.
    if (document.fullscreenElement === atlas.current) {
      try { await document.exitFullscreen(); } catch { /* Selection still uses the existing navigation handler. */ }
    }
    onSelect(id);
  }
  function changeZoom(delta: number) {
    setOverview(false);
    setZoom(z => Math.max(.7, Math.min(1.8, +(z + delta).toFixed(1))));
  }

  return <div ref={atlas} className={`palace-atlas palace-game-atlas palace-responsive-atlas palace-journey-map ${journal ? "is-journal" : ""}`}>
    <div className="journey-map-header">
      <span><Compass aria-hidden="true" size={16} />{t("DINH ĐỘC LẬP", "INDEPENDENCE PALACE")}</span>
      <span><span className="journey-map-header-label">{t("HÀNH TRÌNH DI SẢN", "HERITAGE JOURNEY")}</span><b>{completed.length} / 5</b></span>
    </div>
    <div className="journey-map-viewport" ref={viewport} tabIndex={0} role="region"
      aria-label={t("Bản đồ khám phá. Phím mũi tên để kéo; cộng, trừ để thu phóng; Home về trạm hiện tại.", "Discovery map. Arrow keys to pan; plus and minus to zoom; Home for the current stop.")}
      style={{ touchAction: overview ? "pan-y" : "none" }}
      onKeyDown={event => {
        if (event.target !== event.currentTarget) return;
        const steps: Record<string, [number, number]> = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] };
        if (steps[event.key]) {
          event.preventDefault();
          const [dx, dy] = steps[event.key], pos = cameraPosition.current;
          moveCamera(pos.x + dx, pos.y + dy, pos.scale);
        } else if (["+", "=", "-", "Home"].includes(event.key)) {
          event.preventDefault();
          if (event.key === "Home") focusCurrent(); else changeZoom(event.key === "-" ? -.1 : .1);
        }
      }}
      onPointerDown={event => {
        if (event.button !== 0 || (event.target as Element).closest("button, a, [role=button]")) return;
        camera.stop();
        dragging.current = { x: event.clientX, y: event.clientY, left: renderedCamera.current.x, top: renderedCamera.current.y };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const drag = dragging.current;
        if (drag) moveCamera(drag.left + event.clientX - drag.x, drag.top + event.clientY - drag.y, cameraPosition.current.scale, false);
      }}
      onPointerUp={() => { dragging.current = null; }} onPointerCancel={() => { dragging.current = null; }} onLostPointerCapture={() => { dragging.current = null; }}>
      <svg viewBox={`0 0 ${size.width} ${size.height}`} className="journey-world-svg" role="group" aria-label={t("Năm trạm Dinh Độc Lập trong sương khám phá", "Five Palace stops in the discovery mist")}>
        <defs>
          <radialGradient id={`${uid}-reveal`}><stop offset=".55" stopColor="#000" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
          <radialGradient id={`${uid}-beacon`}><stop stopColor="#ffe4a1" stopOpacity=".65" /><stop offset="1" stopColor="#ffe4a1" stopOpacity="0" /></radialGradient>
          <filter id={`${uid}-mist-grain`}><feTurbulence type="fractalNoise" baseFrequency=".006 .012" numOctaves="2" seed="8" /><feColorMatrix type="saturate" values="0" /></filter>
          <mask id={`${uid}-fog`} maskUnits="userSpaceOnUse" x={palaceWorld.left} y={palaceWorld.top} width={palaceWorld.width} height={palaceWorld.height}>
            <rect x={palaceWorld.left} y={palaceWorld.top} width={palaceWorld.width} height={palaceWorld.height} fill="#fff" />
            {completed.map(id => <ellipse key={id} cx={palaceScenes[id].x} cy={palaceScenes[id].y - 15} rx="400" ry="335" fill={`url(#${uid}-reveal)`} />)}
            {previewId && <ellipse cx={palaceScenes[previewId].x} cy={palaceScenes[previewId].y - 15} rx="370" ry="330" fill={`url(#${uid}-reveal)`} opacity=".38" />}
            <motion.ellipse initial={false} animate={{ cx: center.x, cy: center.y - 15 }} transition={{ duration: reduced ? 0 : 1.1 }} rx="470" ry="405" fill={`url(#${uid}-reveal)`} />
          </mask>
        </defs>
        <motion.g initial={false} animate={camera} style={{ originX: 0, originY: 0, transformBox: "view-box" }} onUpdate={latest => {
          if (typeof latest.x === "number" && typeof latest.y === "number") renderedCamera.current = { x: latest.x, y: latest.y };
        }}>
          <PalaceLandscape uid={uid} />
          {palaceRoutes.map((route, index) => <g key={route} aria-hidden="true">
            <path d={route} stroke="#6c865348" strokeWidth="40" fill="none" transform="translate(0 5)" />
            <path ref={el => { pathRefs.current[index] = el; }} d={route} fill="none" stroke={completed.includes(checkpointIds[index]) ? "#e6cf99" : "#c8c9a4"} strokeWidth="29" strokeLinecap="round" />
            <path d={route} fill="none" stroke="#f8efd3" strokeWidth="2" strokeDasharray="2 13" />
            {index === currentIndex && !journal && <path d={route} className="journey-route-flow" fill="none" stroke="#d6b86c" strokeWidth="5" strokeDasharray="3 15" strokeLinecap="round" />}
          </g>)}
          {[...checkpoints].sort((a, b) => palaceScenes[a.id].y - palaceScenes[b.id].y).map(cp => {
            const scene = palaceScenes[cp.id], visibility = sceneVisibility(cp.id, currentId, completed, journal);
            const accessible = completed.includes(cp.id) || recognized.includes(cp.id) || (!journal && cp.id === currentId);
            return <g key={cp.id} transform={`translate(${scene.x} ${scene.y})`} data-scene={cp.id} data-visibility={visibility}
              className={`journey-scene scene-${visibility} ${cp.id === focusId ? "scene-focused" : ""}`}>
              {cp.id === focusId && <ellipse cy="55" rx="340" ry="220" fill={`url(#${uid}-beacon)`} aria-hidden="true" />}
              <g className="journey-scene-model" role={accessible ? "button" : undefined} tabIndex={accessible ? 0 : undefined}
                aria-label={accessible ? `${cp.name} · ${t("Chọn trạm", "Select stop")}` : undefined}
                aria-hidden={!accessible || undefined}
                onClick={accessible ? () => chooseStop(cp.id) : undefined}
                onKeyDown={accessible ? event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); chooseStop(cp.id); } } : undefined}>
                <PalaceDiorama id={cp.id} />
              </g>
            </g>;
          })}
          <g className="journey-fog" mask={`url(#${uid}-fog)`} aria-hidden="true" pointerEvents="none">
            <rect x={palaceWorld.left} y={palaceWorld.top} width={palaceWorld.width} height={palaceWorld.height} fill="#e2e9dc" opacity=".96" />
            <rect x={palaceWorld.left} y={palaceWorld.top} width={palaceWorld.width} height={palaceWorld.height} filter={`url(#${uid}-mist-grain)`} opacity=".12" />
          </g>
          {checkpoints.map((cp, index) => {
            const visibility = sceneVisibility(cp.id, currentId, completed, journal);
            if (visibility === "hidden") return null;
            const scene = palaceScenes[cp.id], done = completed.includes(cp.id), isPreview = visibility === "preview";
            if (isPreview && !overview) return null;
            const scale = overview ? 1.15 : plaqueScale;
            return <g key={cp.id} transform={`translate(${scene.x} ${scene.y + 195}) scale(${scale})`} className={`journey-plaque-anchor ${isPreview ? "is-preview" : ""}`}>
              {!isPreview && cp.id === currentId && !journal && <ellipse className="journey-beacon" cy="-34" rx="33" ry="12" fill="none" stroke="#c29b4d" strokeWidth="2" />}
              <path d="M0-27V-6" stroke="#b49a63" strokeWidth="2" aria-hidden="true" />
              <foreignObject x="-125" y="-5" width="250" height="78">
                <button type="button" className={`journey-stop-plaque ${done ? "is-done" : isPreview ? "is-locked" : "is-current"}`}
                  onClick={() => chooseStop(cp.id)} data-spotlight={cp.id === available ? "checkpoint-next" : undefined}
                  aria-disabled={isPreview || undefined} aria-pressed={cp.id === focusId}>
                  <span className="journey-stop-number">{done ? <Check aria-hidden="true" size={19} /> : isPreview ? <LockKeyhole aria-hidden="true" size={17} /> : String(index + 1).padStart(2, "0")}</span>
                  <span><small>{done ? t("ĐÃ KHÁM PHÁ", "DISCOVERED") : isPreview ? t("PHÍA TRƯỚC · CHƯA MỞ", "AHEAD · LOCKED") : t("BẠN ĐANG Ở ĐÂY", "YOU ARE HERE")}</small><strong>{cp.name}</strong></span>
                </button>
              </foreignObject>
            </g>;
          })}
          {!journal && <motion.g initial={{ x: palaceScenes[currentId].x - 100, y: palaceScenes[currentId].y + 98 }} animate={walker} className="palace-explorer" aria-hidden="true"><g transform="scale(.8)"><Explorer /></g></motion.g>}
        </motion.g>
      </svg>
      <div className="journey-map-location" aria-live="polite"><span>{overview ? t("TOÀN CẢNH HÀNH TRÌNH", "JOURNEY OVERVIEW") : `${t("TRẠM", "STOP")} ${String(checkpointIds.indexOf(focusId) + 1).padStart(2, "0")} / 05`}</span><strong>{overview ? t("Những miền đang chờ mở", "Places waiting to unfold") : focusStop.name}</strong></div>
      {!overview && preview && <div className="journey-mist-hint"><span className="journey-mist-dot" />{t("Trong màn sương", "In the mist")}<strong>{preview.name}</strong><LockKeyhole aria-hidden="true" size={12} /></div>}
      <div className="journey-compass" aria-hidden="true"><span>N</span><Compass aria-hidden="true" size={26} /></div>
      <div className="journey-map-toolbar" role="group" aria-label={t("Điều khiển bản đồ", "Map controls")}>
        <button type="button" onClick={() => setOverview(v => !v)} aria-pressed={overview} aria-label={t("Xem toàn cảnh hành trình", "View journey overview")} title={t("Toàn cảnh", "Overview")}><MapIcon aria-hidden="true" size={18} /></button>
        <button type="button" onClick={focusCurrent} aria-label={t("Tập trung trạm hiện tại", "Focus current checkpoint")} title={t("Về trạm hiện tại", "Current stop")}><LocateFixed aria-hidden="true" size={18} /></button>
        <span />
        <button type="button" onClick={() => changeZoom(-.1)} disabled={!overview && zoom <= .7} aria-label={t("Thu nhỏ bản đồ", "Zoom out map")}><Minus aria-hidden="true" size={18} /></button>
        <button type="button" onClick={() => changeZoom(.1)} disabled={!overview && zoom >= 1.8} aria-label={t("Phóng to bản đồ", "Zoom in map")}><Plus aria-hidden="true" size={18} /></button>
        {canFullscreen && <button type="button" onClick={async () => { try { if (document.fullscreenElement === atlas.current) await document.exitFullscreen(); else await atlas.current?.requestFullscreen(); } catch { /* Browser fullscreen can be unavailable in embedded contexts. */ } }} aria-label={fullscreen ? t("Thoát toàn màn hình", "Exit fullscreen") : t("Mở bản đồ toàn màn hình", "Open map fullscreen")} title={t("Toàn màn hình", "Fullscreen")}>{fullscreen ? <Minimize2 aria-hidden="true" size={17} /> : <Maximize2 aria-hidden="true" size={17} />}</button>}
      </div>
      <span className="journey-pan-hint">{t("Kéo để khám phá", "Drag to explore")} <b>{overview ? t("Toàn cảnh", "Overview") : `${Math.round(zoom * 100)}%`}</b></span>
    </div>
    <div className="journey-map-footer">
      <nav className="journey-map-stops" aria-label={t("Năm trạm hành trình", "Five journey stops")}>
        {checkpoints.map((cp, i) => {
          const done = completed.includes(cp.id), locked = !done && (journal || (!recognized.includes(cp.id) && cp.id !== available));
          return <button type="button" key={cp.id} className={`${done ? "is-done" : ""} ${cp.id === currentId && !journal ? "is-current" : ""}`} aria-label={`${String(i + 1).padStart(2, "0")} · ${cp.name}${locked ? ` · ${t("Chưa mở", "Locked")}` : ""}`} title={cp.name} aria-current={cp.id === currentId && !journal ? "step" : undefined} aria-disabled={locked} onClick={() => chooseStop(cp.id)}>{done ? <Check aria-hidden="true" size={16} /> : locked ? <LockKeyhole aria-hidden="true" size={14} /> : String(i + 1).padStart(2, "0")}</button>;
        })}
      </nav>
      {(journal || !available) && <span className="journey-map-finished">{journal ? t("Chọn một dấu ấn để xem lại", "Choose a discovery to revisit") : t("Hành trình đã trọn vẹn", "Journey complete")}</span>}
    </div>
  </div>;
}
