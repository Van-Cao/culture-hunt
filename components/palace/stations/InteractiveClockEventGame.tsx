import { useId, useRef, useState } from "react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { stationText } from "@/lib/palace/stations";
import type { ClockGame, StationGameProps } from "@/lib/palace/stations/types";
import { revealSheetControl, SheetSubmit } from "../SheetActions";

const compactEvents = {
  A: ["Đài phát lời kêu gọi đầu hàng", "Radio airs the surrender appeal"],
  B: ["Thông qua kế hoạch phòng thủ", "A defence plan is approved"],
  C: ["Bàn giao tòa nhà", "The building is handed over"],
  D: ["Nội các kết thúc phiên họp đầu", "The first Cabinet meeting ends"],
} as const;

export default function InteractiveClockEventGame({ config, solved, busy, initialAnswer, onComplete }: StationGameProps<ClockGame>) {
  const { locale, t } = useLanguage();
  const formId = useId();
  const events = useRef<HTMLDivElement>(null);
  const [hour, setHour] = useState(Array.isArray(initialAnswer) ? initialAnswer[0] : config.config.initialHour);
  const [event, setEvent] = useState<number | null>(Array.isArray(initialAnswer) ? initialAnswer[1] : null);
  const [angle, setAngle] = useState((Array.isArray(initialAnswer) ? initialAnswer[0] : config.config.initialHour) % 12 * 30);
  const angleRef = useRef(angle);
  const [tracking, setTracking] = useState(false);
  function moveHand(target: number) { const next = angleRef.current + ((target - angleRef.current + 540) % 360 + 360) % 360 - 180; angleRef.current = next; setAngle(next); }
  const svg = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  function chooseHour(next: number) {
    setHour(next);
    setEvent(null);
    moveHand(next % 12 * 30);
    revealSheetControl(events.current);
  }
  function rotate(clientX: number, clientY: number) {
    const rect = svg.current?.getBoundingClientRect();
    if (!rect) return;
    const angle = (Math.atan2(clientX - rect.left - rect.width / 2, -(clientY - rect.top - rect.height / 2)) * 180 / Math.PI + 360) % 360;
    const distance = (h: number) => { const d = Math.abs(angle - h % 12 * 30); return Math.min(d, 360 - d); };
    const nearest = config.config.clockHours.reduce((a, b) => distance(a) <= distance(b) ? a : b);
    moveHand(angle);
    if (nearest !== hour) { setHour(nearest); setEvent(null); }
  }
  return <form id={formId} onSubmit={e => { e.preventDefault(); if (event !== null) void onComplete([hour, event]); }}>
    <div className="station-clock-layout"><div className="station-clock-face">
      <svg ref={svg} viewBox="0 0 300 300" role="img" aria-label={`${t("Đồng hồ", "Clock")}: ${hour}:00`} onPointerDown={e => { if (busy || solved) return; e.preventDefault(); dragging.current = true; setTracking(true); e.currentTarget.setPointerCapture(e.pointerId); rotate(e.clientX, e.clientY); }} onPointerMove={e => { if (dragging.current) rotate(e.clientX, e.clientY); }} onPointerUp={e => { if (dragging.current) revealSheetControl(events.current); dragging.current = false; setTracking(false); moveHand(hour % 12 * 30); if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); }} onPointerCancel={() => { dragging.current = false; setTracking(false); moveHand(hour % 12 * 30); }}>
        <circle cx="150" cy="150" r="145" fill="#eee7d7" stroke="#a57a23" strokeWidth="2"/><circle cx="150" cy="150" r="133" fill="#faf6ec" stroke="#d3c8ad"/>
        {Array.from({ length: 60 }, (_, i) => <line key={i} x1="150" y1={i % 5 === 0 ? "23" : "26"} x2="150" y2={i % 5 === 0 ? "36" : "31"} stroke="#69715a" strokeWidth={i % 5 === 0 ? 2 : 1} transform={`rotate(${i * 6} 150 150)`}/>)}
        {Array.from({ length: 12 }, (_, i) => { const h = i + 1, a = h * Math.PI / 6; return <text key={h} x={150 + Math.sin(a) * 102} y={155 - Math.cos(a) * 102} textAnchor="middle" fill="#183a2c" fontFamily="Georgia,serif" fontSize="20">{["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][i]}</text>; })}
        {/* Decorative dial engraving; the activity title provides the date in readable text. */}
        <text x="150" y="194" textAnchor="middle" fontSize="10" letterSpacing="2" fill="#867345">30 · 04 · 1975</text>
        <path d="M147 150 L150 57 L153 150 Z" fill="#a57a23"/><g className={`station-clock-hand ${tracking ? "is-tracking" : ""}`} style={{ transform: `rotate(${angle}deg)`, transformOrigin: "150px 150px" }}><path d="M144 166 L146 89 L150 76 L154 89 L156 166 Z" fill="#183a2c"/></g><circle cx="150" cy="150" r="7" fill="#a57a23"/>
      </svg>
      <div className="station-hour-ticks" role="group" aria-label={t("Mốc giờ", "Hour")}>
        {config.config.clockHours.map(h => <button key={h} type="button" disabled={busy || solved} aria-pressed={hour === h} onClick={() => chooseHour(h)}>{h}h</button>)}
      </div>
    </div><div className="station-clock-events" ref={events} role="group" aria-label={t("Sự kiện đi kèm", "Associated event")}>
      {config.events.map((item, i) => <button type="button" key={item.id} disabled={busy || solved} className={`${event === i ? "is-selected" : ""}`} aria-pressed={event === i} aria-label={`${item.id}. ${stationText(item.description, locale)}`} onClick={() => setEvent(i)}><b>{item.id}</b><span className="station-option-full">{stationText(item.description, locale)}</span><span className="station-option-compact">{compactEvents[item.id as keyof typeof compactEvents]?.[locale === "vi" ? 0 : 1] ?? stationText(item.description, locale)}</span></button>)}
    </div></div>
    {!solved && <SheetSubmit form={formId} busy={busy} ready={event !== null} hint="">{t("Xác nhận thời khắc", "Confirm time and event")}</SheetSubmit>}
  </form>;
}
