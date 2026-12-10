import { Fragment, useId, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { normalizeStationWord, stationText } from "@/lib/palace/stations";
import type { RebusGame, StationGameProps } from "@/lib/palace/stations/types";
import SafeStationImage, { ZoomableStationImage } from "./SafeStationImage";
import { SheetSubmit } from "../SheetActions";
import GameFeedback from "./GameFeedback";

export default function RebusWordInputGame({ config, solved, busy, wrongAttempts, initialAnswer, onComplete, prompt }: StationGameProps<RebusGame> & { prompt?: ReactNode }) {
  const formId = useId();
  const { locale, t } = useLanguage();
  // The picture clues are a Vietnamese pun (đèn + chùm), so English players spell the English name instead.
  const wordLengths = locale === "en" && config.config.wordLengthsEn ? config.config.wordLengthsEn : config.config.wordLengths;
  const count = wordLengths.reduce((n, length) => n + length, 0);
  const [letters, setLetters] = useState<string[]>(() => {
    const saved = typeof initialAnswer === "string" ? normalizeStationWord(initialAnswer).replace(/\s/g, "") : "";
    return Array.from({ length: count }, (_, i) => saved[i] || "");
  });
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const composing = useRef<number | null>(null);
  function fill(index: number, text: string) {
    const normalized = normalizeStationWord(text).replace(/[^A-Z]/g, "");
    setLetters(previous => { const next = [...previous]; if (!normalized) next[index] = ""; else [...normalized].slice(0, count - index).forEach((letter, i) => { next[index + i] = letter; }); return next; });
    if (normalized) inputs.current[Math.min(count - 1, index + normalized.length)]?.focus();
  }
  return <div>
    <div className="station-rebus-clues">{config.assets.clueImages.map((clue, i) => <Fragment key={clue.src}>{i > 0 && <b aria-hidden="true">+</b>}<figure><SafeStationImage frame="thumbnail" className="rebus-clue-image" src={clue.src} alt={stationText(clue.alt, locale)}/></figure></Fragment>)}</div>
    {prompt}
    <form id={formId} onSubmit={e => { e.preventDefault(); let start = 0; const answer = wordLengths.map(length => { const word = letters.slice(start, start + length).join(""); start += length; return word; }).join(" "); void onComplete(answer); }}>
      <fieldset disabled={busy || solved}><legend>{t("Nhập tên hiện vật", "Enter the object’s name")}</legend><div className="station-letter-groups">{wordLengths.map((length, group) => { const start = wordLengths.slice(0, group).reduce((sum, n) => sum + n, 0); return <div key={group}>{Array.from({ length }, (_, i) => { const index = start + i; return <input key={index} ref={el => { inputs.current[index] = el; }} aria-label={`${t("Chữ", "Letter")} ${index + 1}`} value={letters[index] ?? ""} autoComplete="off" autoCapitalize="characters" spellCheck={false} onCompositionStart={() => { composing.current = index; }} onCompositionEnd={e => { composing.current = null; fill(index, e.currentTarget.value); }} onChange={e => { if (composing.current === index) { const value = e.target.value; setLetters(old => old.map((letter, i) => i === index ? value : letter)); } else fill(index, e.target.value); }} onFocus={e => e.target.select()} onPaste={e => { e.preventDefault(); fill(index, e.clipboardData.getData("text")); }} onKeyDown={e => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === "Backspace" && !letters[index] && index > 0) { e.preventDefault(); setLetters(old => old.map((letter, i) => i === index - 1 ? "" : letter)); inputs.current[index - 1]?.focus(); }
        if (e.key === "ArrowLeft" && index > 0) { e.preventDefault(); inputs.current[index - 1]?.focus(); }
        if (e.key === "ArrowRight" && index < count - 1) { e.preventDefault(); inputs.current[index + 1]?.focus(); }
      }}/>; })}</div>; })}</div></fieldset>
      {!solved && <>{!prompt && <GameFeedback config={config} wrongAttempts={wrongAttempts}/>}<SheetSubmit form={formId} busy={busy} ready={Array.from({ length: count }, (_, i) => letters[i]).every(Boolean)} hint={t("Điền hết các ô chữ để tiếp tục.", "Fill all the letter boxes to continue.")}>{t("Xác nhận", "Confirm")}</SheetSubmit></>}
    </form>
    {solved && <ZoomableStationImage src={config.assets.revealImage} alt={stationText(config.knowledgeCard.title, locale)}/>}
  </div>;
}
