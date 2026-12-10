import { useId, useState, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import type { RulerGame, StationGameProps } from "@/lib/palace/stations/types";
import SmoothRange from "../SmoothRange";
import { SheetSubmit } from "../SheetActions";
import GameFeedback from "./GameFeedback";
import { ZoomableStationImage } from "./SafeStationImage";
import { GuestGroups } from "./StationVisuals";

export default function RulerSliderGame({ config, solved, busy, wrongAttempts, initialAnswer, onComplete, visual, prompt }: StationGameProps<RulerGame> & { visual?: string; prompt?: ReactNode }) {
  const formId = useId();
  const { t } = useLanguage();
  const c = config.config;
  const [value, setValue] = useState(typeof initialAnswer === "string" ? Number(initialAnswer) : c.initialValue);
  const values = Array.from({ length: (c.max - c.min) / c.step + 1 }, (_, i) => c.min + i * c.step);
  const snap = (n: number) => Math.max(c.min, Math.min(c.max, c.min + Math.round((n - c.min) / c.step) * c.step));
  return <div className={visual ? "station-capacity-layout pf-craft-layout is-play" : ""}>{visual && <figure className="station-capacity-visual"><ZoomableStationImage large compact src={visual} alt={t("Không gian Phòng Khánh Tiết", "The Reception Hall interior")}/><figcaption>{t("Một căn phòng. Những cuộc gặp đông người.", "One room. A gathering place.")}</figcaption><GuestGroups value={value}/><p>{t("Quan sát độ rộng của sảnh và cách bố trí ghế trước khi đưa ra ước lượng.", "Observe the hall and its seating before making your estimate.")}</p></figure>}<form id={formId} className="station-ruler" onSubmit={e => { e.preventDefault(); void onComplete(String(snap(value))); }}>
    {prompt}
    <output aria-live="polite">{Math.round(value)}<small>{t(c.unit, "guests")}</small></output>
    <fieldset disabled={busy || solved}><legend className="sr-only">{t("Sức chứa", "Capacity")}</legend><div className="station-number-controls"><button type="button" disabled={value <= c.min} aria-label={t("Giảm 100 khách", "100 fewer guests")} onClick={() => setValue(v => Math.max(c.min, snap(v) - c.step))}><Minus aria-hidden="true"/></button><SmoothRange label={t("Số khách", "Number of guests")} min={c.min} max={c.max} step={c.step} value={value} onChange={setValue} disabled={busy || solved}/><button type="button" disabled={value >= c.max} aria-label={t("Tăng 100 khách", "100 more guests")} onClick={() => setValue(v => Math.min(c.max, snap(v) + c.step))}><Plus aria-hidden="true"/></button></div>
    <div className="station-ruler-ticks">{values.map(v => <button type="button" key={v} style={{ left: `${(v-c.min)/(c.max-c.min)*100}%` }} aria-pressed={value === v} onClick={() => setValue(v)}>{v}</button>)}</div></fieldset>
    {!solved && <>{!visual && <GameFeedback config={config} wrongAttempts={wrongAttempts}/>}<SheetSubmit form={formId} busy={busy}>{t("Xác nhận", "Confirm")}</SheetSubmit></>}
  </form></div>;
}
