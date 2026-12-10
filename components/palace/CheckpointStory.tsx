"use client";
import Image from "next/image";
import { ArrowRight, BookOpen, Check, Trophy } from "lucide-react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { getCheckpoints, type CheckpointId } from "@/lib/palace/checkpoints";
import stories from "@/content/palace/stories-v3.json";
import { learningChapters } from "@/lib/palace/learning-content";
import { isPuzzleStation, stations, stationText } from "@/lib/palace/stations";
import "./minigames.css";

export default function CheckpointStory({ checkpointId, unlocked, onContinue, onReview, reviewing = false, reward = null, summary }: {
  checkpointId: CheckpointId; unlocked: boolean; sound: boolean; onContinue: () => void;
  reviewing?: boolean;
  onReview?: () => void;
  reward?: number | null;
  summary?: { tasks: number; demo: boolean };
}) {
  const { locale, t, setLocale } = useLanguage();
  const station = isPuzzleStation(checkpointId) ? stations[checkpointId] : null;
  const paragraphs = station?.completion.storyParagraphs.map(p => stationText(p, locale));
  const story = station ? { title: stationText(station.completion.storyTitle, locale), text: paragraphs!.join("\n\n") } : stories.stories[checkpointId][locale];
  const checkpoint = getCheckpoints(locale).find(cp => cp.id === checkpointId)!;
  const chapter = learningChapters[checkpointId];
  if (!unlocked) return <div className="checkpoint-story-locked"><BookOpen aria-hidden="true" size={28} /><h2>{t("Câu chuyện đang chờ được mở", "A story waiting to be unlocked")}</h2><p>{t("Nhận diện địa điểm và hoàn thành quiz để mở câu chuyện này.", "Identify the checkpoint and complete its quiz to unlock this story.")}</p><button className="palace-button" onClick={onContinue}>{t("Quay lại hành trình", "Back to journey")}</button></div>;
  return <section className="checkpoint-story" aria-label={t("Câu chuyện checkpoint đã mở", "Unlocked checkpoint story")}>
    <div className="checkpoint-story-art palace-image-frame"><Image src={checkpoint.photo} alt={checkpoint.name} width={1000} height={750} loading="eager" /><span><Check aria-hidden="true" size={13} />{t("ĐÃ MỞ CÂU CHUYỆN", "STORY UNLOCKED")}</span><div><small>{checkpoint.floor}</small><h3>{checkpoint.name}</h3><p>{t("Một nơi đã đi qua. Một câu chuyện ở lại.", "A place discovered. A story to keep.")}</p></div></div>
    <div className="checkpoint-story-copy"><div className="minigame-topline"><span className="minigame-kicker"><BookOpen aria-hidden="true" size={14}/>{t("ĐỌC CÂU CHUYỆN", "READ THE STORY")}</span><div className="mission-language" role="group" aria-label={t("Ngôn ngữ câu chuyện", "Story language")}><button aria-pressed={locale === "vi"} onClick={() => setLocale("vi")}>VI</button><button aria-pressed={locale === "en"} onClick={() => setLocale("en")}>EN</button></div></div><h2>{story.title}</h2>
      {reward !== null && <div className="checkpoint-story-reward" role="status"><Trophy aria-hidden="true" size={18} /><span>{t("Nhiệm vụ hoàn thành · Dấu ấn đã lưu", "Mission complete · Discovery saved")}</span><strong>{reward ? `+${reward} XP` : t("XP đã nhận", "XP already earned")}</strong></div>}
      {paragraphs ? paragraphs.map((paragraph, i) => <p className="checkpoint-story-transcript" key={i}>{paragraph}</p>) : <p className="checkpoint-story-transcript">{story.text}</p>}
      {summary && <section className="learning-completion" aria-label={t("Hành trình đã hoàn thành", "Journey complete")}>
        <span><Trophy aria-hidden="true" size={18} />{t("DINH ĐỘC LẬP · HÀNH TRÌNH HOÀN THÀNH", "INDEPENDENCE PALACE · JOURNEY COMPLETE")}</span>
        <h3>{t("Năm không gian, một câu chuyện đã nối", "Five spaces, one connected story")}</h3>
        <p>5 {t("checkpoint", "checkpoints")} · {summary.tasks} {t("nhiệm vụ đã giải", "tasks completed")}{summary.demo ? t(" · Có dùng ảnh mẫu hoặc ảnh đối chiếu", " · Includes sample or reference photos") : ""}</p>
        <div>{getCheckpoints(locale).map(cp => <article key={cp.id}><Image src={cp.photo} alt="" width={180} height={120} /><strong>{cp.name}</strong><small>{learningChapters[cp.id].title[locale]}</small></article>)}</div>
      </section>}
      <div className="checkpoint-story-actions"><p className="checkpoint-story-next">{chapter.next[locale]}</p>{onReview && <button className="palace-text-button" onClick={onReview}><BookOpen aria-hidden="true" size={16} />{t("Xem lại bốn mảnh khám phá", "Revisit the four discoveries")}</button>}<button className="palace-button" onClick={onContinue}>{reviewing ? t("Trở lại dấu ấn", "Back to discoveries") : t("Tiếp tục hành trình", "Continue the journey")}<ArrowRight aria-hidden="true" size={16} /></button></div>
    </div>
  </section>;
}
