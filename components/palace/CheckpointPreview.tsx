"use client";

import Image from "next/image";
import { ArrowRight, BookOpen, Clock3, Info, LoaderCircle, MapPin, ScanLine, Zap } from "lucide-react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { PALACE_XP, type Checkpoint } from "@/lib/palace/checkpoints";

export default function CheckpointPreview({ checkpoint, index, completed, earned, continuing, busy, locked, onBegin, onDetails }: {
  checkpoint: Checkpoint; index: number; completed: boolean; earned: boolean;
  continuing: boolean; busy: boolean; locked: boolean;
  onBegin: () => void; onDetails: () => void;
}) {
  const { t } = useLanguage();
  return <>
    <div className="palace-quest-photo palace-image-frame">
      <Image src={checkpoint.photo} alt={checkpoint.name} fill sizes="(max-width: 900px) 100vw, 340px" loading="eager" />
      <span>{t("TRẠM", "STOP")} {String(index + 1).padStart(2, "0")} / 05</span>
    </div>
    <div className="palace-quest-copy">
      <span className="palace-overline"><MapPin aria-hidden="true" size={14} />{checkpoint.floor}</span>
      <h3>{checkpoint.name}</h3>
      <p>{checkpoint.clue}</p>
      <div className="palace-quest-reward">
        <span><Zap aria-hidden="true" size={15} />{earned ? t("XP đã ghi nhận", "XP already earned") : `+${PALACE_XP} XP`}</span>
        <span><Clock3 aria-hidden="true" size={15} />{checkpoint.questions.length} {t("nhiệm vụ", "tasks")}</span>
      </div>
      <button className="palace-button" data-spotlight="checkpoint-begin" disabled={busy || locked} onClick={onBegin}>
        {busy ? <LoaderCircle aria-hidden="true" className="spin" size={18} /> : completed ? <BookOpen aria-hidden="true" size={18} /> : <ScanLine aria-hidden="true" size={18} />}
        {completed ? t("Xem dấu ấn", "View discovery") : continuing ? t("Tiếp tục nhiệm vụ", "Continue mission") : t("Khám phá điểm này", "Explore this checkpoint")}
        <ArrowRight aria-hidden="true" size={17} />
      </button>
      <button className="palace-text-button checkpoint-details-link" onClick={onDetails} disabled={busy}>
        <Info aria-hidden="true" size={16} />{t("Tìm hiểu về trạm", "About this checkpoint")}
      </button>
    </div>
  </>;
}
