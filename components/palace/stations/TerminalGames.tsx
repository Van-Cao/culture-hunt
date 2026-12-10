"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { flushSync } from "react-dom";
import { useReducedMotion, motion } from "framer-motion";
import { ArrowBigDown, BookOpen, X } from "lucide-react";
import type { RulerGame, StationGameProps } from "@/lib/palace/stations/types";
import type { SlidingGame, TimingGame, OrderedGame, AircraftGame, BlueprintGame, PhotoGame } from "@/lib/palace/stations/terminal-types";
import { aircraftStart, slide, slidingStart, slidingGoal, slidingDemoMoves } from "@/lib/palace/stations/puzzles";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { getCheckpoints, type CheckpointId } from "@/lib/palace/checkpoints";
import SafeStationImage, { stationImageSize } from "./SafeStationImage";
import MorseDecoder from "./MorseDecoder";
import { BunkerSection } from "./StationVisuals";
import { SheetActions } from "../SheetActions";
import PalaceCapture from "../PalaceCapture";
import ZoomableImage from "../ZoomableImage";

export function SlidingPuzzleGame({ config, solved, busy, onComplete }: StationGameProps<SlidingGame>) {
  const { t } = useLanguage();
  const reduced = useReducedMotion();
  const [board, setBoard] = useState([...slidingStart]);
  const [moves, setMoves] = useState("");
  const [demo, setDemo] = useState(false);
  const demoIndex = useRef(0);
  const demoMoves = useRef("");
  const disabled = busy || solved || demo;

  useEffect(() => {
    if (!demo || busy || solved) return;
    const timer = setTimeout(() => {
      const index = demoIndex.current;
      if (index === slidingDemoMoves.length) {
        setDemo(false);
        void onComplete(`s ${demoMoves.current}`);
        return;
      }
      const tile = slidingDemoMoves[index];
      demoIndex.current++;
      demoMoves.current += tile;
      setBoard(previous => slide(previous, tile)!);
      setMoves(demoMoves.current);
    }, reduced ? 10 : 160);
    return () => clearTimeout(timer);
  }, [demo, board, busy, solved, onComplete, reduced]);

  async function move(index: number) {
    const next = slide(board, index);
    if (!next || disabled) return;
    const history = moves + index;
    setBoard(next);
    setMoves(history);
    if (next.every((n, i) => n === slidingGoal[i])) await onComplete(`s ${history}`);
  }

  function restart() {
    setBoard([...slidingStart]);
    setMoves("");
  }

  return <div className="terminal-play-space">
    <div className="pf-craft-layout is-play terminal-play-layout terminal-portrait">
      <div className="terminal-sliding palace-image-frame" aria-label={t("Bảng ghép chân dung phi công Nguyễn Thành Trung", "Sliding portrait puzzle of pilot Nguyen Thanh Trung")}>
        {(solved ? slidingGoal : board).map((tile, index) => tile ?
          <motion.button layout={!reduced} transition={{ duration: .18 }} key={tile} className="terminal-slide-tile"
            disabled={disabled || !slide(board, index)} aria-label={`${t("Trượt ô", "Slide tile")} ${tile}`} onClick={() => void move(index)}>
            <span className="terminal-tile-photo" style={{ width: "300%", height: "300%", left: `${-((tile - 1) % 3) * 100}%`, top: `${-Math.floor((tile - 1) / 3) * 100}%` }}>
              <SafeStationImage src={config.assets.puzzleImage} alt="" sizes="(max-width: 1023px) 340px, 440px"/>
            </span>
            <b>{tile}</b>
          </motion.button> :
          <div key="empty" className="terminal-empty" role="img" aria-label={t("Ô trống", "Empty tile")}/>)}
      </div>
      <div className="terminal-portrait-controls">
        <div className="terminal-portrait-guide">
          <div>
            <h3>{t("Bố cục đích", "Target layout")}</h3>
            <p>{t("Ô trống nằm ở góc dưới bên phải.", "Leave the bottom-right square empty.")}</p>
          </div>
          <div className="terminal-goal-grid" role="img" aria-label={t("Các ô 1 đến 8, đọc từ trái sang phải và từ trên xuống; ô cuối để trống", "Tiles 1 to 8, left to right and top to bottom; the last square is empty")}>
            {slidingGoal.map(tile => <span key={tile} aria-hidden="true">{tile || ""}</span>)}
          </div>
        </div>
        <div className="terminal-portrait-actions">
          <div className="terminal-reference">
            <ZoomableImage src={config.assets.puzzleImage} {...stationImageSize(config.assets.puzzleImage)}
              alt={t("Ảnh gợi ý ghép chân dung", "Portrait puzzle reference")} compact thumbnail/>
            <span className="terminal-reference-label" aria-hidden="true">{t("Gợi ý", "Hint")}</span>
          </div>
          <button type="button" className="pf-text-button" disabled={disabled} onClick={restart}>{t("Xếp lại", "Restart")}</button>
          <button type="button" className="pf-text-button" disabled={disabled} onClick={() => {
            demoIndex.current = 0;
            demoMoves.current = "";
            restart();
            setDemo(true);
          }}>{demo ? t("Đang xếp…", "Solving…") : t("Hoàn thành nhanh", "Show solution")}</button>
        </div>
      </div>
    </div>
  </div>;
}

export function TimingPointerStopGame({ config, solved, busy, onComplete }: StationGameProps<TimingGame>) {
  const { t } = useLanguage();
  const reduced = useReducedMotion();
  const [status, setStatus] = useState<"ready" | "running" | "stamping" | "stopped">("ready");
  const [activeCell, setActiveCell] = useState(0);
  const [picked, setPicked] = useState(0);
  const game = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const pointer = useRef<HTMLElement>(null);
  const frame = useRef<number | null>(null);
  const stamp = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stepIndex = useRef(0);
  const stopPress = useRef(false);
  const { values, speedMsPerStep } = config.config;

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    if (stamp.current !== null) clearTimeout(stamp.current);
  }, []);

  function start() {
    if (busy || solved || frame.current !== null || stamp.current !== null) return;
    const cursor = pointer.current;
    if (!cursor) return;
    const last = values.length - 1;
    const began = performance.now();

    const tick = (now: number) => {
      const travel = Math.max(0, now - began) / speedMsPerStep % (last * 2);
      const position = last - Math.abs(last - travel);
      const highlighted = Math.round(position);

      cursor.style.left = `${((reduced ? highlighted : position) + .5) / values.length * 100}%`;
      if (highlighted !== stepIndex.current) {
        stepIndex.current = highlighted;
        // Commit the highlight in this frame when the pointer enters the next cell.
        flushSync(() => setActiveCell(highlighted));
      }
      frame.current = requestAnimationFrame(tick);
    };

    stepIndex.current = 0;
    setActiveCell(0);
    cursor.style.left = `${50 / values.length}%`;
    setStatus("running");
    frame.current = requestAnimationFrame(tick);
  }

  function lock() {
    const cell = rail.current?.querySelector<HTMLElement>(".is-current");
    if (busy || solved || frame.current === null || !cell) return;
    cancelAnimationFrame(frame.current);
    frame.current = null;
    // Read what was actually rendered, including at the boundary between two steps.
    const index = Number(cell.dataset.cell);
    const value = values[index];
    setActiveCell(index);
    setPicked(value);
    setStatus("stamping");
    navigator.vibrate?.(30);
    stamp.current = setTimeout(() => {
      stamp.current = null;
      setStatus("stopped");
      void onComplete(String(value));
    }, reduced ? 0 : 200);
  }

  useEffect(() => {
    if (status !== "running") return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || (event.key !== " " && event.key !== "Enter")) return;
      const target = event.target;
      if (target instanceof Element && !game.current?.contains(target) &&
        target.closest("button, input, select, textarea, a, [contenteditable]")) return;
      event.preventDefault();
      lock();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const stopped = status === "stamping" || status === "stopped";
  const action = status === "running" || status === "stamping" ? t("Thả bom", "Drop") :
    stopped ? t("Thử lại", "Retry") : t("Bắt đầu", "Start");
  return <div className="terminal-play-space" ref={game}>
    <div className="pf-craft-layout is-play terminal-play-layout terminal-timing-layout">
      <div className={`terminal-console ${stopped ? "is-stopped" : ""}`} role="group" aria-label={t("Bảng mục tiêu", "Target board")}
        onPointerDown={event => { if (event.isPrimary && event.button === 0) lock(); }}>
        <div className="terminal-gallery-sign">{t("Quầy thả bom", "Bomb drop")}</div>
        <div className="terminal-timing">
          <div className="terminal-number-rail" ref={rail}>{values.map((n, i) =>
            <span key={n} data-cell={i} className={status !== "ready" && i === activeCell ? "is-current" : undefined}>
              <svg className="terminal-bomb" viewBox="0 0 40 60" aria-hidden="true">
                <path className="terminal-bomb-fins" d="M12 3h16l-3 11H15z M19 12h2v5h-2z"/>
                <ellipse className="terminal-bomb-body" cx="20" cy="36" rx="12.5" ry="20"/>
                <rect className="terminal-bomb-band" x="8" y="23" width="24" height="3" rx="1"/>
                <text x="20" y="44" textAnchor="middle">{n}</text>
              </svg>
            </span>)}</div>
          <i aria-hidden="true" className="terminal-pointer" ref={pointer} style={{ left: `${50 / values.length}%` }}><ArrowBigDown/></i>
        </div>
      </div>
      <div className="terminal-timing-controls">
        <button type="button" className="pf-primary" disabled={busy || solved || status === "stamping"}
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return;
            stopPress.current = frame.current !== null;
            if (stopPress.current) lock();
          }}
          onClick={event => {
            if (event.detail && stopPress.current) return;
            if (status !== "running" && status !== "stamping") start();
          }}>{action}</button>
        <p className="terminal-play-hint">{t("Chạm vào quầy hoặc nhấn Space để thả bom.", "Tap the board or press Space to drop.")}</p>
        <p className="terminal-readout" aria-live="polite">{stopped ? `${t("Đã dừng ở", "Stopped at")} ${picked}` :
          status === "running" ? t("Đang chạy…", "Running…") : t("Sẵn sàng", "Ready")}</p>
      </div>
    </div>
  </div>;
}

function TimelineReader({ cards, opened, detail, setDetail, opener }: {
  cards: OrderedGame["cards"];
  opened: number[];
  detail: number | null;
  setDetail: (index: number | null) => void;
  opener: RefObject<HTMLButtonElement | null>;
}) {
  const { t } = useLanguage();
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<number | null>(null);
  const card = detail === null ? null : cards[detail - 1];
  const index = detail === null ? -1 : opened.indexOf(detail);

  useEffect(() => {
    const reader = dialog.current;
    if (detail === null || !reader) return;
    if (!reader.open) reader.showModal();
    scroll.current?.scrollTo({ top: 0 });

    // Handle the topmost modal before the station dialog's document listeners.
    function onKeyDown(event: KeyboardEvent) {
      if (!reader?.open) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        reader.close();
        return;
      }
      if (event.key !== "Tab") return;
      event.stopPropagation();
      const controls = reader.querySelectorAll<HTMLElement>("button:not(:disabled), [tabindex='0']");
      const edge = event.shiftKey ? controls[0] : controls[controls.length - 1];
      if (document.activeElement === edge) {
        event.preventDefault();
        (event.shiftKey ? controls[controls.length - 1] : controls[0])?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [detail]);

  return <dialog className="terminal-reader" ref={dialog} aria-labelledby={title}
    onClose={() => { setDetail(null); opener.current?.focus({ preventScroll: true }); }}
    onPointerDown={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
    {card && <div className="terminal-reader-panel" onTouchStart={event => {
      swipeStart.current = window.matchMedia("(max-width: 1023px)").matches && !scroll.current?.scrollTop
        ? event.touches[0].clientY : null;
    }} onTouchEnd={event => {
      if (swipeStart.current !== null && event.changedTouches[0].clientY - swipeStart.current > 65) dialog.current?.close();
      swipeStart.current = null;
    }} onTouchCancel={() => { swipeStart.current = null; }}>
      <div className="terminal-reader-header">
        <span className="terminal-reader-grip" aria-hidden="true"/>
        <button type="button" autoFocus className="pf-text-button" onClick={() => dialog.current?.close()} aria-label={t("Đóng ngăn đọc thêm", "Close reading panel")}><X size={20} aria-hidden="true"/></button>
      </div>
      <div className="terminal-reader-scroll" ref={scroll} role="region" aria-labelledby={title} tabIndex={0}>
        <SafeStationImage src={card.image} alt="" className="terminal-reader-image"/>
        <p className="terminal-card-date">{card.timeLabel}</p>
        <h3 id={title}>{card.title}</h3>
        <p>{card.description}</p>
      </div>
      <nav className="terminal-reader-nav" aria-label={t("Mốc đã mở", "Revealed milestones")}>
        <button type="button" className="pf-text-button" disabled={index < 1} onClick={() => setDetail(opened[index - 1])}>‹ {t("Mốc trước", "Previous")}</button>
        <button type="button" className="pf-text-button" disabled={index >= opened.length - 1} onClick={() => setDetail(opened[index + 1])}>{t("Mốc sau", "Next")} ›</button>
      </nav>
    </div>}
  </dialog>;
}

export function OrderedCardFlipGame({ config, busy, onComplete }: StationGameProps<OrderedGame>) {
  const { t } = useLanguage();
  const reduced = useReducedMotion();
  const [order, setOrder] = useState(() => config.cards.map(card => card.order));
  const [opened, setOpened] = useState<number[]>([]);
  const [peek, setPeek] = useState<number | null>(null);
  const [wrong, setWrong] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [detail, setDetail] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const cards = config.cards.map(card => card.order);
    if (config.config.shufflePositions) {
      for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cards[i], cards[j]] = [cards[j], cards[i]];
      }
    }
    queueMicrotask(() => setOrder(cards));
  }, [config.cards, config.config.shufflePositions]);

  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current); }, []);

  function flip(n: number, button: HTMLButtonElement) {
    if (opened.includes(n) && !resetting && peek === null) {
      opener.current = button;
      setDetail(n);
      return;
    }
    if (busy || peek !== null || opened.length === config.cards.length) return;
    const next = [...opened, n];
    if (n === next.length) {
      setOpened(next);
      setWrong(false);
      if (next.length === config.cards.length) void onComplete(next);
      return;
    }

    setPeek(n);
    setWrong(true);
    void onComplete(next);
    timer.current = setTimeout(() => {
      setResetting(true);
      timer.current = setTimeout(() => {
        setOpened([]);
        setPeek(null);
        setResetting(false);
      }, reduced ? 0 : 420 + opened.length * 60);
    }, config.config.wrongRevealDelayMs);
  }

  return <div className="terminal-play-space">
    <div className="pf-craft-layout is-play terminal-play-layout terminal-timeline">
      <div className="terminal-timeline-board">
        <ol className="terminal-timeline-progress" aria-label={t("Tiến độ dòng thời gian", "Timeline progress")}>
          {config.cards.map(card => <li key={card.order} className={!resetting && opened.includes(card.order) ? "is-revealed" : ""}
            aria-current={card.order === (resetting ? 1 : opened.length + 1) ? "step" : undefined}>{card.order}</li>)}
        </ol>
        <span className="sr-only" role="status">{t("Thẻ đã mở:", "Cards revealed:")} {resetting ? 0 : opened.length}/{config.cards.length}</span>
        <div className="terminal-cards">
          {order.map(n => {
            const card = config.cards[n - 1];
            const revealed = opened.includes(n);
            const visible = !resetting && (revealed || peek === n);
            const readable = revealed && peek === null && !resetting;
            const delay = resetting && (revealed || peek === n) ? Math.max(0, revealed ? opened.indexOf(n) : opened.length) * 60 : 0;
            return <div className={`terminal-card ${visible ? "is-open" : ""} ${!resetting && peek === n ? "is-wrong" : ""}`} key={n}>
              <button type="button" aria-expanded={readable ? detail === n : undefined} aria-haspopup={readable ? "dialog" : undefined}
                aria-disabled={!readable && (busy || peek !== null || opened.length === config.cards.length)}
                aria-label={readable ? `${t("Đọc thêm", "Read more")}: ${card.timeLabel} · ${card.title}` :
                  `${t("Lật thẻ", "Flip card")}: ${card.timeLabel}`}
                onClick={event => flip(n, event.currentTarget)}>
                <span className="terminal-card-rotor" style={{ transitionDelay: reduced ? undefined : `${delay}ms` }} aria-hidden="true">
                  <span className="terminal-card-cover">
                    <span className="terminal-card-seal">CH</span>
                    <b>{card.timeLabel}</b>
                  </span>
                  <span className="terminal-card-image">
                    {(visible || revealed || peek === n) && <SafeStationImage src={card.image} alt=""/>}
                    <span className="terminal-card-caption">
                      <span className="terminal-card-date"><b>{n}</b>{card.timeLabel}</span>
                      <strong>{card.title}</strong>
                    </span>
                    {readable && <span className="terminal-card-read" title={t("Đọc thêm", "Read more")}><BookOpen size={16}/></span>}
                  </span>
                </span>
              </button>
            </div>;
          })}
        </div>
      </div>
      <p className="terminal-play-hint" role="status">{wrong ?
        t("Chưa đúng thứ tự. Ghi nhớ vị trí rồi bắt đầu lại từ thẻ 1.", "Out of order. Remember the positions, then start again at 1.") :
        t("Chạm thẻ đã mở để đọc thêm.", "Tap a revealed card to read more.")}</p>
      <TimelineReader cards={config.cards} opened={opened} detail={detail} setDetail={setDetail} opener={opener}/>
    </div>
  </div>;
}

export function AircraftJigsawQuizGame({ config, solved, busy, wrongAttempts, onComplete, prompt, renderQuestion }:
  StationGameProps<AircraftGame> & { prompt: ReactNode; renderQuestion: (question: string) => ReactNode }) {
  const { t } = useLanguage();
  const reduced = useReducedMotion();
  const [board, setBoard] = useState([...aircraftStart]);
  const [selected, setSelected] = useState<number | null>(null);
  const [moves, setMoves] = useState("");
  const [answering, setAnswering] = useState(false);
  const assembled = board.every((n, i) => n === i);
  const assembledImage = config.assets.targetAircraftImage;

  useEffect(() => {
    if (!assembled) return;
    const timer = setTimeout(() => setAnswering(true), reduced ? 0 : 700);
    return () => clearTimeout(timer);
  }, [assembled, reduced]);

  function swap(index: number) {
    if (selected === null) {
      setSelected(index);
      return;
    }
    setSelected(null);
    if (selected === index) return;
    const next = [...board];
    [next[index], next[selected]] = [next[selected], next[index]];
    setBoard(next);
    setMoves(moves + selected + index);
  }

  return <div className="terminal-aircraft">
    <div className={answering ? "terminal-aircraft-question is-stamped" : "terminal-aircraft-question"}>
      {answering ? renderQuestion(t("Chiếc máy bay trên sân thượng Dinh thuộc loại nào?", "Which aircraft is displayed on the Palace rooftop?")) : prompt}
    </div>
    <div className="terminal-play-space">
      <div className={`pf-craft-layout is-play terminal-play-layout terminal-aircraft-layout ${answering ? "is-answering" : "is-assembling"}`}>
        <motion.div layout={!reduced} transition={{ duration: .36 }} className={`terminal-jigsaw palace-image-frame ${assembled ? "is-assembled" : ""}${answering ? " is-answering" : ""}`}
          role="group" aria-label={t("Bốn mảnh ảnh trực thăng trên mái Dinh", "Four pieces of the Palace rooftop helicopter photo")}>
          {board.map((tile, index) => <motion.button type="button" layout={!reduced} transition={{ duration: .22 }} key={tile}
            aria-label={`${t("Mảnh ảnh", "Image tile")} ${tile + 1} · ${t("Vị trí", "Position")} ${index + 1}`}
            aria-pressed={selected === index} disabled={busy || solved || assembled} onClick={() => swap(index)}>
            <span className="terminal-tile-photo" style={{ width: "200%", height: "200%", left: `${-(tile % 2) * 100}%`, top: `${-Math.floor(tile / 2) * 100}%` }}>
              <SafeStationImage src={assembledImage} alt="" sizes="(max-width: 1023px) 96vw, 520px"/>
            </span>
            <b>{tile + 1}</b>
          </motion.button>)}
          {assembled && !answering && <span className="terminal-jigsaw-sheen" aria-hidden="true"/>}
        </motion.div>
        {answering ? <div className="terminal-aircraft-controls">
          <div className="station-options" role="group" aria-label={t("Loại máy bay", "Aircraft type")}>
            {config.options.map((option, index) => <motion.button key={option.id} type="button" className="opt" disabled={busy || solved}
              initial={reduced ? false : { opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
              transition={{ duration: .24, delay: reduced ? 0 : index * .06 }}
              onClick={() => void onComplete(`j ${moves} ${index}`)}><b>{option.id}</b><span>{option.label}</span></motion.button>)}
          </div>
          {wrongAttempts > 0 && !solved && <p role="status" className="terminal-play-hint">{config.onWrong.message}</p>}
        </div> : <p className="terminal-play-hint">{t("Chạm hai mảnh để đổi chỗ", "Tap two tiles to swap")}</p>}
      </div>
    </div>
  </div>;
}

const lockDigits = Array.from({ length: 10 }, (_, digit) => digit);
const dialPitch = 40;

function LockWheel({ clue, disabled, active, onClue, digit, onChange }: {
  clue: BlueprintGame["clues"][number]; disabled: boolean; active: boolean;
  onClue: () => void; digit: number; onChange: (digit: number) => void;
}) {
  const { t } = useLanguage();
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; top: number } | null>(null);

  function move(next: number) {
    const value = Math.max(0, Math.min(9, next));
    viewport.current?.scrollTo({ top: value * dialPitch });
    onChange(value);
  }

  return <div className={`bunker-lock-wheel ${active ? "is-clued" : ""}`}>
    <button className="bunker-clue-chip" type="button" aria-label={clue.prompt} aria-pressed={active} onClick={onClue}>{clue.slot}</button>
    <p className="bunker-wheel-clue">{clue.prompt}</p>
    <div className="bunker-wheel-window" ref={viewport} role="spinbutton" tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled} aria-label={`${clue.slot}: ${clue.prompt}`} aria-valuemin={0} aria-valuemax={9} aria-valuenow={digit}
      onScroll={event => { if (!disabled && !drag.current) onChange(Math.round(event.currentTarget.scrollTop / dialPitch)); }}
      onKeyDown={event => {
        if (disabled || !["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        move(event.key === "Home" ? 0 : event.key === "End" ? 9 : digit + (event.key === "ArrowUp" ? 1 : -1));
      }}
      onPointerDown={event => {
        if (disabled || event.pointerType !== "mouse" || event.button !== 0) return;
        const wheel = event.currentTarget;
        drag.current = { y: event.clientY, top: wheel.scrollTop };
        wheel.setPointerCapture(event.pointerId);
        wheel.classList.add("is-dragging");
      }}
      onPointerMove={event => {
        if (!drag.current) return;
        event.currentTarget.scrollTop = drag.current.top + drag.current.y - event.clientY;
        onChange(Math.round(event.currentTarget.scrollTop / dialPitch));
      }}
      onLostPointerCapture={event => {
        if (!drag.current) return;
        drag.current = null;
        event.currentTarget.classList.remove("is-dragging");
        move(Math.round(event.currentTarget.scrollTop / dialPitch));
      }}>
      {lockDigits.map(value => <span key={value} aria-hidden="true" className={value === digit ? "is-selected" : ""}>{value}</span>)}
    </div>
    <div className="bunker-wheel-buttons">
      <button type="button" aria-label={`${t("Tăng số", "Increase digit")} ${clue.slot}`} disabled={disabled} onClick={() => move(digit + 1)}>▲</button>
      <button type="button" aria-label={`${t("Giảm số", "Decrease digit")} ${clue.slot}`} disabled={disabled} onClick={() => move(digit - 1)}>▼</button>
    </div>
  </div>;
}

export function BlueprintPasscodeGame({ config, busy, onComplete, prompt }: StationGameProps<BlueprintGame> & {
  prompt: ReactNode;
  onComplete: (answer: string, accepted?: () => Promise<void>) => Promise<boolean | null>;
}) {
  const { t } = useLanguage();
  const reduced = useReducedMotion();
  const [digits, setDigits] = useState(() => Array<number>(config.config.codeLength).fill(0));
  const [clue, setClue] = useState(0);
  const [opening, setOpening] = useState(false);
  const [rejected, setRejected] = useState(false);
  const wheels = useRef<HTMLDivElement>(null);

  function selectClue(index: number) {
    setClue(index);
    setRejected(false);
  }

  async function submitCode() {
    setRejected(false);
    const correct = await onComplete(digits.join(""), async () => {
      setOpening(true);
      await new Promise(resolve => setTimeout(resolve, reduced ? 180 : 900));
    });
    if (correct === false) {
      setRejected(true);
      if (!reduced) wheels.current?.animate(
        [{ translate: "0" }, { translate: "-6px" }, { translate: "6px" }, { translate: "-4px" }, { translate: "0" }],
        { duration: 300 },
      );
    }
  }

  return <div className="pf-craft-layout is-play bunker-lock-layout">
    <BunkerSection activeClue={clue} onClue={selectClue}/>
    <div className="bunker-lock-controls">
      {prompt}
      <div className="bunker-lock-wheels" ref={wheels}>
        {config.clues.map((item, index) =>
          <LockWheel key={item.slot} clue={item} disabled={busy} active={clue === index}
            onClue={() => selectClue(index)} digit={digits[index]} onChange={digit => {
              setRejected(false);
              setDigits(previous => previous[index] === digit ? previous : previous.map((old, i) => i === index ? digit : old));
            }}/>)}
      </div>
      <p className={`bunker-current-clue ${rejected ? "is-error" : ""}`} aria-live="polite">
        {rejected ? t("Mật mã chưa khớp.", "The code does not match.") : config.clues[clue].prompt}
      </p>
    </div>
    <SheetActions>
      <button className="pf-primary" type="button" disabled={busy} onClick={() => void submitCode()}>{t("Mở cửa hầm", "Open the bunker door")}</button>
    </SheetActions>
    {opening && <div className="bunker-door-reveal" role="status" aria-label={t("Cửa hầm đang mở", "The bunker door is opening")}>
      <span className="bunker-door-left"/><span className="bunker-door-right"/>
      <span className="bunker-door-handle" aria-hidden="true"><i/><i/><i/></span>
    </div>}
  </div>;
}

const tunnelRoute = "M40 140 H208 l48 -36 h112 l48 36 H596";
const scaleUnitsPerMetre = 8;

export function TunnelMeasureGame({ config, busy, onComplete }: StationGameProps<RulerGame>) {
  const { t, locale } = useLanguage();
  const { min, max, step, initialValue } = config.config;
  const [value, setValue] = useState(initialValue);
  const lastValue = useRef(initialValue);
  const route = useRef<SVGPathElement>(null);
  const grip = useRef<SVGGElement>(null);
  const drawn = useRef<SVGPathElement>(null);
  const diagram = useRef<SVGSVGElement>(null);
  const checkpoints = useRef<DOMPoint[]>([]);
  const measure = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);

  useLayoutEffect(() => {
    const path = route.current;
    if (!path) return;
    const length = Math.min(value * scaleUnitsPerMetre, path.getTotalLength());
    const point = path.getPointAtLength(length);
    grip.current?.setAttribute("transform", `translate(${point.x} ${point.y})`);
    drawn.current?.setAttribute("stroke-dasharray", `${length} ${path.getTotalLength()}`);
  }, [value]);

  function change(next: number, vibrate = false) {
    const snapped = Math.max(min, Math.min(max, Math.round(next / step) * step));
    if (vibrate && snapped !== lastValue.current && snapped % 10 === 0) navigator.vibrate?.(8);
    lastValue.current = snapped;
    setValue(snapped);
  }

  function dragTape(clientX: number, clientY: number) {
    const matrix = diagram.current?.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    let nearest = 0;
    let distance = Infinity;
    checkpoints.current.forEach((sample, index) => {
      const square = (sample.x - point.x) ** 2 + (sample.y - point.y) ** 2;
      if (square < distance) { distance = square; nearest = index; }
    });
    change(nearest * step, true);
  }

  return <div className="pf-craft-layout is-play bunker-measure">
    <svg className="bunker-map" ref={diagram} viewBox="0 0 636 220"
      role="group" aria-label={t("Mặt bằng đường hầm từ cửa A tới cửa B", "Tunnel plan from entrance A to door B")}>
      <path d={tunnelRoute} className="bunker-tunnel-wall"/>
      <path ref={route} d={tunnelRoute} className="bunker-tunnel-route"/>
      <path ref={drawn} d={tunnelRoute} className="bunker-tape-drawn"/>
      <path d="M40 180v12h80v-12 M80 184v8" className="bunker-map-scale"/>
      <text x="40" y="210">0</text><text x="120" y="210" textAnchor="end">10 m</text>
      <text x="40" y="96" textAnchor="middle">A</text><text x="596" y="96" textAnchor="middle">B</text>
      <g ref={grip} className="bunker-tape-grip" aria-hidden="true">
        <circle r="13"/><path d="M-5 -4 L0 -8 L5 -4 M-5 4 L0 8 L5 4"/>
        <rect x="-37" y="-63" width="74" height="30" rx="5"/>
        <text x="0" y="-43" textAnchor="middle">{measure} m</text>
      </g>
      <path className="bunker-tape-hit" d={tunnelRoute} role="slider" tabIndex={busy ? -1 : 0}
        aria-disabled={busy} aria-label={t("Thước dây", "Measuring tape")} aria-valuemin={min} aria-valuemax={max}
        aria-valuenow={value} aria-valuetext={`${measure} m`}
        onPointerDown={event => {
          if (busy || event.button !== 0 || !route.current) return;
          const path = route.current;
          const spacing = step * scaleUnitsPerMetre;
          checkpoints.current = Array.from({length: Math.floor(path.getTotalLength() / spacing) + 1},
            (_, i) => path.getPointAtLength(i * spacing));
          event.currentTarget.setPointerCapture(event.pointerId);
          dragTape(event.clientX, event.clientY);
        }}
        onPointerMove={event => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) dragTape(event.clientX, event.clientY);
        }}
        onKeyDown={event => {
          if (busy || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          change(event.key === "Home" ? min : event.key === "End" ? max : value + (event.key === "ArrowRight" ? step : -step));
        }}/>
    </svg>
    <div className="bunker-measure-controls">
      <button type="button" disabled={busy || value <= min} onClick={() => change(value - step)} aria-label={t("Giảm 2,5 mét", "Subtract 2.5 metres")}>−</button>
      <output>{measure} <small>m</small></output>
      <button type="button" disabled={busy || value >= max} onClick={() => change(value + step)} aria-label={t("Tăng 2,5 mét", "Add 2.5 metres")}>+</button>
    </div>
    <SheetActions>
      <button className="pf-primary" type="button" disabled={busy} onClick={() => void onComplete(String(value))}>{t("Chốt số đo", "Submit measurement")}</button>
    </SheetActions>
  </div>;
}

export const MorseVisualDecodeGame = MorseDecoder;

export function PhotoVerifyWithDemoGame({ config, solved, busy, onComplete, runId }: StationGameProps<PhotoGame> & { runId: string }) {
  const { locale, t } = useLanguage(); const [checking, setChecking] = useState(false); const [error, setError] = useState(''); const [demo, setDemo] = useState(false);
  const checkpoint = { ...getCheckpoints(locale).find(c => c.id === 'bunker')!, name: config.config.targetObjectName, clue: t('Lấy rõ cụm máy thu phát, các núm điều chỉnh và bảng tần số.', 'Frame the radio equipment, tuning knobs and frequency panels.'), photo: config.config.demoSampleImage };
  if (solved) return <p className="terminal-verified" role="status">{demo ? t('Đã hoàn thành bằng ảnh mẫu.', 'Completed using a sample.') : t('Hiện vật đã được xác thực và lưu.', 'Artifact verification saved.')}</p>;
  async function verifyPhoto(photo: File | CheckpointId) {
    if (checking || busy) return;
    setChecking(true);
    setError("");
    const retryMessage = t(
      "Chưa xác thực được ảnh. Hãy thử lại hoặc dùng ảnh mẫu.",
      "Could not verify the photo. Try again or use the sample.",
    );
    try {
      const form = new FormData();
      form.set("runId", runId);
      if (typeof photo === "string") form.set("demo", "radio");
      else form.set("photo", photo);
      const [response] = await Promise.all([
        fetch("/api/palace/artifact", { method: "POST", body: form }),
        new Promise(resolve => setTimeout(resolve, 950)),
      ]);
      if (!response.ok) {
        setError(retryMessage);
        return;
      }
      const result = await response.json();
      if (!result.verified) {
        setError(t(
          "Chưa khớp máy vô tuyến. Hãy chụp rõ cụm máy hoặc dùng ảnh mẫu.",
          "No radio match. Take a clearer photo or use the sample.",
        ));
        return;
      }
      const usedSample = result.mode === "sample";
      setDemo(usedSample);
      await onComplete(usedSample ? "demo" : "verified");
    } catch {
      setError(retryMessage);
    } finally {
      setChecking(false);
    }
  }
  return (
    <div className="pf-craft-layout is-play terminal-photo bunker-artifact">
      <PalaceCapture
        checkpoint={checkpoint}
        artifact
        busy={busy || checking}
        failed={Boolean(error)}
        onPhotoChange={() => setError("")}
        onAnalyze={verifyPhoto}
      />
      {error && <p role="alert" className="pf-hint">{error}</p>}
    </div>
  );
}
