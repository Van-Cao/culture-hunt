"use client";

import { useLanguage } from "@/components/UI/LanguageProvider";
import "./question-prompt.css";

export default function QuestionPrompt({ index, total, question, kicker, hint }: {
  index: number;
  total: number;
  question: string;
  kicker?: string;
  hint?: string;
}) {
  const { t } = useLanguage();
  const defaultKicker = t("Phiếu câu hỏi", "Question card");

  return <div key={question} className="question-prompt">
    <span className={kicker ? "question-prompt-kicker is-desktop" : "question-prompt-kicker"}>
      {kicker ?? defaultKicker}
    </span>
    {kicker && <span className="question-prompt-kicker is-mobile">{defaultKicker}</span>}
    <span className="sr-only">{t(`Câu hỏi ${index} trên ${total}`, `Question ${index} of ${total}`)}</span>
    <h3 aria-live="polite">{question}</h3>
    {hint && <p>{hint}</p>}
    <span className="question-prompt-stamp" aria-hidden="true">
      <span>{t("CÂU", "NO.")}</span>
      <b>{String(index).padStart(2, "0")}</b>
    </span>
  </div>;
}
