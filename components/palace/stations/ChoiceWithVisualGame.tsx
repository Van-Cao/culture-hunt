import { useState, type ReactNode } from "react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { stationText } from "@/lib/palace/stations";
import type { ChoiceGame, StationGameProps } from "@/lib/palace/stations/types";
import { SheetActions } from "../SheetActions";
import { OvalTable } from "./StationVisuals";
import SafeStationImage from "./SafeStationImage";

export function ReceptionHallVisual({ assets, solved = false, wrongAttempts = 0 }: {
  assets: ChoiceGame["assets"];
  solved?: boolean;
  wrongAttempts?: number;
}) {
  const { t } = useLanguage();
  const sizes = "(max-width:1023px) 92vw, 560px";
  return <figure className="station-hall-visual palace-image-frame">
    <SafeStationImage src={assets.initialImage} sizes={sizes}
      alt={solved ? "" : t("Sảnh chính với cầu thang thảm đỏ và cửa hai bên", "Main hall with red-carpeted stairs and doors on both sides")}/>
    {solved && assets.successImage && <>
      <SafeStationImage className="station-hall-answer" src={assets.successImage} sizes={sizes}
        alt={t("Mũi tên chỉ lối vào Phòng Khánh Tiết sau cầu thang", "Arrow pointing to the Reception Hall behind the stairs")}/>
      <figcaption>{t("Phòng Khánh Tiết", "Reception Hall")} ↑</figcaption>
    </>}
    {!solved && wrongAttempts > 0 && <span key={wrongAttempts} className="station-stair-highlight" aria-hidden="true"/>}
  </figure>;
}

const compactCabinetOptions = {
  A: ["Thứ bậc, vai trò và cách điều phối", "Rank, roles and coordination"],
  B: ["Chiều cao và cân nặng", "Height and weight"],
  C: ["Tên các bộ theo bảng chữ cái", "Ministry names in A–Z order"],
  D: ["Số năm làm việc tại tòa nhà", "Years worked in the building"],
} as const;

export default function ChoiceWithVisualGame({ config, solved, busy, wrongAttempts, initialAnswer, onComplete, prompt }: StationGameProps<ChoiceGame> & { prompt?: ReactNode }) {
  const { locale, t } = useLanguage();
  const [selected, setSelected] = useState<number | null>(typeof initialAnswer === "number" ? initialAnswer : null);
  const reception = config.id.startsWith("pkt-");
  const options = <div className="station-options" role="group" aria-label={stationText(config.question, locale)}>
    {config.options.map((option, i) => <button key={option.id} className={selected === i ? "is-selected" : ""} aria-pressed={selected === i} aria-label={`${option.id}. ${stationText(option.label, locale)}`} disabled={busy || solved} onClick={() => { setSelected(i); if (reception) void onComplete(i); }}>
      <b>{option.id}</b><span className={reception ? undefined : "station-option-full"}>{stationText(option.label, locale)}</span>
      {!reception && <span className="station-option-compact">{compactCabinetOptions[option.id as keyof typeof compactCabinetOptions]?.[locale === "vi" ? 0 : 1] ?? stationText(option.label, locale)}</span>}
    </button>)}
  </div>;
  return <div className={reception ? "station-position-layout pf-craft-layout is-play" : "station-choice-layout pf-craft-layout is-play"}>
    {reception ? <ReceptionHallVisual assets={config.assets} solved={solved} wrongAttempts={wrongAttempts}/> : <OvalTable hierarchy solved={solved} compact/>}
    <div>
      {prompt}
      {options}
      {!reception && !solved && <SheetActions busy={busy}>
        <button className="pf-primary" disabled={busy || selected === null} onClick={() => { if (selected !== null) void onComplete(selected); }}>{t("Xác nhận", "Confirm")}</button>
      </SheetActions>}
    </div>
  </div>;
}
