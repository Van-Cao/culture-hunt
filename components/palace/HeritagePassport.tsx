"use client";
import { BookOpen, Compass, Stamp, Check } from "lucide-react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { getCheckpoints, PALACE_XP } from "@/lib/palace/checkpoints";
import type { JourneyRun } from "@/lib/palace/types";
import "./stations/experience-polish.css";

export default function HeritagePassport({ run, onReview, onMap }: { run: JourneyRun; onReview: () => void; onMap: () => void }) {
  const { locale, t } = useLanguage();
  const checkpoints = getCheckpoints(locale);
  const completed = checkpoints.filter(cp => run.visits[cp.id]?.completedAt);
  return <section className="heritage-passport" aria-label={t("Hộ chiếu Di sản", "Heritage passport")}>
    <header><span>CULTURE HUNT / SAIGON</span><span>01 — 05</span></header>
    <div className="passport-medallion" aria-hidden="true"><Stamp aria-hidden="true" size={32}/><span>DINH ĐỘC LẬP</span><b>{t("HOÀN THÀNH", "COMPLETE")}</b></div>
    <p className="passport-eyebrow">{t("HỘ CHIẾU DI SẢN", "HERITAGE PASSPORT")}</p>
    <h2>{t("Năm dấu ấn. Một hành trình.", "Five discoveries. One journey.")}</h2>
    <p>{t("Bạn đã hoàn thành hành trình Dinh Độc Lập. Từ mặt tiền đến tầng hầm, mỗi mảnh ghép đã trở thành một câu chuyện của riêng bạn.", "You have completed the Independence Palace journey. From the façade to the bunker, every discovery is now part of your own story.")}</p>
    <div className="passport-xp"><strong>{completed.length * PALACE_XP} <small>/ {checkpoints.length * PALACE_XP} XP</small></strong><span>{t("Dấu ấn hành trình · Mỗi trạm chỉ nhận XP một lần", "Journey achievement · Each checkpoint awards XP once")}</span></div>
    <div className="passport-stamps">{completed.map((cp, i) => <article key={cp.id}><span><Check aria-hidden="true" size={15}/><b>0{i + 1}</b></span><strong>{cp.name}</strong></article>)}</div>
    <footer><button className="palace-button" onClick={onReview}><BookOpen aria-hidden="true" size={17}/>{t("Xem lại các trạm", "Revisit the checkpoints")}</button><button className="palace-text-button" onClick={onMap}><Compass aria-hidden="true" size={17}/>{t("Quay về bản đồ Sài Gòn", "Back to the Saigon map")}</button></footer>
    <small>DINH ĐỘC LẬP · {new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { day: "2-digit", month: "long", year: "numeric" }).format(new Date(run.completedAt || run.startedAt))}</small>
  </section>;
}
