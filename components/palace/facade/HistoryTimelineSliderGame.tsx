"use client";
import QuestionPrompt from "../QuestionPrompt";
import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowUp, ArrowDown, GripVertical, Landmark, Plane, DraftingCompass, Flag } from "lucide-react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { facadeAssets, timeline, timelineYears } from "@/lib/palace/facade-content";
import { SheetActions } from "../SheetActions";
import { SheetFeedback } from "../SheetMotion";
import type { GameProps } from "./shared";
import { useTouchDrag } from "./useTouchDrag";
export function ThenNowComparison() {
  const { t } = useLanguage();
  const [split, setSplit] = useState(50);
  return <div className="pf-compare-wrap"><h3>{t("Một địa điểm. Hai diện mạo.", "One site. Two appearances.")}</h3>
    <div className="pf-compare palace-image-frame palace-image-frame--observation">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={facadeAssets.front} alt={t("Dinh Độc Lập hiện tại", "Independence Palace today")} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={facadeAssets.then} alt={t("Ảnh tư liệu Dinh Norodom", "Archive photograph of Norodom Palace")} style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} />
      <span className="pf-compare-then">{t("DINH NORODOM · 1868", "NORODOM PALACE · 1868")}</span><span className="pf-compare-now">{t("DINH ĐỘC LẬP · 1966 — NAY", "INDEPENDENCE PALACE · 1966 — NOW")}</span>
      <span className="pf-compare-divider" style={{ left: `${split}%` }} aria-hidden="true"><b>‹ | ›</b></span>
      <input type="range" min={0} max={100} value={split} aria-label={t("So sánh ảnh Xưa–Nay", "Compare Then–Now photographs")} onChange={e => setSplit(Number(e.target.value))} />
    </div><p className="pf-caption">{t("1868: năm khởi công · Hai ảnh khác góc chụp.", "1868: construction began · Different photo viewpoints.")}</p>
    
  </div>;
}
export default function HistoryTimelineSliderGame({ solved, busy, onSubmit, knowledge, order, onOrder }: GameProps & { order: number[]; onOrder: (n: number[]) => void }) {
  const { locale, t } = useLanguage();
  const [selected, setSelected] = useState<number | null>(null);
  const [wrong, setWrong] = useState(false);
  const dragged = useRef<number | null>(null);
  const icons=[Landmark,Plane,DraftingCompass,Flag];
  const rows = solved ? [0, 1, 2, 3] : order;
  function swap(a: number, b: number) { if (busy || solved) return; const next = [...order]; [next[a], next[b]] = [next[b], next[a]]; onOrder(next); setSelected(null); setWrong(false); }
  const touch = useTouchDrag(swap);
  return <div className={`pf-timeline-game pf-craft-layout ${solved ? "is-result" : "is-play"}`}><div className="pf-craft-visual">{solved?<ThenNowComparison/>:<figure className="pf-archive-card station-source-frame"><Image className="palace-image-frame palace-image-frame--observation" width={1000} height={700} src={facadeAssets.then} alt={t("Dinh Norodom trước đây", "The former Norodom Palace")}/><figcaption><span>03 / {t("DÒNG CHẢY THỜI GIAN", "THE PASSAGE OF TIME")}</span><h3>{t("Cùng một nơi. Hai diện mạo.", "One place. Two identities.")}</h3><p>{t("Từ Dinh Norodom đến Dinh Độc Lập, mỗi biến cố mở ra một chương mới.", "From Norodom to Independence Palace, each turning point begins another chapter.")}</p></figcaption></figure>}</div><div className="pf-craft-interaction">
    {!solved && <QuestionPrompt index={3} total={4}
      question={t("Sắp xếp 4 dấu mốc theo thứ tự từ cũ đến mới.", "Order the four milestones from earliest to latest.")}
      hint={t("Chạm hai thẻ để đổi chỗ.", "Tap two cards to swap.")}/>}
    {!solved && <ol className="pf-timeline">{rows.map((item, pos) => <li key={item} data-position={pos} data-pf-drop-index={pos} className={`${selected === pos ? "is-selected" : ""} ${touch.dragging === pos ? "is-dragging" : ""} ${wrong && item !== pos ? "is-wrong" : ""}`} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (dragged.current !== null) swap(dragged.current, pos); dragged.current = null; }}>
      <span className="pf-event-index">{solved ? timelineYears[item] : `0${pos + 1}`}</span>
      <button className="pf-event" disabled={busy || solved} draggable={!busy && !solved} onPointerDown={e => touch.onPointerDown(pos, e)} onPointerMove={touch.onPointerMove} onPointerUp={touch.onPointerUp} onPointerCancel={touch.onPointerCancel} onDragStart={e => { dragged.current = pos; e.dataTransfer.setData("text/plain", String(pos)); }} onDragEnd={() => { dragged.current = null; }} aria-pressed={selected === pos} onClick={() => { if (touch.consumeClick()) return; if (selected === null) setSelected(pos); else if (selected === pos) setSelected(null); else swap(selected, pos); }}><span className="pf-event-symbol">{(() => {if(item===3)return <svg width="24" height="22" viewBox="0 0 32 26" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="15" width="26" height="8" rx="4"/><path d="M6 15l3-6h12l5 6M13 9V5h7v4M20 6h10"/>{[9,16,23].map(x=><circle key={x} cx={x} cy="19" r="2"/>)}</svg>;const Icon=icons[item];return <Icon size={20}/>;})()}</span><span>{timeline[item][locale]}</span><GripVertical aria-hidden="true" size={14} /></button>
      {!solved && <div className="pf-event-move"><button aria-label={`${t("Đưa lên", "Move up")}: ${timeline[item][locale]}`} disabled={busy || pos === 0} onClick={() => swap(pos, pos - 1)}><ArrowUp aria-hidden="true" size={16} /></button><button aria-label={`${t("Đưa xuống", "Move down")}: ${timeline[item][locale]}`} disabled={busy || pos === 3} onClick={() => swap(pos, pos + 1)}><ArrowDown aria-hidden="true" size={16} /></button></div>}
    </li>)}</ol>}
    {!solved && <SheetActions busy={busy}>
      {wrong && <SheetFeedback detail={t("Những thẻ có dấu chấm than chưa đúng vị trí. Dinh cũ có trước biến cố 1962; Dinh mới được khánh thành sau đó.", "Cards marked with an exclamation are misplaced. The old Palace predates the 1962 bombing; the new Palace opened afterwards.")} onDismiss={() => setWrong(false)}/>}
      <button className="pf-primary" disabled={busy} onClick={async () => { const ok = await onSubmit(order); setWrong(ok === false); }}>{busy ? t("Đang kiểm tra…", "Checking…") : t("Kiểm tra dòng thời gian", "Check the timeline")}</button></SheetActions>}
    {solved&&<div className="pf-comparison-facts"><article><small>{t("XƯA", "THEN")}</small><h4>Dinh Norodom</h4><span>1868 — 1962</span><p>{t("Công trình thời Pháp thuộc, bị ném bom sập một phần cánh trái vào tháng 2/1962.", "The French-colonial building was partly destroyed in the February 1962 bombing.")}</p></article><article><small>{t("NAY", "NOW")}</small><h4>Dinh Độc Lập</h4><span>{t("1966 — Nay", "1966 — Today")}</span><p>{t("Ngô Viết Thụ kiến tạo diện mạo mới trên nền đất cũ, giao thoa hiện đại và văn hóa Á Đông.", "Ngô Viết Thụ’s new design on the same site blends modernism and East Asian culture.")}</p></article></div>}
    {knowledge}
  </div></div>;
}
