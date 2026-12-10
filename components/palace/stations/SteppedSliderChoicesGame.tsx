import { useId, useState, type ReactNode } from "react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { stationText } from "@/lib/palace/stations";
import type { SteppedGame, StationGameProps } from "@/lib/palace/stations/types";
import { OvalTable } from "./StationVisuals";
import SmoothRange from "../SmoothRange";
import { SheetSubmit } from "../SheetActions";

export default function SteppedSliderChoicesGame({ config, solved, busy, initialAnswer, onComplete, prompt }: StationGameProps<SteppedGame> & { prompt?: ReactNode }) {
  const formId = useId();
  const { locale, t } = useLanguage();
  const [position, setPosition] = useState(typeof initialAnswer === "number" ? initialAnswer : 0);
  const [adjusted, setAdjusted] = useState(typeof initialAnswer === "number");
  function choosePosition(next: number) { setPosition(next); setAdjusted(true); }
  const step = Math.round(position);
  return <div className="station-seating-layout pf-craft-layout is-play">
    <OvalTable count={config.steps[step].value} compact hideCount={!adjusted}/>
    <form id={formId} onSubmit={e => { e.preventDefault(); void onComplete(step); }}>
      {prompt}<fieldset disabled={busy || solved}><legend>{t("Chọn số ghế và ý nghĩa", "Choose the chair count and purpose")}</legend>
      <SmoothRange label={t("Số ghế quanh bàn", "Chairs around the table")} valueText={adjusted ? stationText(config.steps[step].shortLabel, locale) : t("Chưa chọn", "Not selected")} min={0} max={config.steps.length - 1} step={1} value={position} onChange={choosePosition} disabled={busy || solved}/>
      <div className="station-step-ticks">{config.steps.map((item, i) => <button key={item.id} type="button" aria-pressed={step === i} onClick={() => choosePosition(i)}>{stationText(item.shortLabel, locale)}</button>)}</div>
      <p className="station-step-description" aria-live="polite">{adjusted ? stationText(config.steps[step].description, locale) : t("Chọn một mốc để xem cách bố trí.", "Choose a stop to inspect the arrangement.")}</p>
    </fieldset>{!solved && <SheetSubmit form={formId} busy={busy}>{t("Xác nhận", "Confirm")}</SheetSubmit>}</form>
  </div>;
}
