"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { formatDate, formatTime, stampDate } from "@/lib/dates";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Compass, Flag, Heart, Landmark, LockKeyhole, Share2, Star } from "lucide-react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import type { PalaceGame } from "@/components/palace/usePalaceJourney";
import NarrationPlayer from "@/components/palace/NarrationPlayer";
import PassportShare, { type PassportShareTarget } from "./PassportShare";
import { getCheckpoints, PALACE_XP, type CheckpointId } from "@/lib/palace/checkpoints";
import { learningChapters } from "@/lib/palace/learning-content";
import { initialPassportPage, learnMore, passportBadges, passportStamps, reviewPieces, type PassportStamp } from "@/lib/passport/model";
import stories from "@/content/palace/stories-v3.json";
import manifest from "@/public/audio/palace-learning/manifest.json";
import Stamp, { StampInkFilter, stampStyle } from "./Stamp";
import "@/components/palace/minigames.css";
import "@/components/atlas/atlas.css";
import "./passport.css";

type Locale = "vi" | "en";
type Side = "left" | "right";
type Turn = { from: number; to: number; dir: "next" | "prev"; key: number };
const LAST = 6; // 0 cover · 1–5 stations · 6 closing page
const TURN_MS = 750;

const pad = (n: number) => String(n).padStart(2, "0");
const reduceMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function PalacePassport({ game, name, bookmarks, onToggleBookmark, onPlay }: {
  /** null for guests: the passport then says “Guest” and share images carry no name. */
  game: PalaceGame; name: string | null; bookmarks: string[]; onToggleBookmark: (key: string) => void; onPlay: () => void;
}) {
  const { locale, t } = useLanguage();
  const checkpoints = useMemo(() => getCheckpoints(locale), [locale]);
  const stamps = useMemo(() => passportStamps(game.state), [game.state]);
  const count = stamps.filter(s => s.done).length;
  const [page, setPage] = useState<number | null>(null);
  const current = page ?? (game.state ? initialPassportPage(stamps) : 0);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [twoUp, setTwoUp] = useState(true);
  const [share, setShare] = useState<PassportShareTarget | null>(null);
  const root = useRef<HTMLElement>(null);
  const book = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    // Must match the @container breakpoint in passport.css.
    const observer = new ResizeObserver(([entry]) => setTwoUp(entry.contentRect.width >= 860));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!turn) return;
    const timer = setTimeout(() => setTurn(null), TURN_MS + 80);
    return () => clearTimeout(timer);
  }, [turn]);

  const go = useCallback((to: number) => {
    if (to < 0 || to > LAST || to === current) return;
    if (!reduceMotion()) setTurn({ from: current, to, dir: to > current ? "next" : "prev", key: Date.now() });
    setPage(to);
    const top = book.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) book.current?.scrollIntoView({ block: "start", behavior: reduceMotion() ? "auto" : "smooth" });
  }, [current]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (share || !["ArrowLeft", "ArrowRight"].includes(event.key) || event.altKey || event.metaKey || event.ctrlKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable], .narration-player, [role=dialog]")) return;
      go(current + (event.key === "ArrowRight" ? 1 : -1));
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [current, go, share]);

  // Profile links still pass ?atlasTab=badges|journal|saved: scroll to the matching panel.
  useEffect(() => {
    if (!game.state) return;
    const section = new URLSearchParams(window.location.search).get("atlasTab");
    const id = section === "badges" ? "pp-badges" : section === "journal" ? "pp-runs" : section === "saved" ? "pp-saved" : null;
    if (id) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
  }, [game.state]);

  const pageName = (index: number) => index === 0 ? t("Bìa", "Cover") : index === LAST ? t("Trang cuối", "Last page") : checkpoints[index - 1].name;
  const xp = count * PALACE_XP;
  const sharePassport = () => setShare({ kind: "passport" });

  function leaf(index: number, side: Side): ReactNode {
    const key = `${index}-${side}`;
    if (index === 0) return side === "left" ? <CoverLeaf key={key}/> : <DataLeaf key={key} name={name} stamps={stamps} onPlay={onPlay}/>;
    if (index === LAST) return side === "left" ? <ClosingStamps key={key} stamps={stamps} locale={locale}/> : <ClosingSummary key={key} stamps={stamps} onShare={sharePassport} onRestart={() => go(1)}/>;
    const stamp = stamps[index - 1];
    if (!stamp.done) return side === "left"
      ? <LockedLeft key={key} index={index} stamp={stamp} locale={locale} isNext={index - 1 === stamps.findIndex(s => !s.done)}/>
      : <LockedRight key={key} index={index} stamp={stamp} isNext={index - 1 === stamps.findIndex(s => !s.done)} onPlay={onPlay}/>;
    const saved = bookmarks.includes(`palace:${stamp.id}`);
    return side === "left"
      ? <StationLeft key={key} index={index} stamp={stamp} locale={locale} openTranscript={twoUp}/>
      : <StationRight key={key} index={index} stamp={stamp} locale={locale} saved={saved} nextName={pageName(index + 1)}
        onSave={() => onToggleBookmark(`palace:${stamp.id}`)} onNext={() => go(index + 1)}
        onShare={() => setShare({ kind: "stamp", index })}/>;
  }

  // Two-page layout: during a turn the spread shows the old page under the sheet's start and
  // the new page under its end, while a two-faced sheet rotates around the spine.
  const flipping = turn && twoUp;
  const under = flipping
    ? turn.dir === "next" ? [leaf(turn.from, "left"), leaf(turn.to, "right")] : [leaf(turn.to, "left"), leaf(turn.from, "right")]
    : [leaf(current, "left"), leaf(current, "right")];

  if (game.error && !game.state) return <section className="palace-passport" ref={root}><div className="pp-message" role="alert"><span>{t("Chưa đọc được tiến độ của bạn. Hãy thử kết nối lại.", "Your progress is unavailable. Please reconnect.")}</span><button onClick={game.reload}>{t("Thử lại", "Retry")}</button></div></section>;
  if (!game.state) return <section className="palace-passport" ref={root}><p className="pp-loading" role="status">{t("Đang mở cuốn hộ chiếu của bạn…", "Opening your passport…")}</p></section>;

  return <section className="palace-passport" ref={root} aria-label={t("Hộ chiếu Dinh Độc Lập", "Independence Palace passport")}>
    <StampInkFilter/>
    <div className="pp-head">
      <p>{t("Mỗi trạm bạn đi qua để lại một con dấu. Lật từng trang để nghe lại câu chuyện, xem lại điều đã học và tìm hiểu sâu hơn.", "Every stop you complete leaves a stamp. Turn the pages to hear the stories again, revisit what you learned and go a little deeper.")}</p>
      <div className="pp-head-stats">
        <div className="pp-ring" style={{ "--p": count / stamps.length } as CSSProperties} role="img" aria-label={t(`${count} trên ${stamps.length} con dấu`, `${count} of ${stamps.length} stamps`)}><b>{count}<small>/{stamps.length}</small></b></div>
        <div className="pp-xp"><strong>{xp}</strong><span>/ {stamps.length * PALACE_XP} XP</span></div>
        <button className="pp-btn pp-btn-ghost" disabled={!count} onClick={sharePassport}><Share2 aria-hidden="true" size={15}/>{t("Chia sẻ hộ chiếu", "Share passport")}</button>
      </div>
    </div>

    <nav className="pp-index" aria-label={t("Mục lục hộ chiếu", "Passport contents")}>
      <button aria-current={current === 0 ? "page" : undefined} onClick={() => go(0)}><span className="pp-index-cover" aria-hidden="true">✦</span><small>{t("BÌA", "COVER")}</small><span>{t("Thông tin", "Details")}</span></button>
      {stamps.map((stamp, i) => <button key={stamp.id} aria-current={current === i + 1 ? "page" : undefined} onClick={() => go(i + 1)}>
        <span className="pp-index-stamp" aria-hidden="true"><Stamp id={stamp.id} locale={locale} empty={!stamp.done} date={stampDate(stamp.at, locale)} label=""/></span>
        <small>{stampStyle[stamp.id].no}</small><span>{checkpoints[i].name}</span>
        <span className="pp-sr">{stamp.done ? t("Đã có dấu", "Stamped") : t("Chưa có dấu", "Not stamped yet")}</span>
      </button>)}
      <button aria-current={current === LAST ? "page" : undefined} onClick={() => go(LAST)}><span className={`pp-index-end ${count === stamps.length ? "is-done" : ""}`} aria-hidden="true"><Star size={16}/></span><small>{t("CUỐI", "END")}</small><span>{t("Hành trình", "Journey")}</span></button>
    </nav>

    <div className="pp-book" ref={book}
      onPointerDown={event => { if (event.pointerType !== "mouse" && !(event.target as HTMLElement).closest("input")) swipe.current = { x: event.clientX, y: event.clientY }; }}
      onPointerUp={event => {
        const start = swipe.current; swipe.current = null;
        if (!start) return;
        const dx = event.clientX - start.x, dy = event.clientY - start.y;
        if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) go(current + (dx < 0 ? 1 : -1));
      }}
      onPointerCancel={() => { swipe.current = null; }}>
      <div key={current} className={`pp-spread ${twoUp ? "is-two-up" : "is-single"} ${turn && !twoUp ? `is-turn-${turn.dir}` : ""} ${flipping ? "is-flipping" : ""}`}
        style={{ "--stamp-delay": flipping && turn.dir === "prev" ? ".45s" : ".15s" } as CSSProperties}>
        {under[0]}{under[1]}
        {flipping && <div className={`pp-sheet is-${turn.dir}`} aria-hidden="true" inert key={turn.key} onAnimationEnd={() => setTurn(null)}>
          <div className="pp-face is-front">{turn.dir === "next" ? leaf(turn.from, "right") : leaf(turn.from, "left")}</div>
          <div className="pp-face is-back">{turn.dir === "next" ? leaf(turn.to, "left") : leaf(turn.to, "right")}</div>
        </div>}
      </div>
    </div>
    <div className="pp-pager">
      <button disabled={current === 0} onClick={() => go(current - 1)}><ArrowLeft aria-hidden="true" size={16}/>{current > 0 && <PagerLabel index={current - 1} name={pageName(current - 1)}/>}</button>
      <span className="pp-dots" aria-hidden="true">{Array.from({ length: LAST + 1 }, (_, i) => <i key={i} className={i === current ? "is-on" : i > 0 && i < LAST && stamps[i - 1].done ? "is-stamped" : ""}/>)}</span>
      <button disabled={current === LAST} onClick={() => go(current + 1)}>{current < LAST && <PagerLabel index={current + 1} name={pageName(current + 1)}/>}<ArrowRight aria-hidden="true" size={16}/></button>
    </div>

    <Below stamps={stamps} game={game} bookmarks={bookmarks} onOpen={go}/>
    {share && <PassportShare target={share} stamps={stamps} name={name} onClose={() => setShare(null)}/>}
  </section>;
}

/** Pager button text: the full station name, with its stop number above it. */
function PagerLabel({ index, name }: { index: number; name: string }) {
  const { t } = useLanguage();
  return <span className="pp-pager-label">{index > 0 && index < LAST && <small>{t("Trạm", "Stop")} {pad(index)}</small>}{name}</span>;
}

function Folio({ left, right }: { left: string; right: string }) {
  return <div className="pp-folio" aria-hidden="true"><span>{left}</span><span>{right}</span></div>;
}

function CoverLeaf() {
  const { t } = useLanguage();
  return <div className="pp-leaf is-left pp-cover">
    <span className="pp-cover-top">CULTURE HUNT · {t("SÀI GÒN", "SAIGON")}</span>
    <svg className="pp-emblem" viewBox="0 0 200 200" aria-hidden="true" fill="none" stroke="#d9c287" style={{ color: "#d9c287" }}>
      <circle cx="100" cy="100" r="92" strokeWidth="1.5"/><circle cx="100" cy="100" r="84" strokeWidth=".8" strokeDasharray="2 4"/>
      <g transform="translate(0 6)"><path d="M64 84h72M68 84v30h64V84M66 95h68M66 105h68M60 118h80M92 76h16" strokeWidth="2.4" strokeLinecap="round"/><path strokeWidth="1.1" d="M74 85v28M80 85v28M86 85v28M92 85v28M98 85v28M104 85v28M110 85v28M116 85v28M122 85v28M128 85v28"/></g>
      <path d="M100 40l4 9 10 1-8 6 3 10-9-6-9 6 3-10-8-6 10-1z" fill="#d9c287" stroke="none"/>
      <path d="M50 146q50 16 100 0" strokeWidth="1.2"/>
    </svg>
    <h2>{t("HỘ CHIẾU DI SẢN", "HERITAGE PASSPORT")}</h2>
    <h3>{t("Dinh Độc Lập · 1868 — nay", "Independence Palace · 1868 — today")}</h3>
  </div>;
}

function DataLeaf({ name, stamps, onPlay }: { name: string | null; stamps: PassportStamp[]; onPlay: () => void }) {
  const { locale, t } = useLanguage();
  const checkpoints = getCheckpoints(locale);
  const done = stamps.filter(s => s.done);
  const first = done.map(s => s.at).filter((at): at is string => Boolean(at)).sort()[0];
  const nextIndex = stamps.findIndex(s => !s.done);
  const mrzName = (name ?? "KHACH").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[đĐ]/g, "D").toUpperCase().replace(/[^A-Z]+/g, "<").slice(0, 26);
  return <div className="pp-leaf is-right pp-data">
    <span className="pp-eyebrow">{t("Trang thông tin", "Holder details")}</span>
    <h3 className="pp-title-sm">{t("Người giữ hộ chiếu", "Passport holder")}</h3>
    <div className="pp-data-grid">
      <div className="pp-portrait"><Image src="/images/palace-exterior.webp" alt="" fill sizes="116px"/></div>
      <dl className="pp-fields">
        <div><dt>{t("Họ tên", "Name")}</dt><dd>{name ?? t("Khách", "Guest")}{!name && <small className="pp-guest-note">{t("Đăng nhập để ghi tên bạn vào hộ chiếu.", "Sign in to put your name in the passport.")}</small>}</dd></div>
        <div><dt>{t("Ngày cấp", "Issued")}</dt><dd className="pp-mono">{formatDate(first, locale) || "—"}</dd></div>
        <div><dt>{t("Nơi cấp", "Place of issue")}</dt><dd>{t("Dinh Độc Lập, TP.HCM", "Independence Palace, HCMC")}</dd></div>
        <div><dt>{t("Con dấu", "Stamps")}</dt><dd className="pp-mono">{done.length} / {stamps.length}</dd></div>
      </dl>
    </div>
    <div className="pp-progress">
      <strong>{done.length === stamps.length ? t("Đã đủ 5/5 con dấu", "All 5 stamps collected") : done.length ? t(`Đã có ${done.length}/5 con dấu`, `${done.length} of 5 stamps`) : t("Chưa có con dấu nào", "No stamps yet")}</strong>
      <div className="pp-bar"><i style={{ width: `${done.length / stamps.length * 100}%` }}/></div>
      <p>{done.length === stamps.length ? t("Bạn đã có đủ 5 con dấu. Lật đến trang cuối để xem lại cả hành trình.", "You have all five stamps. Turn to the last page to see the whole journey.")
        : t(`Trạm kế tiếp: ${checkpoints[nextIndex].name}.`, `Next stop: ${checkpoints[nextIndex].name}.`)}</p>
      {!done.length && <button className="pp-btn pp-btn-primary" onClick={onPlay}>{t("Bắt đầu hành trình", "Start the journey")}<ArrowRight aria-hidden="true" size={15}/></button>}
    </div>
    <ol className="pp-how">
      <li>{t("Giải 4 mảnh ghép tại mỗi trạm để nhận con dấu.", "Solve the four pieces at each stop to earn its stamp.")}</li>
      <li>{t("Mỗi trang giữ câu chuyện, điều bạn đã học và phần tìm hiểu thêm.", "Each page keeps the story, what you learned and a little more.")}</li>
      <li>{t("Đủ 5 dấu sẽ mở trang cuối và huy hiệu “Nhà thám hiểm Dinh”.", "Five stamps open the last page and the ‘Palace explorer’ badge.")}</li>
    </ol>
    <div className="pp-mrz" aria-hidden="true">P&lt;VNMDINH&lt;DOC&lt;LAP&lt;&lt;{mrzName}<br/>CULTURE&lt;HUNT&lt;&lt;SAIGON&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;0{done.length}</div>
    <Folio left={t("DINH ĐỘC LẬP", "INDEPENDENCE PALACE")} right="i"/>
  </div>;
}

function StationHead({ index, done, isNext }: { index: number; done: boolean; isNext?: boolean }) {
  const { locale, t } = useLanguage();
  const checkpoint = getCheckpoints(locale)[index - 1];
  return <div className="pp-station-head">
    <div><span className="pp-eyebrow">{t("Trạm", "Stop")} {pad(index)} / 05</span><h2>{checkpoint.name}</h2><p>{checkpoint.floor}</p></div>
    <span className={`pp-chip ${done ? "is-gold" : ""}`}>{done ? `+${PALACE_XP} XP` : isNext ? t("Trạm kế tiếp", "Next stop") : t("Chưa mở", "Locked")}</span>
  </div>;
}

function StationLeft({ index, stamp, locale, openTranscript }: { index: number; stamp: PassportStamp; locale: Locale; openTranscript: boolean }) {
  const { t } = useLanguage();
  const checkpoint = getCheckpoints(locale)[index - 1];
  const parsed = stamp.at ? new Date(stamp.at) : null;
  const at = parsed && !Number.isNaN(parsed.getTime()) ? parsed : null;
  return <div className="pp-leaf is-left">
    <StationHead index={index} done/>
    <div className="pp-stamp-zone">
      <div className="pp-stamp is-stamping" style={{ "--r": `${[-9, 6, -4, 9, -6][index - 1]}deg` } as CSSProperties}>
        <Stamp id={stamp.id} locale={locale} date={stampDate(stamp.at, locale)} label={t(`Con dấu ${checkpoint.name}`, `${checkpoint.name} stamp`)}/>
      </div>
      <dl className="pp-meta">
        <div><dt>{t("Ngày đóng dấu", "Stamped on")}</dt><dd className="pp-mono">{at ? formatDate(at, locale) : "—"}</dd></div>
        <div><dt>{t("Lúc", "At")}</dt><dd className="pp-mono">{at ? formatTime(at, locale) : "—"}</dd></div>
        <div><dt>{t("Mảnh ghép", "Pieces")}</dt><dd className="pp-mono">4 / 4</dd></div>
      </dl>
    </div>
    <div className="pp-photo"><Image src={checkpoint.photo} alt={checkpoint.name} fill sizes="(max-width: 900px) 92vw, 520px"/></div>
    <StationStory id={stamp.id} locale={locale} open={openTranscript} artwork={checkpoint.photo}/>
    <Folio left={`${stampStyle[stamp.id].no} · ${checkpoint.name.toLocaleUpperCase(locale)}`} right={String(index * 2)}/>
  </div>;
}

function StationStory({ id, locale, open, artwork }: { id: CheckpointId; locale: Locale; open: boolean; artwork: string }) {
  const { t } = useLanguage();
  const story = stories.stories[id][locale];
  const { src, duration, paragraphStarts } = manifest.tracks[id][locale];
  const [currentParagraph, setCurrentParagraph] = useState<number | null>(null);
  const seek = useRef<((seconds: number) => void) | null>(null);
  const setSeek = useCallback((handler: (seconds: number) => void) => { seek.current = handler; }, []);
  return <section className="pp-story">
    <span className="pp-eyebrow">{t("Câu chuyện", "The story")}</span>
    <h3 className="pp-title-sm">{story.title}</h3>
    <NarrationPlayer src={src} duration={duration} paragraphStarts={paragraphStarts} title={story.title} artwork={artwork} onParagraph={setCurrentParagraph} onSeekReady={setSeek}/>
    <details className={`pp-transcript ${currentParagraph === null ? "" : "is-live"}`} open={open}>
      <summary>{t("Đọc lời kể", "Read the story")}</summary>
      {story.paragraphs.map((paragraph, i) => <p key={i} className={currentParagraph === i ? "is-current" : undefined}>
        {currentParagraph === null ? paragraph : <button type="button" title={t("Nghe từ đoạn này", "Play from here")} onClick={() => seek.current?.(paragraphStarts[i])}>{paragraph}</button>}
      </p>)}
    </details>
  </section>;
}

function StationRight({ index, stamp, locale, saved, nextName, onSave, onShare, onNext }: {
  index: number; stamp: PassportStamp; locale: Locale; saved: boolean; nextName: string; onSave: () => void; onShare: () => void; onNext: () => void;
}) {
  const { t } = useLanguage();
  const pieces = reviewPieces(stamp.id, locale);
  const more = learnMore(stamp.id, locale);
  return <div className="pp-leaf is-right">
    <span className="pp-eyebrow">{t("Những gì bạn đã tìm hiểu", "What you discovered")}</span>
    <h3 className="pp-title-sm">{t("Bốn mảnh ghép", "Four pieces")}</h3>
    <ol className="pp-pieces">{pieces.map((piece, i) => <li key={piece.label}>
      <div className="pp-piece-thumb"><Image src={piece.thumb} alt="" fill sizes="76px"/><b>{pad(i + 1)}</b></div>
      <div>
        <span className="pp-piece-label">{piece.label.replace(/^\d+\.\s*/, "")}</span>
        <p className="pp-piece-q">{piece.question}</p>
        <p className="pp-piece-a"><span aria-hidden="true">✓</span>{piece.takeaway}</p>
        <p className="pp-piece-note">{piece.note}</p>
      </div>
    </li>)}</ol>

    <section className="pp-more">
      <h3 className="pp-title-sm">{t("Tìm hiểu thêm", "Learn more")}</h3>
      <div className="pp-stats">{more.stats.map(([value, text]) => <div key={value}><strong>{value}</strong><span>{text}</span></div>)}</div>
      {more.timeline.length > 0 && <><p className="pp-sub">{t("Dòng thời gian", "Timeline")}</p>
        <ol className="pp-timeline">{more.timeline.map(([date, text, key]) => <li key={date} className={key ? "is-key" : undefined}><b>{date}</b><p>{text}</p></li>)}</ol></>}
      <p className="pp-sub">{t("Bạn có biết?", "Did you know?")}</p>
      <div className="pp-facts">{more.facts.map(([title, text]) => <div key={title}><span>{title}</span><p>{text}</p></div>)}</div>
      <p className="pp-sub">{t("Khi quay lại, hãy tìm…", "Next time you visit, look for…")}</p>
      <div className="pp-look">{more.look.map(item => <label key={item}><input type="checkbox"/>{item}</label>)}</div>
    </section>

    <div className="pp-actions">
      <button className="pp-btn pp-btn-ghost" aria-pressed={saved} onClick={onSave}><Heart aria-hidden="true" size={15} fill={saved ? "currentColor" : "none"}/>{saved ? t("Đã lưu trang", "Page saved") : t("Lưu trang", "Save page")}</button>
      <button className="pp-btn pp-btn-ghost" onClick={onShare}><Share2 aria-hidden="true" size={15}/>{t("Chia sẻ con dấu", "Share stamp")}</button>
      <button className="pp-btn pp-btn-primary" onClick={onNext}>{nextName}<ArrowRight aria-hidden="true" size={15}/></button>
    </div>
    <Folio left={t("DINH ĐỘC LẬP", "INDEPENDENCE PALACE")} right={String(index * 2 + 1)}/>
  </div>;
}

function LockedLeft({ index, stamp, locale, isNext }: { index: number; stamp: PassportStamp; locale: Locale; isNext: boolean }) {
  const { t } = useLanguage();
  const checkpoint = getCheckpoints(locale)[index - 1];
  return <div className="pp-leaf is-left is-locked">
    <StationHead index={index} done={false} isNext={isNext}/>
    <div className="pp-stamp-zone">
      <div className="pp-stamp"><Stamp id={stamp.id} locale={locale} empty label={t("Chưa có dấu", "Not stamped yet")}/></div>
      <div><p className="pp-empty-title">{t("Chưa có dấu", "Not stamped yet")}</p><p className="pp-empty-text">{t(`Giải đủ 4 mảnh ghép tại ${checkpoint.name} để nhận con dấu Nº ${stampStyle[stamp.id].no}.`, `Solve all four pieces at ${checkpoint.name} to earn stamp Nº ${stampStyle[stamp.id].no}.`)}</p></div>
    </div>
    <div className="pp-photo"><Image src={checkpoint.photo} alt="" fill sizes="(max-width: 900px) 92vw, 520px"/></div>
    <p className="pp-teaser">“{learningChapters[stamp.id].intro[locale]}”</p>
    <Folio left={`${stampStyle[stamp.id].no} · ${checkpoint.name.toLocaleUpperCase(locale)}`} right={String(index * 2)}/>
  </div>;
}

function LockedRight({ index, stamp, isNext, onPlay }: { index: number; stamp: PassportStamp; isNext: boolean; onPlay: () => void }) {
  const { locale, t } = useLanguage();
  const checkpoint = getCheckpoints(locale)[index - 1];
  const minutes = manifest.tracks[stamp.id][locale].duration;
  return <div className="pp-leaf is-right is-locked">
    <span className="pp-eyebrow">{t("Đang chờ bạn", "Waiting for you")}</span>
    <h3 className="pp-title-sm">{t("Bốn mảnh ghép", "Four pieces")}</h3>
    <ol className="pp-locked-list">{reviewPieces(stamp.id, locale).map((piece, i) => <li key={piece.label}><b>{pad(i + 1)}</b><span>{piece.label.replace(/^\d+\.\s*/, "")}</span><LockKeyhole aria-label={t("Chưa mở", "Locked")} size={15}/></li>)}</ol>
    <p className="pp-hint">{t(
      `Trang này sẽ giữ câu chuyện thuyết minh (${Math.floor(minutes / 60)}:${pad(Math.round(minutes % 60))}), điều bạn tìm hiểu ở từng mảnh ghép và phần tìm hiểu thêm về ${checkpoint.name}. Đáp án được giữ kín cho đến khi bạn tự khám phá.`,
      `This page will keep the narrated story (${Math.floor(minutes / 60)}:${pad(Math.round(minutes % 60))}), what you learn in each piece and more about ${checkpoint.name}. The answers stay hidden until you discover them yourself.`)}</p>
    <div className="pp-actions"><button className={`pp-btn ${isNext ? "pp-btn-primary" : "pp-btn-ghost"}`} onClick={onPlay}>{isNext ? t("Đến trạm này", "Go to this stop") : t("Mở hành trình Dinh", "Open the Palace journey")}<ArrowRight aria-hidden="true" size={15}/></button></div>
    <Folio left={t("DINH ĐỘC LẬP", "INDEPENDENCE PALACE")} right={String(index * 2 + 1)}/>
  </div>;
}

function ClosingStamps({ stamps, locale }: { stamps: PassportStamp[]; locale: Locale }) {
  const { t } = useLanguage();
  const count = stamps.filter(s => s.done).length;
  const last = stamps.map(s => s.at).filter((at): at is string => Boolean(at)).sort().at(-1) ?? null;
  return <div className="pp-leaf is-left">
    <span className="pp-eyebrow">{t("Trang cuối · Năm con dấu", "Last page · Five stamps")}</span>
    <div className="pp-collage">
      {stamps.map(stamp => <div key={stamp.id} className="pp-collage-slot"><Stamp id={stamp.id} locale={locale} empty={!stamp.done} date={stampDate(stamp.at, locale)} label={stamp.done ? t("Đã có dấu", "Stamped") : t("Chưa có dấu", "Not stamped yet")}/></div>)}
      <p className="pp-signature">{count === stamps.length ? t("Hành trình trọn vẹn", "Journey complete") : t(`Còn ${stamps.length - count} ô dấu trống`, `${stamps.length - count} spaces left`)}<b>{count === stamps.length && last ? stampDate(last, locale)?.replace(/·/g, " · ") : t("ĐANG TIẾP DIỄN", "IN PROGRESS")}</b></p>
    </div>
    <Folio left={t("KẾT", "END")} right="12"/>
  </div>;
}

function ClosingSummary({ stamps, onShare, onRestart }: { stamps: PassportStamp[]; onShare: () => void; onRestart: () => void }) {
  const { locale, t } = useLanguage();
  const count = stamps.filter(s => s.done).length;
  const all = count === stamps.length;
  return <div className="pp-leaf is-right pp-closing">
    <span className="pp-eyebrow">{all ? t("Hoàn thành", "Complete") : t("Chưa hoàn thành", "Not complete yet")}</span>
    <h2>{all ? t("Bạn đã hoàn thành 5 trạm", "You completed all 5 stops") : t("Hoàn thành cả 5 trạm để mở trang này", "Complete all 5 stops to open this page")}</h2>
    <blockquote>{stories.stories.bunker[locale].paragraphs[5]}</blockquote>
    <div className="pp-badge-big"><span className={`pp-medal ${all ? "is-on" : ""}`}><Landmark aria-hidden="true" size={26}/></span><div><strong>{t("Nhà thám hiểm Dinh", "Palace explorer")}</strong><span>{all ? t("Đã nhận huy hiệu", "Badge earned") : t(`${count}/5 con dấu · còn ${5 - count} trạm`, `${count}/5 stamps · ${5 - count} stops to go`)}</span></div></div>
    <div className="pp-stats"><div><strong>{count}/5</strong><span>{t("Con dấu", "Stamps")}</span></div><div><strong>{count * 4}</strong><span>{t("Mảnh ghép đã giải", "Pieces solved")}</span></div><div><strong>{count * PALACE_XP}</strong><span>XP</span></div></div>
    <div className="pp-actions">
      <button className="pp-btn pp-btn-primary" disabled={!count} onClick={onShare}><Share2 aria-hidden="true" size={15}/>{t("Chia sẻ hộ chiếu", "Share passport")}</button>
      <button className="pp-btn pp-btn-ghost" onClick={onRestart}>{t("Đọc lại từ trạm đầu", "Read again from the first stop")}</button>
    </div>
    <Folio left={t("DINH ĐỘC LẬP", "INDEPENDENCE PALACE")} right="13"/>
  </div>;
}

function Below({ stamps, game, bookmarks, onOpen }: { stamps: PassportStamp[]; game: PalaceGame; bookmarks: string[]; onOpen: (page: number) => void }) {
  const { locale, t } = useLanguage();
  const checkpoints = getCheckpoints(locale);
  const badges = passportBadges(stamps);
  const runs = game.state?.runs || [];
  const [allRuns, setAllRuns] = useState(false);
  const RUNS_SHOWN = 3;
  const savedPages = stamps.map((stamp, i) => ({ stamp, i })).filter(({ stamp }) => bookmarks.includes(`palace:${stamp.id}`));
  const copy = {
    "first-stamp": { Icon: Compass, title: t("Bước chân đầu tiên", "First footsteps"), text: t("Nhận con dấu đầu tiên", "Earn your first stamp") },
    halfway: { Icon: Flag, title: t("Nửa chặng đường", "Halfway there"), text: t("Có 3 trên 5 con dấu", "Collect 3 of the 5 stamps") },
    "palace-explorer": { Icon: Landmark, title: t("Nhà thám hiểm Dinh", "Palace explorer"), text: t("Đủ 5 con dấu", "Collect all 5 stamps") },
  };
  const when = (iso: string) => formatDate(iso, locale, true);
  return <div className="pp-below">
    <section className="pp-panel" id="pp-badges" aria-labelledby="pp-badges-title">
      <h3 id="pp-badges-title" className="pp-title-sm">{t("Huy hiệu", "Badges")}</h3>
      <div className="pp-badges">{badges.map(badge => { const { Icon, title, text } = copy[badge.id]; return <div key={badge.id} className={badge.earned ? "is-earned" : undefined}>
        <span className={`pp-medal ${badge.earned ? "is-on" : ""}`}><Icon aria-hidden="true" size={22}/></span><strong>{title}</strong><span>{text}</span><small>{badge.earned ? t("Đã nhận", "Earned") : `${badge.progress}/${badge.total}`}</small>
      </div>; })}</div>
    </section>
    <div className="pp-below-side">
      <section className="pp-panel" id="pp-runs" aria-labelledby="pp-runs-title">
        <span className="pp-eyebrow">{t("Nhật ký", "Journal")}</span><h3 id="pp-runs-title" className="pp-title-sm">{t("Các lượt chơi", "Your runs")}</h3>
        {runs.length ? <ol className="pp-runs">{(allRuns ? runs : runs.slice(0, RUNS_SHOWN)).map((run, i) => {
          const visited = stamps.map(s => Boolean(run.visits[s.id]?.completedAt));
          return <li key={run.id}><b>#{runs.length - i}</b><div><strong>{run.status === "completed" ? t("Hoàn thành", "Completed") : run.status === "active" ? t("Đang chơi", "In progress") : t("Lượt đã lưu", "Saved run")}</strong><span>{when(run.startedAt)}</span></div>
            <span className="pp-pips" role="img" aria-label={t(`${visited.filter(Boolean).length} trên 5 trạm`, `${visited.filter(Boolean).length} of 5 stops`)}>{visited.map((on, k) => <i key={k} className={on ? "is-on" : undefined}/>)}</span></li>;
        })}</ol> : null}
        {runs.length > RUNS_SHOWN && <button type="button" className="pp-more-runs" aria-expanded={allRuns} onClick={() => setAllRuns(open => !open)}>{allRuns ? t("Thu gọn", "Show less") : t(`Xem thêm ${runs.length - RUNS_SHOWN} lượt`, `Show ${runs.length - RUNS_SHOWN} more`)}</button>}
        {runs.length ? null : <p className="pp-muted">{t("Chưa có lượt chơi nào. Lượt đầu tiên sẽ xuất hiện ở đây.", "No runs yet. Your first one will appear here.")}</p>}
        <p className="pp-muted">{t("Con dấu được giữ lại kể cả khi bạn bắt đầu một lượt mới.", "Your stamps stay with you even when you start a new run.")}</p>
      </section>
      <section className="pp-panel" id="pp-saved" aria-labelledby="pp-saved-title">
        <span className="pp-eyebrow">{t("Đã lưu", "Saved")}</span><h3 id="pp-saved-title" className="pp-title-sm">{t("Trang bạn muốn đọc lại", "Pages to read again")}</h3>
        {savedPages.length ? <div className="pp-saved">{savedPages.map(({ stamp, i }) => <button key={stamp.id} onClick={() => onOpen(i + 1)}><Heart aria-hidden="true" size={14} fill="currentColor"/>{checkpoints[i].name}</button>)}</div>
          : <p className="pp-muted">{t("Chạm “Lưu trang” ở một trạm để giữ nó ở đây.", "Tap ‘Save page’ on a stop to keep it here.")}</p>}
      </section>
    </div>
  </div>;
}
