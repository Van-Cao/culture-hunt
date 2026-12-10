"use client";
import QuestionPrompt from "../QuestionPrompt";
import Image from "next/image";
import { useRef, useState } from "react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { facadeAssets, facadeQuestions } from "@/lib/palace/facade-content";
import { SheetActions } from "../SheetActions";
import { SheetFeedback } from "../SheetMotion";
import type { GameProps } from "./shared";
import { useTouchDrag } from "./useTouchDrag";
export default function NewspaperFillGame({ solved, busy, onSubmit, knowledge, slots, onSlots }: GameProps & { slots: (number | null)[]; onSlots: (n: (number | null)[]) => void }) {
  const { locale, t } = useLanguage();
  const [stamp, setStamp] = useState<number | null>(null);
  const [slot, setSlot] = useState(0);
  const [wrong, setWrong] = useState(false);
  const dragged = useRef<number | null>(null);
  const q = facadeQuestions[3];
  const values = solved ? [0, 1] : slots;
  function fill(index: number, value: number) {
    if (busy || solved) return;
    const next = slots.map(v => v === value ? null : v); next[index] = value;
    onSlots(next); setStamp(null); setWrong(false); setSlot(index === 0 ? 1 : 0);
  }
  const touch = useTouchDrag((value, index) => fill(index, value));
  function blank(index: number) { return <button data-pf-drop-index={index} className={`pf-blank ${slot === index ? "is-selected" : ""} ${values[index] !== null ? "is-filled" : ""}`} aria-label={`${q.prompts![locale][index]}: ${values[index] === null ? t("chưa điền", "empty") : q.answers[locale][values[index]!]}`} disabled={busy || solved} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (dragged.current !== null) fill(index, dragged.current); dragged.current = null; }} onClick={() => { if (stamp !== null) fill(index, stamp); else { setSlot(index); if (slots[index] !== null) { const next = [...slots]; next[index] = null; onSlots(next); } } }}>{values[index] === null ? `[ ${q.prompts![locale][index]} ]` : q.answers[locale][values[index]!]}</button>; }
  return <div className={`pf-newspaper-game ${solved ? "is-result" : "is-play"}`}>
    <article className="pf-newspaper"><header><span>{t("BẢN TIN DI SẢN", "HERITAGE BULLETIN")}</span><span>{t("SỐ ĐẶC BIỆT", "SPECIAL EDITION")}</span></header><div className="pf-newspaper-columns"><figure className="pf-press-photo station-source-frame"><Image className="palace-image-frame palace-image-frame--observation" width={1000} height={705} src={facadeAssets.gate} alt={t("Tư liệu xe tăng trước cổng Dinh, ngày 30/4/1975", "Archive photograph of tanks at the Palace gates, 30 April 1975")}/><figcaption>{t("Tư liệu: Khoảnh khắc lịch sử tại cổng Dinh Độc Lập, trưa 30/4/1975.", "Archive: a historic moment at Independence Palace gates, midday on 30 April 1975.")}</figcaption><div className="pf-press-folio">SAIGON / 1975<span>04 / 04</span></div></figure><div className="pf-press-copy"><span className="pf-section-label">{t("SÀI GÒN · TƯ LIỆU LỊCH SỬ", "SAIGON · HISTORICAL ARCHIVE")}</span>{solved ? <h3>{t("Thời khắc lịch sử trước cổng Dinh Độc Lập", "A historic moment at the Palace gates")}</h3> : <QuestionPrompt index={4} total={4}
      question={t("Thời khắc lịch sử trước cổng Dinh Độc Lập", "A historic moment at the Palace gates")}
      hint={t("Chạm ô trống, rồi chọn một tem.", "Tap a blank, then choose a stamp.")}/>}<div className="pf-newspaper-rule" /><p>{t("Trưa ngày ", "At midday on ")}{blank(0)}{t(", chiếc xe tăng số hiệu ", ", tank number ")}{blank(1)}{t(" đã húc đổ cổng chính tiến vào khuôn viên Dinh Độc Lập, mở ra bước ngoặt lịch sử thống nhất đất nước.", " broke through the main gate into the Palace grounds, marking a turning point in the country’s reunification.")}</p><footer>{t("Bản tin tái dựng · 1975", "Reconstructed bulletin · 1975")}</footer>    {!solved && <><div className="pf-stamps" role="group" aria-label={t("Tem bản tin", "Bulletin stamps")}>{q.answers[locale].map((label, i) => <button key={i} className={touch.dragging === i ? "is-dragging" : ""} onPointerDown={e => touch.onPointerDown(i, e)} onPointerMove={touch.onPointerMove} onPointerUp={touch.onPointerUp} onPointerCancel={touch.onPointerCancel} draggable={!busy && !slots.includes(i)} disabled={busy || slots.includes(i)} aria-pressed={stamp === i} onDragStart={e => { dragged.current = i; e.dataTransfer.setData("text/plain", String(i)); setStamp(i); }} onDragEnd={() => { dragged.current = null; }} onClick={() => { if (!touch.consumeClick()) fill(slot, i); }}>{label}</button>)}</div><SheetActions busy={busy}>{wrong && <SheetFeedback detail={q.hint[locale]} onDismiss={() => setWrong(false)}/>}<button className="pf-primary" disabled={busy || slots.some(v => v === null)} onClick={async () => { const ok = await onSubmit(slots as number[]); setWrong(ok === false); if(ok===false)onSlots(slots.map((v,i)=>v===i?v:null)); }}>{busy ? t("Đang kiểm tra…", "Checking…") : t("Xác nhận bản tin", "Confirm bulletin")}</button></SheetActions></>}
    </div></div>{solved&&<span className="pf-verified-stamp">{t("ĐÃ XÁC THỰC", "VERIFIED")}</span>}</article>{knowledge}

  </div>;
}
