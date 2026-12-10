import { useRef, useState, type CSSProperties } from "react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import type { HotspotGame, StationGameProps } from "@/lib/palace/stations/types";
import { stationImageSize, ZoomableStationImage } from "./SafeStationImage";
import ZoomableImage from "../ZoomableImage";
import { revealSheetControl, SheetActions } from "../SheetActions";

export default function ImageHotspotGame({ config, solved, busy, onComplete }: StationGameProps<HotspotGame>) {
  const { t } = useLanguage();
  const [quick, setQuick] = useState(false);
  const [point, setPoint] = useState<[number, number] | null>(null);
  const quickChoices = useRef<HTMLDivElement>(null);
  const firstChoice = useRef<HTMLButtonElement>(null);
  const painting = config.assets.paintingImage;
  const paintingSize = stationImageSize(painting);
  const details: Record<string, string> = {
    "van-lang-text": t("Nét chữ trên cuộn giấy", "Characters on a scroll"),
    "artist-seal": t("Dấu triện đỏ", "Red seal"),
    "frame-soldiers": t("Đoàn người cạnh khung tranh", "Figures beside the frame"),
  };

  function showQuickChoices(focus = false) {
    setQuick(true);
    requestAnimationFrame(() => {
      if (focus) firstChoice.current?.focus({ preventScroll: true });
      revealSheetControl(quickChoices.current);
    });
  }

  if (solved) return (
    <div className="station-hotspot-reveal">
      <ZoomableStationImage src={config.assets.zoomedAnswerImage} alt={config.config.revealLabel} />
      <strong>{config.config.revealLabel}</strong>
    </div>
  );
  return (
    <div>
      <div className="observation-source-frame" style={{ "--station-painting-ratio": `${paintingSize.width} / ${paintingSize.height}` } as CSSProperties}>
        <ZoomableImage
          src={painting}
          alt={t("Tranh Việt Nam Quốc Tổ — Trọng Nội", "Vietnam’s founding ancestor — Trọng Nội")}
          {...paintingSize}
          large
          marker={point}
          disabled={busy}
          onKeyboardChoice={() => showQuickChoices(true)}
          onPoint={location => { setPoint(location); void onComplete(location); }}
        />
      </div>
      <SheetActions busy={busy}>
        <button className="pf-primary" aria-expanded={quick} onClick={() => quick ? setQuick(false) : showQuickChoices()}>
          {t("Chế độ chọn nhanh", "Quick choices")}
        </button>
      </SheetActions>
      <div className={`station-hotspot-choices ${quick ? "is-visible" : ""}`} ref={quickChoices} role="group" aria-label={t("Ba chi tiết trong tranh", "Three painting details")}>
        {config.config.mobileFallbackChoices.map((choice, index) => {
          const letter = String.fromCharCode(65 + index);
          return (
            <div key={choice.id} className="hotspot-choice">
              <div className="observation-source-frame observation-thumbnail-source">
                <ZoomableImage thumbnail src={choice.cropImage} alt={`${letter}. ${details[choice.id] ?? t("Chi tiết trong tranh", "Painting detail")}`} {...stationImageSize(choice.cropImage)} />
              </div>
              <button ref={index === 0 ? firstChoice : undefined} className="hotspot-choice-answer" disabled={busy} onClick={() => void onComplete(index)}>
                {t(`Chọn ${letter}`, `Choose ${letter}`)}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
