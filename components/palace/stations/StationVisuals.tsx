"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { useReducedMotion } from "framer-motion";
import { Users } from "lucide-react";
import { useLanguage } from "@/components/UI/LanguageProvider";

export function OvalTable({ count = 12, hierarchy = false, solved = false, compact = false, hideCount = false }: { count?: number; hierarchy?: boolean; solved?: boolean; compact?: boolean; hideCount?: boolean }) {
  const { t } = useLanguage();
  const colors = ["var(--drafting-seat-chair)", "var(--drafting-accent)", "var(--drafting-seat-prime-minister)", "var(--drafting-ink)"];
  return <figure className="heritage-plate oval-plate drafting-plate palace-image-frame">{!compact && <figcaption>{t("SƠ ĐỒ BÀN HỌP", "SEATING STUDY")}</figcaption>}
    <svg className="drafting-diagram" viewBox="0 0 600 350" role="img" aria-label={hideCount || (hierarchy && !solved) ? t("Sơ đồ bàn họp bầu dục", "Oval meeting table diagram") : t(`Sơ đồ minh họa bàn bầu dục, ${count} ghế`, `Illustrative oval table with ${count} seats`)}>
      <ellipse cx="300" cy="175" rx="215" ry="95" className="drafting-surface"/><ellipse cx="300" cy="175" rx="187" ry="67" className="drafting-guide"/>
      {Array.from({ length: count }, (_, i) => { const a = i / count * Math.PI * 2 - Math.PI / 2; return <g key={i} className="plan-chair" transform={`translate(${300 + Math.cos(a) * 244} ${175 + Math.sin(a) * 125}) rotate(${a * 180 / Math.PI + 90})`}><rect x="-8" y="-8" width="16" height="16" rx="2" fill={hierarchy && solved ? colors[Math.min(i, 3)] : colors[3]}/></g>; })}
      <text x="300" y="175" textAnchor="middle" fill="var(--ch-ink)" fontSize="28">{hierarchy ? t("NỘI CÁC", "CABINET") : `${hideCount ? "?" : count} ${t("ghế", "seats")}`}</text>
      {!compact && <text x="300" y="200" textAnchor="middle" fill="var(--ch-muted-ink)" fontSize="10" letterSpacing="2" aria-hidden="true">DINH ĐỘC LẬP</text>}
    </svg>
    {hierarchy && solved && <div className="plan-legend">{[t("Chủ tọa / Tổng thống", "Chair / President"), t("Phó Tổng thống", "Vice President"), t("Thủ tướng", "Prime Minister"), t("Bộ trưởng", "Ministers")].map((name, i) => <span key={name}><i style={{ background: colors[i] }}/>{name}</span>)}</div>}
  </figure>;
}

export function GuestGroups({ value }: { value: number }) {
  const { t } = useLanguage();
  return <div className="guest-study"><div className="guest-groups" aria-hidden="true">{Array.from({ length: Math.round(value / 100) }, (_, i) => <span key={i}><Users aria-hidden="true" size={27}/><small>100</small></span>)}</div><p>{t("Mỗi cụm minh họa tương ứng 100 khách.", "Each illustrated group represents 100 guests.")}</p></div>;
}

// Registered to the exact 2000 × 1277 source, as in the credited marked photo.
const microphonePoints = [[49,68.2],[39.9,59.6],[40.7,55],[42.5,52.1],[44.8,50.8],[49.5,49.5],[54.4,50.8],[56.5,52.4],[58.3,55],[58.3,59.6]];
const microphoneBeat = 130;

export function MicrophoneStudy() {
  const { t } = useLanguage();
  const reduced = useReducedMotion();
  const [count, setCount] = useState(1);
  const total = microphonePoints.length;
  const visible = reduced ? total : count;

  useEffect(() => {
    if (reduced) return;
    const timer = setInterval(() => {
      setCount(value => Math.min(value + 1, total));
    }, microphoneBeat);
    const stop = setTimeout(() => clearInterval(timer), microphoneBeat * total);
    return () => { clearInterval(timer); clearTimeout(stop); };
  }, [reduced, total]);

  return <div className="microphone-study">
    <div className="microphone-marks" aria-hidden="true">
      {microphonePoints.map(([x, y], i) => <span key={i}
        style={{ left: `${x}%`, top: `${y}%`, "--mic-delay": `${i * microphoneBeat}ms` } as CSSProperties}><b>{i + 1}</b></span>)}
    </div>
    <span className="microphone-count" aria-hidden="true">{visible} {t("micro", "mics")}</span>
    <span className="sr-only" aria-live="polite">{visible === total ? t("10 micro", "10 microphones") : ""}</span>
  </div>;
}

export function BunkerSection({ activeClue, onClue }: { activeClue?: number; onClue?: (index: number) => void } = {}) {
  const { t } = useLanguage();
  const marks = [
    { x: 17, y: 76, width: 446, height: 81, label: t("A: Các khoang dưới hầm", "A: Bunker compartments") },
    { x: 18, y: 12, width: 184, height: 53, label: t("B: Mép tường", "B: Wall detail") },
    { x: 293, y: 12, width: 169, height: 53, label: t("C: Sức chịu của khu trú ẩn", "C: Shelter resistance") },
  ];
  return <svg className="bunker-section bunker-map" viewBox="0 0 480 174"
    role={onClue ? "group" : "img"} aria-label={t("Bản vẽ mặt cắt hầm", "Bunker cross-section blueprint")}>
    <path d="M16 77H464 M23 86H456V150H23Z M241 86V150 M12 158H468" className="bunker-plan-lines"/>
    <path d="M25 143H452 M157 64L125 91 M379 64V85 M44 84V143 M435 84V143" className="bunker-map-scale"/>
    <text x="135" y="126" textAnchor="middle">{t("KHU CHỈ HUY", "COMMAND ZONE")}</text>
    <text x="338" y="126" textAnchor="middle">{t("KHU TRÚ ẨN", "SHELTER ZONE")}</text>
    <path d="M55 35H84V54H55Z M59 36l12 17 M69 36l12 17 M91 32v25m-4-25h8m-8 25h8" className="bunker-plan-lines"/>
    <text x="105" y="50">{t("THÉP 5 mm", "STEEL 5 mm")}</text>
    <path d="M332 31l8 8-2 12-7 4-11-1-1-9 7-11z M331 34l-4-13m7 8 7-4" className="bunker-plan-lines"/>
    <text x="351" y="49">≤ 2 t</text>
    {marks.map((mark, index) => <g key={mark.label} className={`bunker-callout ${activeClue === index ? "is-clued" : ""}`}
      role={onClue ? "button" : undefined} tabIndex={onClue ? 0 : undefined}
      aria-label={mark.label} aria-pressed={onClue ? activeClue === index : undefined}
      onClick={onClue && (() => onClue(index))}
      onKeyDown={onClue && (event => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onClue(index); }
      })}>
      <rect x={mark.x} y={mark.y} width={mark.width} height={mark.height} rx="4"/>
      <text x={mark.x + 8} y={mark.y + 17}>{["A","B","C"][index]}</text>
    </g>)}
  </svg>;
}
