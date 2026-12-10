"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import PuzzleTile from "./facade/PuzzleTile";
import Image from "next/image";
import { ArrowLeft, ArrowRight, BookOpen, Check, Trophy } from "lucide-react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { facadeAssets, facadeQuestions, FACADE_VERSION } from "@/lib/palace/facade-content";
import type { QuestionAnswer } from "@/lib/palace/question-types";
import type { Visit } from "@/lib/palace/types";
import { SheetActions, SheetActionTarget, SheetTaskProgress } from "./SheetActions";
import { hasSeenSheetIntro, rememberSheetIntro, SheetFeedback, SheetSkeleton, SheetSparkle, useSheetNavigation } from "./SheetMotion";
import ShadowmaticHanziGame from "./facade/ShadowmaticHanziGame";
import BambooLouverScaleGame from "./facade/BambooLouverScaleGame";
import HistoryTimelineSliderGame from "./facade/HistoryTimelineSliderGame";
import NewspaperFillGame from "./facade/NewspaperFillGame";
import DiscoveryNote from "./facade/DiscoveryNote";
import FacadeRevealIntro from "./facade/FacadeRevealIntro";
import { freshDraft, restoreDraft, type FacadeDraft } from "./facade/shared";
import "./facade/palace-front.css";
import "./facade/craft.css";
import "./facade/piece-one.css";

export default function PalaceFrontCheckpoint({ runId, visit, busy, onAnswer, onStory, onContinue, reward }: {
  runId: string; visit?: Visit; busy: boolean; reward: number | null;
  onAnswer: (answer: QuestionAnswer, questionId: string) => Promise<boolean | null>;
  onStory: () => void; onContinue: () => void;
}) {
  const { t, locale, setLocale } = useLanguage();
  const [draft, setDraft] = useState<FacadeDraft>(freshDraft);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [actionSlot, setActionSlot] = useState<HTMLElement | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [flippingPieceId, setFlippingPieceId] = useState<number | null>(null);
  const [flipPhase,setFlipPhase]=useState<"locate"|"turn"|null>(null);
  const reducedMotion=useReducedMotion();
  const flipping=flippingPieceId!==null;
  const [feedback, setFeedback] = useState<{ task: number; correct: boolean } | null>(null);
  const [checking, setChecking] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [failed, setFailed] = useState(false);
  const [storageWarning, setStorageWarning] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const scrollRegion = useRef<HTMLDivElement>(null);
  const pieceButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const lastActive = useRef<number | null>(null);
  const inFlight = useRef(false);
  const key = `culture-hunt:${FACADE_VERSION}:${runId}:facade`;
  const ready = loadedKey === key;
  const historical = Boolean(visit?.completedAt && visit.quiz[0]?.bankVersion !== FACADE_VERSION);
  const passed = new Set(historical ? facadeQuestions.map(q => q.id) : visit?.attempts.filter(a => a.correct).map(a => a.questionId));
  const revealed = historical ? facadeQuestions.map(q => q.id) : draft.revealed.filter(id => passed.has(id));
  const complete = facadeQuestions.every(q => passed.has(q.id) && revealed.includes(q.id));
  const q = active === null ? null : facadeQuestions[active];
  const solved = Boolean(q && passed.has(q.id) && !checking);
  const isBusy = busy || checking;
  const whole = complete && !flipping;
  const showIntro = ready && !draft.introSeen && revealed.length === 0;
  useEffect(() => {
    let saved = freshDraft(); let warning = false;
    try { saved = restoreDraft(localStorage.getItem(key)); saved.introSeen = hasSeenSheetIntro(runId, "facade"); } catch { warning = true; }
    queueMicrotask(() => { setDraft(saved); setLoadedKey(key); setStorageWarning(warning); });
  }, [key, runId]);
  useEffect(() => {
    if (showIntro) rememberSheetIntro(runId, "facade");
  }, [runId, showIntro]);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(key, JSON.stringify(draft)); } catch { queueMicrotask(() => setStorageWarning(true)); }
  }, [draft, key, ready]);
  useEffect(() => {
    if(flippingPieceId===null)return;
    const finish = setTimeout(() => { setFlippingPieceId(null); setFlipPhase(null); }, reducedMotion ? 0 : 240);
    return () => clearTimeout(finish);
  },[flippingPieceId,reducedMotion]);
  useEffect(() => {
    if (active !== null) {
      scrollRegion.current?.scrollTo({ top: 0, behavior: "instant" });
      heading.current?.focus({ preventScroll: true }); lastActive.current = active;
    } else if (lastActive.current !== null) {
      pieceButtons.current[lastActive.current]?.focus({ preventScroll: true });
      pieceButtons.current[lastActive.current]?.scrollIntoView({ block: "nearest" });
    }
  }, [active, solved]);
  function selectTask(next: number | null) {
    setCelebrating(false);
    setFeedback(null);
    setFailed(false);
    if (showIntro) finishIntro();
    setActive(next);
  }
  const navigate = useSheetNavigation(scrollRegion, active, selectTask);
  function finishIntro() { rememberSheetIntro(runId, "facade"); update({ introSeen: true }); }
  function update(patch: Partial<FacadeDraft>) { setDraft(d => ({ ...d, ...patch })); }
  const submit = useCallback(async (answer: QuestionAnswer) => {
    if (active === null || busy || inFlight.current) return null;
    inFlight.current = true; setChecking(true); setFailed(false); setFeedback(null);
    try { const ok = await onAnswer(answer, facadeQuestions[active].id); setFailed(ok === null); if (ok !== null && active !== null) setFeedback({ task: active, correct: ok }); if (ok) await new Promise<void>(resolve => setTimeout(resolve, 600)); return ok; }
    finally { inFlight.current = false; setChecking(false); }
  }, [active, busy, onAnswer]);
  function flip() {
    if (!q || !solved) return;
    if(active===null)return;
    update({ revealed: [...new Set([...draft.revealed, q.id])] });
    setCelebrating(revealed.length === facadeQuestions.length - 1);
    setFlippingPieceId(active); setFlipPhase("turn"); setFeedback(null); setActive(null);
    scrollRegion.current?.scrollTo({top:0,behavior:"instant"});
  }
  const gameProps = { solved, busy: isBusy, onSubmit: submit, knowledge: solved && active !== null ? <DiscoveryNote index={active}/> : undefined };
  const topics = [t("Mật tự", "Characters"),t("Chất liệu", "Materials"),t("Thời gian", "Timeline"),t("Bản tin", "Bulletin")];
  return <SheetActionTarget value={actionSlot}><section className={`palace-front pf-redesign pf-high-craft ${active === null ? "is-board" : solved ? "is-game is-result" : "is-game is-playing"}${checking && feedback?.correct ? " is-transitioning" : ""}`} aria-label={t("Bốn mảnh ghép Mặt tiền Dinh", "Four pieces of the Palace façade")}>
    <header className="pf-header">{active !== null && <button className="pf-compact-back pf-text-button" disabled={isBusy} aria-label={t("Về bảng mảnh ghép", "Back to the reveal board")} onClick={() => navigate(null)}><ArrowLeft aria-hidden="true" size={19}/></button>}<span className="pf-chapter">01</span><div><small>CULTURE HUNT</small><strong>{t("Mặt tiền Dinh", "The Palace façade")}</strong></div><div className="pf-language" role="group" aria-label={t("Ngôn ngữ", "Language")}><button aria-pressed={locale==='vi'} onClick={()=>setLocale('vi')}>VI</button><button aria-pressed={locale==='en'} onClick={()=>setLocale('en')}>EN</button></div></header>
    <SheetTaskProgress labels={topics} active={active} complete={facadeQuestions.map(item => revealed.includes(item.id))} disabled={!ready || isBusy} onSelect={navigate} />
    {active!==null&&<div className="pf-game-title"><button className="pf-text-button" disabled={isBusy} aria-label={t("Về bảng mảnh ghép", "Back to the reveal board")} onClick={() => navigate(null)}><ArrowLeft aria-hidden="true" size={19}/></button><h2 ref={heading} tabIndex={-1}>{topics[active]}</h2><span>0{active+1} / 04</span></div>}
    <div className="pf-scroll-region" ref={scrollRegion} tabIndex={0} role="region" aria-label={t("Nội dung minigame", "Minigame content")}>
      {!ready?<div role="status" className="sheet-opening"><span>{t("Đang mở…", "Opening…")}</span><SheetSkeleton /></div>:active===null?<div className="pf-board-layout">
        <div className="pf-board-copy"><p className="pf-kicker">{t("NHẬT KÝ DI SẢN", "HERITAGE JOURNAL")}</p><h2>{complete?t("Bạn đã mở câu chuyện Dinh.", "The Palace story is yours."):t("Bốn mảnh. Một câu chuyện.", "Four pieces. One story.")}</h2><p>{complete?t("Chạm mảnh ảnh để xem lại.", "Tap a piece to revisit."):t("Chọn một mảnh để khám phá.", "Pick a piece to explore.")}</p><ol className="pf-piece-list">{topics.map((topic,i)=><li key={topic}><button disabled={busy} onClick={() => navigate(i)}><span>0{i+1}</span><span>{topic}</span>{passed.has(facadeQuestions[i].id)?<Check aria-hidden="true" size={15}/>:<ArrowRight aria-hidden="true" size={15}/>}</button></li>)}</ol></div>
        <div className="pf-board-art"><div className={`pf-board palace-image-frame ${showIntro?'is-separating':''} ${whole?'is-complete is-whole':''}`}><Image src={facadeAssets.front} alt={t("Toàn cảnh mặt tiền Dinh", "The Palace façade")} fill sizes="(max-width:700px) 90vw, 600px" priority/><div className="pf-tiles">{facadeQuestions.map((item,i)=><PuzzleTile key={item.id} ref={el=>{pieceButtons.current[i]=el;}} index={i} topic={topics[i]} open={revealed.includes(item.id)} phase={flippingPieceId===i?flipPhase:null} disabled={busy} label={`${i+1}. ${topics[i]} — ${revealed.includes(item.id)?t('Đã mở','Revealed'):t('Khám phá','Discover')}`} onClick={() => navigate(i)}/>)}</div>{showIntro&&<FacadeRevealIntro onComplete={finishIntro}/>}
          {whole&&<>{celebrating && <span className="pf-flip-shimmer" aria-hidden="true"/>}<div className="pf-completion-overlay" role="status"><Trophy aria-hidden="true" size={18}/><strong>{t("HOÀN THÀNH TRẠM", "CHECKPOINT COMPLETE")}</strong><span>{reward?`+${reward} XP`:t("Dấu ấn đã lưu", "Discovery saved")}</span>{reward !== null && <SheetSparkle />}</div></>}
          </div>
          {showIntro&&<div className="pf-board-caption"><button className="pf-text-button" onClick={finishIntro}>{t("Bỏ qua hiệu ứng", "Skip animation")} →</button></div>}
        </div>
      </div>:<div key={solved ? "result" : "play"} className="pf-game-view">
        {active===0&&<ShadowmaticHanziGame {...gameProps} angles={draft.angles} onAngles={angles=>update({angles})} viewed={draft.viewed} onViewed={viewed=>update({viewed})}/>}
        {active===1&&<BambooLouverScaleGame {...gameProps} material={draft.material} weight={draft.weight} onMaterial={material=>update({material})} onWeight={weight=>update({weight})}/>}
        {active===2&&<HistoryTimelineSliderGame {...gameProps} order={draft.order} onOrder={order=>update({order})}/>}
        {active===3&&<NewspaperFillGame {...gameProps} slots={draft.slots} onSlots={slots=>update({slots})}/>}
        {failed&&<p role="alert" className="pf-hint">{t("Chưa lưu được. Hãy thử lại.", "Could not save. Please retry.")}</p>}
      </div>}
    </div>
    {active!==null&&solved&&<SheetActions><span className="pf-found"><Check aria-hidden="true" size={14}/>{t("Khám phá đã lưu", "Discovery saved")}</span><button className="pf-primary" onClick={revealed.includes(q!.id)?()=>navigate(null):flip}>{revealed.includes(q!.id)?t("Về bảng ghép", "Back to board"):t("Lật mảnh ghép", "Reveal piece")}<ArrowRight aria-hidden="true" size={17}/></button></SheetActions>}
    {!solved && feedback && feedback.task === active && (feedback.correct || active === 0) && <SheetFeedback correct={feedback.correct} onDismiss={feedback.correct ? undefined : () => setFeedback(null)} />}
    <footer ref={setActionSlot} className="sheet-action-footer" />
    {complete&&active===null&&!flipping&&<footer className="pf-finish-actions"><button className="pf-text-button" onClick={onStory}><BookOpen aria-hidden="true" size={17}/>{t("Đọc câu chuyện", "Read the story")}</button><button className="pf-primary" onClick={onContinue}>{t("Tiếp tục hành trình", "Continue journey")}<ArrowRight aria-hidden="true" size={16}/></button></footer>}
    {storageWarning&&<small className="pf-save-warning">{t("Kết quả đã lưu; chưa lưu được thao tác đang dở.","Results saved; draft unavailable.")}</small>}
  </section></SheetActionTarget>;
}
