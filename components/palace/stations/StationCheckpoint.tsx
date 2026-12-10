"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, Trophy } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { stations, stationText, localizedStation, stationBankVersion, STATION_VERSION } from "@/lib/palace/stations";
import type { StationCheckpointId } from "@/lib/palace/stations/types";
import type { QuestionAnswer } from "@/lib/palace/question-types";
import type { Visit } from "@/lib/palace/types";
import QuestionPrompt from "../QuestionPrompt";
import PuzzleTile from "../facade/PuzzleTile";
import FacadeRevealIntro from "../facade/FacadeRevealIntro";
import SafeStationImage from "./SafeStationImage";
import { SheetActions, SheetActionTarget, SheetTaskProgress } from "../SheetActions";
import { hasSeenSheetIntro, rememberSheetIntro, SheetFeedback, SheetSkeleton, SheetSparkle, useSheetNavigation } from "../SheetMotion";
import ChoiceWithVisualGame from "./ChoiceWithVisualGame";
import RulerSliderGame from "./RulerSliderGame";
import RebusWordInputGame from "./RebusWordInputGame";
import ImageHotspotGame from "./ImageHotspotGame";
import NumberCountInputGame from "./NumberCountInputGame";
import SteppedSliderChoicesGame from "./SteppedSliderChoicesGame";
import InteractiveClockEventGame from "./InteractiveClockEventGame";
import "../facade/palace-front.css";
import "../facade/craft.css";
import "../facade/piece-one.css";
import "./stations.css";
import "./terminal.css";
import "./experience-polish.css";
import { stationCopy } from "./station-copy";
import StationDiscovery from "./StationDiscovery";
import { SlidingPuzzleGame, TimingPointerStopGame, OrderedCardFlipGame, AircraftJigsawQuizGame, BlueprintPasscodeGame, TunnelMeasureGame, MorseVisualDecodeGame, PhotoVerifyWithDemoGame } from "./TerminalGames";

export default function StationCheckpoint({ checkpointId, runId, visit, busy, reward, onAnswer, onStory, onContinue }: {
  checkpointId: StationCheckpointId; runId: string; visit?: Visit; busy: boolean; reward: number | null;
  onAnswer: (answer: QuestionAnswer, questionId: string) => Promise<boolean | null>;
  onStory: () => void; onContinue: () => void;
}) {
  const { locale, t, setLocale } = useLanguage();
  const station = useMemo(() => localizedStation(stations[checkpointId], locale), [checkpointId, locale]);
  const reception = checkpointId === "reception";
  const cabinet = checkpointId === "cabinet";
  const crafted = reception || cabinet;
  const reduced = useReducedMotion();
  const [actionSlot, setActionSlot] = useState<HTMLElement | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [revealed, setRevealed] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [introSeen, setIntroSeen] = useState(true);
  const [flipping, setFlipping] = useState<number | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const [phase, setPhase] = useState<"locate" | "turn" | null>(null);
  const [feedback, setFeedback] = useState<{ task: number; correct: boolean } | null>(null);
  const [failed, setFailed] = useState(false);
  const [storageWarning, setStorageWarning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const lastActive = useRef<number | null>(null);
  const key = `culture-hunt:${STATION_VERSION}:${runId}:${checkpointId}`;
  const historical = Boolean(visit?.completedAt && visit.quiz[0]?.bankVersion !== stationBankVersion(checkpointId));
  const passed = new Set(historical ? station.minigames.map(g => g.id) : visit?.attempts.filter(a => a.correct).map(a => a.questionId));
  const open = historical ? station.minigames.map(g => g.id) : revealed.filter(id => passed.has(id));
  const complete = open.length === 4 && station.minigames.every(g => passed.has(g.id));
  const whole = complete && flipping === null;
  const showIntro = ready && !introSeen && open.length === 0;
  useEffect(() => {
    if (showIntro) rememberSheetIntro(runId, checkpointId);
  }, [runId, checkpointId, showIntro]);
  function finishIntro() { rememberSheetIntro(runId, checkpointId); setIntroSeen(true); }
  const game = active === null ? null : station.minigames[active];
  const solved = Boolean(game && passed.has(game.id) && !((crafted || game.type === "blueprint_passcode_input") && submitting));
  const knowledge = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!solved) return;
    if (crafted || game?.type === "ordered_card_flip") scroll.current?.scrollTo({ top: 0, behavior: "instant" });
    else knowledge.current?.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "nearest" });
  }, [solved, reduced, crafted, game?.type]);
  function selectTask(next: number | null) {
    setCelebrating(false);
    setFeedback(null);
    setFailed(false);
    if (showIntro) finishIntro();
    setActive(next);
  }
  const navigate = useSheetNavigation(scroll, active, selectTask);
  const copy = active === null ? null : stationCopy[checkpointId][active];
  const lang = locale === "vi" ? 0 : 1;
  const renderPrompt = (question: string) => active !== null && !solved ? <QuestionPrompt
    index={active + 1}
    total={station.minigames.length}
    question={question}
    kicker={`${t("Phiếu câu hỏi", "Question card")} · ${stationText(station.title, locale)}`}
  /> : null;
  const prompt = copy ? renderPrompt(copy.prompt[lang]) : null;
  const embeddedPrompt = game && (
    game.type === "aircraft_jigsaw_quiz" || game.type === "blueprint_passcode_input" ||
    (reception && ["choice_with_visual", "ruler_slider", "rebus_word_input"].includes(game.type)) ||
    (cabinet && game.type !== "interactive_clock_event")
  );
  const wrongAttempts = visit?.attempts.filter(a => a.questionId === game?.id && !a.correct).length || 0;
  useEffect(() => {
    let saved: string[] = [], warning = false;
    try { const raw: unknown = JSON.parse(localStorage.getItem(key) || "[]"); if (Array.isArray(raw)) saved = raw.filter((id): id is string => typeof id === "string" && station.minigames.some(g => g.id === id)); }
    catch { warning = true; }
    const seen = hasSeenSheetIntro(runId, checkpointId);
    queueMicrotask(() => { setRevealed(saved); setReady(true); setIntroSeen(seen); setStorageWarning(warning); });
  }, [key, station, checkpointId, runId]);
  function persist(next: string[]) {
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { setStorageWarning(true); }
    setRevealed(next);
  }
  useEffect(() => {
    if (flipping === null) return;
    const finish = setTimeout(() => { setFlipping(null); setPhase(null); }, reduced ? 0 : 240);
    return () => clearTimeout(finish);
  }, [flipping, reduced]);
  useEffect(() => {
    scroll.current?.scrollTo({ top: 0, behavior: "instant" });
    if (active !== null) { heading.current?.focus({ preventScroll: true }); lastActive.current = active; }
    else if (lastActive.current !== null) buttons.current[lastActive.current]?.focus({ preventScroll: true });
  }, [active]);
  async function submit(answer: QuestionAnswer, accepted?: () => Promise<void>) {
    if (!game || busy || inFlight.current || solved) return null;
    inFlight.current = true; setSubmitting(true); setFailed(false); setFeedback(null);
    try { const ok = await onAnswer(answer, game.id); setFailed(ok === null); if (ok && accepted) await accepted(); if (ok !== null && active !== null) setFeedback({ task: active, correct: ok }); if (ok && crafted) await new Promise<void>(resolve => setTimeout(resolve, 600)); return ok; }
    finally { inFlight.current = false; setSubmitting(false); }
  }
  function flip() {
    if (!game || !solved || active === null) return;
    // Write synchronously before animation: reloading mid-flip cannot lose it.
    persist([...new Set([...revealed, game.id])]);
    setCelebrating(open.length === station.minigames.length - 1);
    setFlipping(active); setPhase("turn"); setFeedback(null); setActive(null);
  }
  const common = { solved, busy: busy || submitting, wrongAttempts, onComplete: submit,
    initialAnswer: visit?.attempts.find(attempt => attempt.correct && attempt.questionId === game?.id)?.answer };
  const completedStamp = complete && flipping === null && <div className="pf-completion-overlay" role="status"><Trophy aria-hidden="true" size={18}/><strong>{t("HOÀN THÀNH TRẠM", "CHECKPOINT COMPLETE")}</strong><span>{reward ? `+${reward} XP` : t("150 XP · Đã ghi nhận một lần", "150 XP · Recorded once")}</span>{reward !== null && <SheetSparkle />}</div>;
  const backLabel = t("Về bảng mảnh ghép", "Back to the reveal board");
  return <SheetActionTarget value={actionSlot}><section className={`palace-front pf-redesign pf-high-craft station-checkpoint ${checkpointId === "reception" ? "station-reception" : "station-cabinet"} station-${checkpointId} ${active === null ? "is-board" : "is-game"}${crafted && active !== null ? solved ? " is-result" : " is-playing" : ""}${crafted && submitting && feedback?.correct ? " is-transitioning" : ""}`} aria-label={stationText(station.title, locale)}>
    <header className="pf-header">{crafted && active !== null && <button className="pf-compact-back pf-text-button" aria-label={backLabel} disabled={busy || submitting} onClick={() => navigate(null)}><ArrowLeft aria-hidden="true" size={19}/></button>}<span className="pf-chapter">0{station.stationOrder}</span><div><small>CULTURE HUNT</small><strong>{stationText(station.title, locale)}</strong></div><div className="pf-language" role="group" aria-label={t("Ngôn ngữ", "Language")}><button aria-pressed={locale === "vi"} onClick={() => setLocale("vi")}>VI</button><button aria-pressed={locale === "en"} onClick={() => setLocale("en")}>EN</button></div></header>
    <SheetTaskProgress labels={station.minigames.map(game => stationText(game.pieceLabel.replace(/^\d+\.\s*/, ""), locale))} active={active} complete={station.minigames.map(game => open.includes(game.id))} disabled={!ready || busy || submitting} onSelect={navigate} />
    {active !== null && game && <div className="pf-game-title"><button className="pf-text-button" aria-label={backLabel} disabled={busy || submitting} onClick={() => navigate(null)}><ArrowLeft aria-hidden="true" size={19}/></button><h2 ref={heading} tabIndex={-1}>{stationText(game.pieceLabel, locale)}</h2><span>0{active + 1} / 04</span></div>}
    <div className="pf-scroll-region" ref={scroll} tabIndex={0} role="region" aria-label={t("Nội dung minigame", "Minigame content")}>
      {!ready ? <div role="status" className="sheet-opening"><span>{t("Đang mở…", "Opening…")}</span><SheetSkeleton /></div> : active === null ? <div className="pf-board-layout">
        <div className="pf-board-copy"><p className="pf-kicker">{t("NHẬT KÝ DI SẢN", "HERITAGE JOURNAL")}</p><h2>{complete ? t("Một không gian. Bốn điều đã biết.", "One room. Four discoveries.") : t("Bốn mảnh. Một câu chuyện.", "Four pieces. One story.")}</h2><p>{complete ? t("Chạm vào mảnh ảnh để xem lại thẻ kiến thức.", "Tap a piece to revisit its discovery card.") : t("Chọn bất kỳ mảnh ghép nào. Quan sát, giải mã và mở dần bức ảnh.", "Choose any piece. Observe, solve and uncover the photograph.")}</p>
          <ol className="pf-piece-list">{station.minigames.map((g, i) => <li key={g.id}><button disabled={busy} onClick={() => navigate(i)}><span>0{i + 1}</span><span>{stationText(g.pieceLabel.replace(/^\d+\.\s*/, ""), locale)}</span>{passed.has(g.id) ? <Check aria-hidden="true" size={15}/> : <ArrowRight aria-hidden="true" size={15}/>}</button></li>)}</ol><p className="pf-save-note">{t("Mỗi khám phá được lưu. Bạn có thể quay lại bất cứ lúc nào.", "Every discovery is saved. Return whenever you like.")}</p>
        </div>
        <div className="pf-board-art"><div className={`pf-board station-board palace-image-frame ${showIntro ? "is-separating" : ""} ${whole ? "is-complete is-whole" : ""}`}><SafeStationImage src={station.completion.panoramaImage} alt={stationText(station.title, locale)} sizes="(max-width:1023px) 92vw, 650px"/><div className="pf-tiles">{station.minigames.map((g, i) => <PuzzleTile key={g.id} ref={el => { buttons.current[i] = el; }} image={station.completion.panoramaImage} index={i} topic={stationText(g.pieceLabel.replace(/^\d+\.\s*/, ""), locale)} open={open.includes(g.id) && flipping !== i} phase={flipping === i ? phase : null} disabled={busy} label={`${stationText(g.pieceLabel, locale)} — ${open.includes(g.id) ? t("Đã mở", "Revealed") : t("Khám phá", "Discover")}`} onClick={() => navigate(i)}/>)}</div>{showIntro && <FacadeRevealIntro image={station.completion.panoramaImage} onComplete={finishIntro}/>}{whole && celebrating && <span className="pf-flip-shimmer" aria-hidden="true"/>}{completedStamp}</div>
          {showIntro && <button className="pf-text-button station-skip-intro" onClick={finishIntro}>{t("Bỏ qua hiệu ứng", "Skip animation")}</button>}
        </div>
      </div> : game && <div key={crafted && solved ? "result" : "game"} className={`pf-game-view station-game-${game.type} ${solved ? "is-solved" : ""}`}>{!embeddedPrompt && prompt}
        {!historical && !solved && <>{game.type === "sliding_puzzle" && <SlidingPuzzleGame key={game.id} config={game} {...common}/>}
{game.type === "timing_pointer_stop" && <TimingPointerStopGame key={game.id} config={game} {...common}/>}
{game.type === "ordered_card_flip" && <OrderedCardFlipGame key={game.id} config={game} {...common}/>}
{game.type === "aircraft_jigsaw_quiz" && <AircraftJigsawQuizGame key={game.id} config={game} prompt={prompt} renderQuestion={renderPrompt} {...common}/>}
{game.type === "blueprint_passcode_input" && <BlueprintPasscodeGame key={game.id} config={game} prompt={prompt} {...common}/>}
{game.type === "morse_visual_decode" && <MorseVisualDecodeGame key={game.id} config={game} {...common}/>}
{game.type === "photo_verify_with_demo" && <PhotoVerifyWithDemoGame key={game.id} config={game} runId={runId} {...common}/>}{game.type === "choice_with_visual" && <ChoiceWithVisualGame key={game.id} config={game} prompt={embeddedPrompt ? prompt : null} {...common}/>}
        {game.type === "ruler_slider" && (checkpointId === "bunker"
          ? <TunnelMeasureGame key={game.id} config={game} {...common}/>
          : <RulerSliderGame key={game.id} config={game} visual={reception ? station.completion.panoramaImage : undefined} prompt={embeddedPrompt ? prompt : null} {...common}/>)}
        {game.type === "rebus_word_input" && <RebusWordInputGame key={game.id} config={game} prompt={embeddedPrompt ? prompt : null} {...common}/>}
        {game.type === "image_hotspot" && <ImageHotspotGame key={game.id} config={game} {...common}/>}
        {game.type === "number_count_input" && <NumberCountInputGame key={game.id} config={game} prompt={embeddedPrompt ? prompt : null} {...common}/>}
        {game.type === "stepped_slider_choices" && <SteppedSliderChoicesGame key={game.id} config={game} prompt={embeddedPrompt ? prompt : null} {...common}/>}
        {game.type === "interactive_clock_event" && <InteractiveClockEventGame key={game.id} config={game} {...common}/>}</>}
        {failed && <p className="pf-hint" role="alert">{t("Chưa lưu được câu trả lời. Hãy thử lại.", "Could not save your answer. Please retry.")}</p>}
        {solved && <div className="station-result"><StationDiscovery game={game} answer={common.initialAnswer}/><article ref={knowledge} className="pf-knowledge station-knowledge" role="status"><small>{t("THẺ KIẾN THỨC", "DISCOVERY CARD")}</small><h3>{stationText(game.knowledgeCard.title, locale)}</h3><p>{stationText(game.knowledgeCard.body, locale)}</p><SheetActions><button className="pf-primary" onClick={open.includes(game.id) ? () => navigate(null) : flip}>{open.includes(game.id) ? t("Về bảng ghép", "Back to board") : t("Lật mảnh", "Reveal piece")}<ArrowRight aria-hidden="true" size={17}/></button></SheetActions></article></div>}
      </div>}
    </div>

    {(!crafted || !solved) && feedback && feedback.task === active && (game?.type !== "blueprint_passcode_input" || feedback.correct) && <SheetFeedback correct={feedback.correct} detail={!feedback.correct && game ? reception && game.type === "choice_with_visual" ? t("Quan sát khu vực cầu thang giữa sảnh.", "Look closely at the stairs in the main hall.") : stationText((wrongAttempts === 1 && game.onWrong.firstWrongHint) || game.onWrong.message || game.onWrong.defaultMessage || "", locale) : undefined} onDismiss={feedback.correct ? undefined : () => setFeedback(null)} />}
    <footer ref={setActionSlot} className="sheet-action-footer" />
    {complete && active === null && flipping === null && <footer className="pf-finish-actions"><button className="pf-primary" onClick={onStory}><BookOpen aria-hidden="true" size={18}/>{t("Đọc câu chuyện", "Read the story")}</button><button className="pf-text-button" onClick={onContinue}>{t("Tiếp tục", "Continue")}<ArrowRight aria-hidden="true" size={17}/></button></footer>}
    {storageWarning && <small className="pf-save-warning">{t("Đáp án đã lưu trên máy chủ; trình duyệt chưa lưu được thao tác lật. Mở lại thẻ để lật mảnh.", "Answers are server-saved; browser reveal storage is unavailable. Reopen a solved card to reveal it.")}</small>}
  </section></SheetActionTarget>;
}
