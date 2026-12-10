"use client";
import { useState, type CSSProperties } from "react";

// A single controlled value drives the number, track and thumb; snap on release.
export default function SmoothRange({ value, min, max, step, onChange, disabled, label, valueText }: {
  value: number; min: number; max: number; step: number; onChange: (value: number) => void;
  disabled?: boolean; label: string; valueText?: string;
}) {
  const [dragging, setDragging] = useState(false);
  const snap = (n: number) => Math.max(min, Math.min(max, min + Math.round((n - min) / step) * step));
  function settle(raw: number) { setDragging(false); onChange(snap(raw)); }
  const position = (value - min) / (max - min) * 100;
  return <div className={`palace-smooth-range ${dragging ? "is-dragging" : ""}`} style={{ "--range-position": `${position}%` } as CSSProperties}>
    <span className="smooth-range-track" aria-hidden="true"/><span className="smooth-range-thumb" aria-hidden="true"/>
    <input type="range" min={min} max={max} step="any" value={value} disabled={disabled} aria-label={label} aria-valuenow={value} aria-valuetext={valueText || String(Math.round(value))}
      onPointerDown={e => { setDragging(true); e.currentTarget.setPointerCapture(e.pointerId); }}
      onChange={e => onChange(Number(e.target.value))}
      onPointerUp={e => settle(Number(e.currentTarget.value))} onPointerCancel={e => settle(Number(e.currentTarget.value))} onLostPointerCapture={e => { if (dragging) settle(Number(e.currentTarget.value)); }} onBlur={e => { if (dragging) settle(Number(e.currentTarget.value)); }}
      onKeyDown={e => { const next = e.key === "Home" ? min : e.key === "End" ? max : ["ArrowRight", "ArrowUp"].includes(e.key) ? value + step : ["ArrowLeft", "ArrowDown"].includes(e.key) ? value - step : null; if (next !== null) { e.preventDefault(); onChange(snap(next)); } }}/>
  </div>;
}
