"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence } from "framer-motion";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Compass,
  Flag,
  History,
  LoaderCircle,
  LockKeyhole,
  MapPin,
  RotateCcw,
  ScanLine,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import {
  getCheckpoints,
  checkpointIds,
  PALACE_XP,
  type CheckpointId,
} from "@/lib/palace/checkpoints";
import type { JourneyRun } from "@/lib/palace/types";
import { useAccount } from "@/components/UI/AccountProvider";
import { useLanguage } from "@/components/UI/LanguageProvider";
import JourneyHeader from "@/components/UI/JourneyHeader";
import GameDialog from "@/components/UI/GameDialog";
import { useSpotlight, useSpotlightStep } from "@/components/UI/SpotlightGuide";
import HeritagePassport from "./HeritagePassport";
import CheckpointStory from "./CheckpointStory";
import PalaceLearningQuiz from "./PalaceLearningQuiz";
import PalaceFrontCheckpoint from "./PalaceFrontCheckpoint";
import StationCheckpoint from "./stations/StationCheckpoint";
import { isPuzzleStation } from "@/lib/palace/stations";
import type { QuestionAnswer } from "@/lib/palace/question-types";
import PalaceMap from "./PalaceMap";
import PalaceRoomStudy from "./PalaceRoomStudy";
import PalaceCapture from "./PalaceCapture";
import CheckpointPreview from "./CheckpointPreview";
import type { PalaceGame, RecognitionFailure } from "./usePalaceJourney";
import "./palace.css";
import { SheetSkeleton } from "./SheetMotion";
import "./checkpoint-sheet.css";

type Stage =
  | "choose"
  | "brief"
  | "capture"
  | "story"
  | "quiz"
  | "visit"
  | "passport"
  | "restart"
  | null;
function doneIds(run: JourneyRun | undefined) {
  return checkpointIds.filter((id) => run?.visits[id]?.completedAt);
}

export default function PalaceExperience({
  game,
  mode = "map",
  onJournal,
  onMap,
  onCityMap,
  sound = true,
}: {
  game: PalaceGame;
  mode?: "map" | "journal";
  onJournal: () => void;
  onMap?: () => void;
  onCityMap?: () => void;
  sound?: boolean;
}) {
  const { locale, t } = useLanguage();
  const guide = useSpotlight();
  const { data: accountSession } = useAccount();
  const [picked, setPicked] = useState<CheckpointId | null>(null);
  const [stage, setStage] = useState<Stage>(null);
  const [notice, setNotice] = useState("");
  const [scanFailure, setScanFailure] = useState<RecognitionFailure | null>(null);
  const [failedScans, setFailedScans] = useState({ runId: "", checkpointId: "", count: 0 });
  const [journalRunId, setJournalRunId] = useState("all");
  const [storyReward, setStoryReward] = useState<number | null>(null);
  const checkpointPanel = useRef<HTMLElement>(null);
  const checkpoints = getCheckpoints(locale);
  const state = game.state;
  const currentRun =
    state?.runs.find((run) => run.id === state.activeRunId) || state?.runs[0];
  const completed = doneIds(currentRun);
  const nextId = checkpointIds.find((id) => !completed.includes(id));
  const selectedId = picked || nextId || "facade";
  const checkpoint = checkpoints.find((cp) => cp.id === selectedId)!;
  const journalRun = state?.runs.find((run) => run.id === journalRunId);
  const mapCompleted =
    mode === "journal"
      ? journalRunId === "all"
        ? state?.discovered || []
        : doneIds(journalRun)
      : completed;
  const actor = completed.at(-1) || "facade";
  const visit = currentRun?.visits[selectedId];
  // A journal review may refer to a completed visit in an older run while a
  // new run is already active. Never replace that review with an unplayed quiz.
  const puzzleReviewRun = mode === "journal"
    ? journalRun?.visits[selectedId]?.completedAt ? journalRun : state?.runs.find(run => run.visits[selectedId]?.completedAt)
    : undefined;
  const puzzleRun = puzzleReviewRun || currentRun;
  const quiz = visit?.quiz.length ? visit.quiz : checkpoint.questions;
  const isDone = Boolean(visit?.completedAt);
  const index = checkpointIds.indexOf(selectedId);
  const unlocked =
    index === 0 ||
    checkpointIds.slice(0, index).every((id) => completed.includes(id));
  const needsSelection = Boolean(nextId && selectedId !== nextId);
  useSpotlightStep(mode === "map" && state && (stage === null || stage === "choose") ? nextId ? {
    id: needsSelection ? "select-open-checkpoint" : "begin-checkpoint",
    target: needsSelection ? '[data-spotlight="checkpoint-next"]' : stage === "choose" ? '.palace-dialog-choose [data-spotlight="checkpoint-begin"]' : '.palace-inline-checkpoint [data-spotlight="checkpoint-begin"]',
    number: 2, priority: 10,
    title: needsSelection ? t("Tiếp tục trạm đang mở", "Find your open checkpoint") : visit?.recognizedAt ? t("Tiếp tục từ nơi bạn dừng lại", "Pick up where you left off") : t("Bắt đầu tại trạm này", "Start at this checkpoint"),
    description: needsSelection ? t("Chọn trạm đang mở trên bản đồ để viết tiếp hành trình. Những dấu ấn trước vẫn được giữ.", "Select the open stop to continue your journey. Your earlier discoveries stay saved.") : visit?.recognizedAt ? t("Ảnh của trạm đã được xác nhận. Bạn sẽ tiếp tục nhiệm vụ còn lại, không cần nhận diện lại.", "This stop is already identified. Continue the remaining tasks without identifying it again.") : t("Trạm đang mở đã sẵn sàng. Bấm Khám phá điểm này để chọn ảnh; hoàn thành nhiệm vụ sẽ mở trạm kế tiếp.", "This checkpoint is ready. Choose Explore this checkpoint to select a photo. Finish its tasks to unlock the next stop."),
    instruction: needsSelection ? t("Chọn trạm đang mở", "Select the open stop") : t("Bấm nút đang được làm sáng", "Choose the highlighted button"),
  } : {
    id: "completed-journey", target: '[data-spotlight="collection"]', number: 4, priority: 10,
    title: t("Hành trình đã có đủ dấu ấn", "Your journey is complete"),
    description: t("Mở Dấu ấn để xem con dấu, câu chuyện và nhật ký đã lưu. Bạn có thể chia sẻ hộ chiếu của mình tại đó.", "Open Collection to revisit stamps, stories and saved runs, or share your passport."),
    instruction: t("Chọn Dấu ấn để mở hộ chiếu", "Choose Collection to open your passport"),
    button: t("Đã hiểu", "Got it"), action: "finish", finishOnTarget: true,
  } : null);
  const localMessage = (message: string) => {
    const parts = message.split(" / ");
    return parts.length > 1 ? parts[locale === "vi" ? 0 : 1] : message;
  };
  const formatDate = (date: string) =>
    new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(date));
  function select(id: CheckpointId) {
    const position = checkpointIds.indexOf(id);
    if (
      mode !== "journal" &&
      checkpointIds
        .slice(0, position)
        .some((previous) => !completed.includes(previous))
    ) {
      setNotice(
        t(
          "Hoàn thành checkpoint trước để mở điểm này.",
          "Complete the previous checkpoint to unlock this one.",
        ),
      );
      return;
    }
    setPicked(id);
    setStoryReward(null);
    setScanFailure(null);
    setNotice("");
    if (mode === "journal") setStage("visit");
    else if (window.matchMedia("(max-width: 900px)").matches) setStage("choose");
    else {
      setStage(null);
      requestAnimationFrame(() => checkpointPanel.current?.focus({ preventScroll: true }));
    }
  }
  async function begin() {
    if (!unlocked || game.busy) return;
    setPicked(selectedId);
    setStoryReward(null);
    let activeRun = currentRun;
    if (!state?.activeRunId) {
      const response = await game.start();
      if (!response) return;
      activeRun = response.state.runs.find(run => run.id === response.state.activeRunId);
    }
    setScanFailure(null);
    const activeVisit = activeRun?.visits[selectedId];
    if (activeVisit?.recognizedAt && !activeVisit.completedAt) {
      setStage("quiz");
    } else setStage("capture");
  }
  async function analyze(photo: File | CheckpointId) {
    if (!currentRun) return;
    const response = await game.recognize(currentRun.id, selectedId, photo);
    if (!response) return;
    if ("recognition" in response && response.recognition.status === "matched") {
      setFailedScans({ runId: "", checkpointId: "", count: 0 });
      setScanFailure(null);
      setStage("quiz");
      return;
    }
    const failure: RecognitionFailure = "failure" in response ? response.failure : {
      code: response.recognition.reason_code ?? "no_match",
      checkpointId: response.recognition.checkpointId,
    };
    setScanFailure(failure);
    if (failure.code !== "rate_limited" && failure.code !== "checkpoint_unavailable") {
      setFailedScans((previous) => ({
        runId: currentRun.id,
        checkpointId: selectedId,
        count: previous.runId === currentRun.id && previous.checkpointId === selectedId
          ? previous.count + 1
          : 1,
      }));
    }
  }
  function finishStory() {
    if (mode === "map" && storyReward !== null) guide.discoverySaved();
    if (mode !== "journal" && completed.length === 5 && currentRun) { setStage("passport"); setStoryReward(null); return; }
    setStage(null);
    setStoryReward(null);
    if (mode !== "journal" && completed.length === 5) onJournal();
    else if (mode !== "journal") { setPicked(nextId || selectedId); }
  }
  async function submit(answer: QuestionAnswer, questionId: string) {
    if (!currentRun || game.busy) return null;
    const response = await game.answer(currentRun.id, selectedId, answer, questionId);
    if (response) {
      if (response.correct && response.state.runs.find(run => run.id === currentRun.id)?.visits[selectedId]?.completedAt)
        setStoryReward(state?.discovered.includes(selectedId) ? 0 : PALACE_XP);
    }
    return response?.correct ?? null;
  }
  async function replay() {
    const response = await game.start(true);
    if (response) {
      if (mode === "journal") onMap?.();
      setPicked("facade");
      setStage(null);
      setScanFailure(null);
      setNotice(
        t(
          "Lượt mới đã bắt đầu. Dấu ấn và lượt cũ vẫn được giữ.",
          "A new run has started. Your previous visits and discoveries are preserved.",
        ),
      );
    }
  }
  function close() {
    if (!game.busy) {
      if (mode === "map" && storyReward !== null) guide.discoverySaved();
      setStage(null);
      setScanFailure(null);
      setStoryReward(null);
    }
  }

  if (!state)
    return (
      <section
        className="palace-loading"
        role={game.error ? "alert" : "status"}
      >
        <Compass aria-hidden="true" size={32} />
        <h2>{t("Đang mở sa bàn di sản…", "Opening your heritage atlas…")}</h2>
        {game.error ? (
          <>
            <p>{localMessage(game.error)}</p>
            <button className="palace-button" onClick={game.reload}>
              {t("Thử kết nối lại", "Reconnect")}
            </button>
          </>
        ) : (
          <SheetSkeleton />
        )}
      </section>
    );

  const records = state.runs
    .filter(
      (run) =>
        journalRunId === "all" || mode !== "journal" || run.id === journalRunId,
    )
    .flatMap((run) => {
      const entry = run.visits[selectedId];
      return entry ? [{ run, entry }] : [];
    });
  const allComplete = state.discovered.length === checkpointIds.length;
  const checkpointPreview = <CheckpointPreview
    checkpoint={checkpoint} index={index} completed={isDone}
    earned={state.discovered.includes(selectedId)} continuing={Boolean(visit)}
    busy={game.busy} locked={!unlocked}
    onBegin={() => { if (isDone) setStage("visit"); else void begin(); }}
    onDetails={() => setStage(isDone ? "visit" : "brief")}
  />;
  return (
    <section
      className="palace-experience"
      aria-label={t("Hành trình Dinh Độc Lập", "Independence Palace journey")}
    >
      <JourneyHeader
        chapter={mode === "journal" ? t("CULTURE HUNT / DẤU ẤN CỦA TÔI", "CULTURE HUNT / MY HERITAGE ATLAS") : t("CHƯƠNG 01 / DINH ĐỘC LẬP", "CHAPTER 01 / THE INDEPENDENCE PALACE")}
        edition="01"
        heading={mode === "journal" ? "h2" : "h1"}
        title={mode === "journal" ? t("Bản đồ những dấu ấn.", "An atlas of your discoveries.") : <>{t("Giải mã ", "Decoding ")}<em>{t("Dinh Độc Lập.", "the Palace.")}</em></>}
        description={mode === "journal" ? t("Mỗi điểm sáng là một câu chuyện bạn đã chạm tới.", "Every illuminated stop holds a story you discovered.") : t("Năm điểm dừng. Một chuyến đi từ tò mò đến khám phá.", "Five stops. One journey from curiosity to discovery.")}
      >
        <span>
          <Flag aria-hidden="true" size={16} />
          <strong>
            {mode === "journal" ? state.discovered.length : completed.length}
            <small>/5</small>
          </strong>
          {t("trạm hoàn thành", "stops complete")}
        </span>
        <span>
          <Zap aria-hidden="true" size={16} />
          <strong>{state.xp}</strong>XP
        </span>
        <span>
          <History aria-hidden="true" size={16} />
          <strong>{state.runs.length}</strong>
          {t("lượt chơi", "runs")}
        </span>
        <span className="palace-save-label">
          <span />
          {t(
            accountSession ? "Đồng bộ theo tài khoản" : "Lưu trên máy chủ · Chế độ khách",
            accountSession ? "Synced to your account" : "Server saved · Guest profile",
          )}
        </span>
      </JourneyHeader>
      {game.error && (
        <div className="palace-alert" role="alert">
          <span>{localMessage(game.error)}</span>
          <button onClick={game.reload} disabled={game.busy}>
            {t("Thử lại", "Retry")}
          </button>
        </div>
      )}
      {notice && (
        <p className="palace-notice" role="status">
          {notice}
        </p>
      )}

      {mode === "journal" && (
        <div className="palace-journal-toolbar">
          <label htmlFor="palace-run">
            <History aria-hidden="true" size={16} />
            {t("Xem lịch sử", "View history")}
          </label>
          <select
            id="palace-run"
            value={journalRunId}
            onChange={(event) => {
              setJournalRunId(event.target.value);
              setPicked(null);
            }}
          >
            <option value="all">{t("Tất cả dấu ấn", "All discoveries")}</option>
            {state.runs.map((run, i) => (
              <option key={run.id} value={run.id}>
                {t("Lượt", "Run")} {state.runs.length - i} ·{" "}
                {formatDate(run.startedAt)} ·{" "}
                {run.status === "completed"
                  ? t("Hoàn thành", "Completed")
                  : run.status === "active"
                    ? t("Đang chơi", "In progress")
                    : t("Đã lưu", "Saved")}
              </option>
            ))}
          </select>
        </div>
      )}

      <div
        className={`palace-play-layout ${mode === "journal" ? "palace-journal-layout" : ""}`}
      >
        {mode !== "journal" && (
          <aside ref={checkpointPanel} tabIndex={-1} className="palace-quest-panel palace-inline-checkpoint" aria-label={t("Trạm đã chọn", "Selected checkpoint")}>
            <div key={selectedId} className="checkpoint-preview-enter">{checkpointPreview}</div>
          </aside>
        )}
        <PalaceMap
          completed={mapCompleted}
          recognized={
            mode === "journal"
              ? []
              : checkpointIds.filter((id) => Boolean(currentRun?.visits[id]))
          }
          available={mode === "journal" ? undefined : nextId}
          selected={selectedId}
          actor={actor}
          paused={stage !== null}
          journal={mode === "journal"}
          onSelect={select}
        />
      </div>

      <div className="palace-legend">
        <span>
          <i className="legend-locked" />
          {t("Chưa mở", "Locked")}
        </span>
        <span>
          <i className="legend-available" />
          {t("Đang khám phá", "Available")}
        </span>
        <span>
          <i className="legend-done" />
          {t("Đã khai mở", "Completed")}
        </span>
        <span>
          {t(
            "Nhân vật thể hiện tiến độ trong game",
            "The explorer represents game progress",
          )}
        </span>
      </div>
      {mode !== "journal" ? (
        <>
          <details className="palace-route-directory">
          <summary>{t("Danh sách 5 trạm khám phá", "All 5 checkpoints")}<span>{completed.length}/5 {t("đã hoàn thành", "completed")}</span></summary>
          <div
            className="palace-route-list"
            aria-label={t("Danh sách checkpoint", "Checkpoint list")}
          >
            {checkpoints.map((cp, i) => {
              const done = completed.includes(cp.id),
                locked = checkpointIds
                  .slice(0, i)
                  .some((id) => !completed.includes(id));
              return (
                <button
                  key={cp.id}
                  onClick={() => select(cp.id)}
                  aria-disabled={locked}
                  className={`${done ? "route-done" : ""} ${cp.id === selectedId ? "route-selected" : ""}`}
                >
                  <span>
                    {done ? (
                      <Check aria-hidden="true" size={17} />
                    ) : locked ? (
                      <LockKeyhole aria-hidden="true" size={15} />
                    ) : (
                      String(i + 1).padStart(2, "0")
                    )}
                  </span>
                  <strong>{cp.name}</strong>
                  <small>
                    {done
                      ? t("Đã ghi nhận", "Recorded")
                      : locked
                        ? t("Chưa mở", "Locked")
                        : t("Đang mở", "Available")}
                  </small>
                </button>
              );
            })}
          </div>
          </details>
          <div className="palace-bottom-actions">
            <p>
              <Sparkles aria-hidden="true" size={16} />
              {t(
                "Hoàn thành 5 điểm để nhận huy hiệu Nhà thám hiểm Dinh.",
                "Complete all five stops to earn your Palace Explorer badge.",
              )}
            </p>
            {state.runs.length > 0 && (
              <button
                className="palace-text-button"
                onClick={() => setStage("restart")}
                disabled={game.busy}
              >
                <RotateCcw aria-hidden="true" size={14} />
                {t("Bắt đầu lượt mới", "Start a new run")}
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          {allComplete && (
            <div className="palace-completion-banner">
              <span className="palace-medal">
                <Trophy aria-hidden="true" size={33} strokeWidth={1.3} />
              </span>
              <div>
                <span className="palace-overline">
                  HERITAGE EXPLORER / COMPLETE
                </span>
                <h3>{t("Nhà thám hiểm Dinh", "Palace Explorer")}</h3>
                <p>
                  {t(
                    "Năm dấu ấn đã kết nối. Bản đồ này là câu chuyện của bạn.",
                    "Five discoveries connected. This atlas tells your story.",
                  )}
                </p>
              </div>
              <Check aria-hidden="true" size={25} />
            </div>
          )}
          <div className="palace-journal-heading">
            <h3>
              {t("Những nơi bạn đã chạm tới", "Places you have discovered")}
            </h3>
            <span>{mapCompleted.length}/5</span>
          </div>
          <div className="palace-journal-cards">
            {checkpoints.map((cp) => (
              <button
                key={cp.id}
                onClick={() => select(cp.id)}
                className={mapCompleted.includes(cp.id) ? "is-recorded" : ""}
              >
                <Image src={cp.photo} alt={cp.name} width={150} height={110} />
                <span>
                  <strong>{cp.name}</strong>
                  <small>
                    {mapCompleted.includes(cp.id)
                      ? t(
                          "Đã khai mở · Xem lượt ghé",
                          "Discovered · View visits",
                        )
                      : t("Câu chuyện còn chờ bạn", "A story waiting for you")}
                  </small>
                </span>
                {mapCompleted.includes(cp.id) ? (
                  <Check aria-hidden="true" size={18} />
                ) : (
                  <LockKeyhole aria-hidden="true" size={16} />
                )}
              </button>
            ))}
          </div>
          <div className="palace-journal-heading">
            <h3>{t("Nhật ký hành trình", "Journey log")}</h3>
            <History aria-hidden="true" size={18} />
          </div>
          {state.runs.length ? (
            <div className="palace-run-list">
              {state.runs.map((run, i) => (
                <button
                  key={run.id}
                  onClick={() => setJournalRunId(run.id)}
                  aria-pressed={journalRunId === run.id}
                >
                  <span className="palace-run-icon">
                    {run.status === "completed" ? (
                      <Trophy aria-hidden="true" size={20} />
                    ) : (
                      <Flag aria-hidden="true" size={20} />
                    )}
                  </span>
                  <span>
                    <strong>
                      {t("Lượt khám phá", "Discovery run")}{" "}
                      {state.runs.length - i}
                    </strong>
                    <small>{formatDate(run.startedAt)}</small>
                  </span>
                  <span>
                    {doneIds(run).length}/5
                    <small>
                      {run.status === "completed"
                        ? t("Hoàn thành", "Completed")
                        : run.status === "active"
                          ? t("Đang chơi", "In progress")
                          : t("Đã lưu", "Saved")}
                    </small>
                  </span>
                  <ArrowUpRight aria-hidden="true" size={18} />
                </button>
              ))}
            </div>
          ) : (
            <p className="palace-empty">
              {t(
                "Hành trình đầu tiên đang chờ. Mỗi checkpoint hoàn thành sẽ xuất hiện ở đây.",
                "Your first journey awaits. Completed checkpoints will appear here.",
              )}
            </p>
          )}
          <div className="palace-bottom-actions">
            <p>
              {t(
                "Lượt chơi được lưu riêng; XP chỉ nhận một lần cho mỗi checkpoint.",
                "Each run is saved separately. XP is awarded once per checkpoint.",
              )}
            </p>
            <button
              className="palace-text-button"
              onClick={() => setStage("restart")}
              disabled={game.busy}
            >
              <RotateCcw aria-hidden="true" size={14} />
              {t("Chơi lượt mới", "Play a new run")}
            </button>
          </div>
        </>
      )}

      <AnimatePresence>
      {stage && (
        <GameDialog
          key="checkpoint-dialog"
          onClose={close}
          label={
            stage === "restart"
              ? t("Bắt đầu lượt mới", "Start a new run")
              : checkpoint.name
          }
          wide={stage === "passport" || stage === "capture" || stage === "story" || stage === "brief" || stage === "visit" || stage === "quiz"}
          className={`palace-dialog-${stage}${stage === "quiz" ? " minigame-action-sheet" : ""}${stage === "quiz" && (selectedId === "facade" || isPuzzleStation(selectedId)) ? " palace-dialog-facade" : ""}${stage === "quiz" && isPuzzleStation(selectedId) ? " palace-dialog-station" : ""}`}
        >
          <div className="palace-modal">
            {stage === "choose" && <div className="palace-quest-panel palace-checkpoint-sheet">{checkpointPreview}</div>}
            {game.error && (
              <p className="palace-alert" role="alert">
                {localMessage(game.error)}
              </p>
            )}
            {(stage === "brief" || stage === "visit") && (
              <div className="checkpoint-sheet">
                <div className="checkpoint-sheet-label">
                  <MapPin size={19} aria-hidden="true" />
                  CHECKPOINT {String(index + 1).padStart(2, "0")} / {String(checkpointIds.length).padStart(2, "0")}
                </div>
                <div className="checkpoint-reading">
                  <header className="checkpoint-intro">
                    <h2>{checkpoint.name}</h2>
                    <p>{stage === "brief" ? checkpoint.clue : checkpoint.detail}</p>
                  </header>
                  <div className="checkpoint-columns">
                    <PalaceRoomStudy key={selectedId} checkpoint={checkpoint} />
                    {stage === "brief" ? (
                      <div className="checkpoint-notes">
                        <section>
                          <h3>{t("Dấu hiệu nhận biết", "What to look for")}</h3>
                          <ul className="checkpoint-features">
                            {checkpoint.features.map(feature => <li key={feature}>{feature}</li>)}
                          </ul>
                        </section>
                        <section>
                          <h3>{t("Các bước nhiệm vụ", "Mission steps")}</h3>
                          <ol className="checkpoint-steps">
                            <li><ScanLine aria-hidden="true" size={20} />{t("Nhận diện checkpoint", "Identify the checkpoint")}</li>
                            <li><Trophy aria-hidden="true" size={20} />{selectedId === "facade" ? t("Giải bốn mảnh khám phá", "Solve the four discovery pieces") : t("Giải bộ câu hỏi", "Solve the quiz")}</li>
                            <li><BookOpen aria-hidden="true" size={20} />{t("Mở câu chuyện", "Unlock the story")}</li>
                          </ol>
                        </section>
                      </div>
                    ) : (
                      <section className="checkpoint-notes">
                        <h3>{t("Lịch sử ghé thăm", "Visit history")}</h3>
                        {records.length ? (
                          <div className="palace-visit-records">
                            {records.map(({ run, entry }) => (
                              <article key={run.id}>
                                <span>
                                  <Check aria-hidden="true" size={16} />
                                  {entry.completedAt
                                    ? t("Đã khai mở", "Completed")
                                    : t(
                                        "Đã nhận diện · Chưa hoàn thành",
                                        "Identified · Not completed",
                                      )}
                                </span>
                                <strong>
                                  {formatDate(entry.completedAt || entry.recognizedAt)}
                                </strong>
                                <small>
                                  {t("Nhận diện: ", "Identified: ")}
                                  {formatDate(entry.recognizedAt)} ·{" "}
                                  {entry.legacyGameMoves !== undefined ? `${entry.legacyGameMoves} ${t("thao tác ở lượt cũ", "legacy moves")} · ` : ""}{entry.attempts.length} {t("lần trả lời", "answers")}
                                </small>
                                <small>{entry.quiz.length ? `${new Set(entry.attempts.filter(a => a.correct && entry.quiz.some(q => q.id === a.questionId)).map(a => a.questionId)).size}/${entry.quiz.length} ${t("câu đã giải", "questions solved")}` : t("Lịch sử lượt chơi cũ", "Earlier visit history")}</small>
                                <small className="palace-photo-confirmation">
                                  <Check size={14} aria-hidden="true" />
                                  {entry.mode === "sample"
                                    ? t("Chơi bằng ảnh mẫu", "Played with a sample photo")
                                    : t("Đã xác nhận ảnh", "Photo confirmed")}
                                </small>
                              </article>
                            ))}
                          </div>
                        ) : (
                          <p className="palace-empty">
                            {t(
                              "Điểm này chưa có lượt ghé. Bắt đầu hành trình để ghi dấu ấn đầu tiên.",
                              "No visits here yet. Begin a journey to record your first discovery.",
                            )}
                          </p>
                        )}
                      </section>
                    )}
                  </div>
                </div>
                <footer className="checkpoint-action">
                  {stage === "brief" ? (
                    <button className="palace-button" onClick={begin} disabled={game.busy}>
                      {game.busy ? <LoaderCircle aria-hidden="true" className="spin" size={20} /> : <Compass aria-hidden="true" size={20} />}
                      {t("Bắt đầu nhiệm vụ", "Start this mission")}
                    </button>
                  ) : (
                    <button className="palace-button" onClick={() => setStage("story")}>
                      <BookOpen aria-hidden="true" size={20} />
                      {t("Đọc câu chuyện của điểm này", "Read this checkpoint’s story")}
                    </button>
                  )}
                </footer>
              </div>
            )}
            {stage === "passport" && currentRun && <HeritagePassport run={currentRun} onReview={() => { setPicked("facade"); setStage("visit"); }} onMap={() => { setStage(null); (onCityMap || onMap || onJournal)(); }}/> }
            {stage === "capture" && (
              <PalaceCapture
                key={`${currentRun?.id}-${selectedId}`}
                checkpoint={checkpoint}
                busy={game.busy}
                onAnalyze={analyze}
                failure={scanFailure}
                retrySeconds={game.retrySeconds}
                preferSample={failedScans.runId === currentRun?.id &&
                  failedScans.checkpointId === selectedId && failedScans.count >= 2}
                onPhotoChange={() => setScanFailure(null)}
                onBack={() => { close(); void game.reload(); }}
              />
            )}
            {stage === "story" && <CheckpointStory
              key={`${selectedId}-${locale}`} checkpointId={selectedId}
              unlocked={isDone || state.discovered.includes(selectedId)} sound={sound}
              reviewing={mode === "journal"} onContinue={finishStory}
              reward={storyReward}
              onReview={selectedId === "facade" || isPuzzleStation(selectedId) ? () => setStage("quiz") : undefined}
              summary={selectedId === "bunker" && completed.length === 5 && mode !== "journal" ? {
                tasks: checkpointIds.reduce((sum, id) => sum + (currentRun?.visits[id]?.quiz.length || 0), 0),
                demo: checkpointIds.some(id => currentRun?.visits[id]?.mode !== "openai" || currentRun?.visits[id]?.attempts.some(attempt => attempt.correct && attempt.answer === "demo")),
              } : undefined}
            />}
            {stage === "quiz" && selectedId === "facade" && currentRun && <PalaceFrontCheckpoint
              key={`${currentRun.id}-facade`} runId={currentRun.id} visit={visit}
              busy={game.busy} onAnswer={submit} reward={storyReward}
              onStory={() => setStage("story")} onContinue={finishStory}
            />}
            {stage === "quiz" && isPuzzleStation(selectedId) && puzzleRun && <StationCheckpoint
              key={`${puzzleRun.id}-${selectedId}`} checkpointId={selectedId} runId={puzzleRun.id} visit={puzzleRun.visits[selectedId]}
              busy={game.busy} onAnswer={submit} reward={storyReward}
              onStory={() => setStage("story")} onContinue={finishStory}
            />}
            {stage === "quiz" && selectedId !== "facade" && !isPuzzleStation(selectedId) && <PalaceLearningQuiz
              key={`${currentRun?.id}-${selectedId}`}
              checkpointId={selectedId} checkpointName={checkpoint.name} checkpointNumber={index + 1}
              quiz={quiz} visit={visit} busy={game.busy} onAnswer={submit}
              onStory={() => setStage("story")}
            />}
            {stage === "restart" && (
              <div className="palace-restart">
                <RotateCcw aria-hidden="true" size={34} />
                <h2>{t("Một góc nhìn mới?", "A fresh perspective?")}</h2>
                <p>
                  {t(
                    "Lượt mới bắt đầu từ điểm đầu tiên. Các lượt chơi cũ và dấu ấn đã có vẫn được giữ; checkpoint đã nhận XP sẽ không cộng lại.",
                    "A new run begins at the first checkpoint. Earlier runs and discoveries stay saved; previously earned checkpoint XP is not awarded again.",
                  )}
                </p>
                <button
                  className="palace-button"
                  onClick={replay}
                  disabled={game.busy}
                >
                  {game.busy ? (
                    <LoaderCircle aria-hidden="true" className="spin" size={17} />
                  ) : (
                    <Flag aria-hidden="true" size={17} />
                  )}
                  {t("Bắt đầu lượt mới", "Start a new run")}
                </button>
                <button
                  className="palace-text-button"
                  onClick={close}
                  disabled={game.busy}
                >
                  {t("Giữ lượt hiện tại", "Keep my current run")}
                </button>
              </div>
            )}
          </div>
        </GameDialog>
      )}
      </AnimatePresence>
    </section>
  );
}
