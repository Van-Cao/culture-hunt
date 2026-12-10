import { useId, useState, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import type { CountGame, StationGameProps } from "@/lib/palace/stations/types";
import SafeStationImage, { ZoomableStationImage } from "./SafeStationImage";
import { MicrophoneStudy } from "./StationVisuals";
import { SheetSubmit } from "../SheetActions";

export default function NumberCountInputGame({ config, solved, busy, initialAnswer, onComplete, prompt }: StationGameProps<CountGame> & { prompt?: ReactNode }) {
  const formId = useId();
  const { t } = useLanguage();
  const [value, setValue] = useState(typeof initialAnswer === "string" ? initialAnswer : "");
  function increment(by: number) { setValue(String(Math.min(config.config.max, Math.max(config.config.min, (Number(value) || config.config.min) + by)))); }
  const valid = /^\d+$/.test(value) && Number(value) >= config.config.min && Number(value) <= config.config.max;
  return <div className="station-count-layout pf-craft-layout is-play">
    {solved ? <SafeStationImage className="palace-image-frame" src={config.assets.observeImage} alt={t("Vị trí 10 micro cố định", "The ten fixed microphones")}><MicrophoneStudy/></SafeStationImage> : <ZoomableStationImage compact inlineFocus={{ x: 0.49, y: 0.61, magnification: 1.9 }} src={config.assets.observeImage} alt={t("Quan sát micro trên bàn họp", "Count the microphones on the table")}/>}
    <form id={formId} onSubmit={e => { e.preventDefault(); if (valid) void onComplete(value); }}>
      {prompt}
      <fieldset disabled={busy || solved}><legend>{t("Số micro bạn đếm được", "Your microphone count")}</legend><div className="station-number-controls"><button type="button" disabled={Number(value) <= config.config.min} aria-label={t("Giảm một micro", "One fewer microphone")} onClick={() => increment(-1)}><Minus aria-hidden="true"/></button><input aria-label={t("Số micro", "Number of microphones")} inputMode="numeric" pattern="[0-9]*" maxLength={2} value={value} onChange={e => setValue(e.target.value.replace(/\D/g, ""))}/><button type="button" disabled={Number(value) >= config.config.max} aria-label={t("Tăng một micro", "One more microphone")} onClick={() => increment(1)}><Plus aria-hidden="true"/></button></div></fieldset>
      {!solved && <SheetSubmit form={formId} busy={busy} ready={valid} hint={t("Nhập số lượng hợp lệ để tiếp tục.", "Enter a valid count to continue.")}>{t("Xác nhận", "Confirm")}</SheetSubmit>}
    </form>
  </div>;
}
