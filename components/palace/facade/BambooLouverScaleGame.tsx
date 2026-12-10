"use client";
import {useState} from "react";
import QuestionPrompt from "../QuestionPrompt";
import {Minus,Plus} from "lucide-react";
import {useLanguage} from "@/components/UI/LanguageProvider";
import {facadeQuestions} from "@/lib/palace/facade-content";
import { SheetFeedback } from "../SheetMotion";
import { SheetActions } from "../SheetActions";
import type {GameProps} from "./shared";
import MaterialSwatch from "./MaterialSwatch";
import BambooSpecimen from "./BambooSpecimen";
import WeightRuler from "./WeightRuler";
function Motorcycle(){return <svg viewBox="0 0 60 36" width="42" height="30" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M20 12h13l6 8H20Z" fill="currentColor" fillOpacity=".2"/><path d="M17 9h14M27 20v7h8M31 29h11" strokeWidth="3"/><circle cx="12" cy="26" r="8"/><circle cx="48" cy="26" r="8"/><path d="M12 26 23 12H37L48 26M21 26h15l-6-14M35 7h6l7 19M16 10h13M25 12l-4 14"/></svg>;}
export default function BambooLouverScaleGame({solved,busy,onSubmit,knowledge,material,weight,onMaterial,onWeight}:GameProps&{material:number|null;weight:number;onMaterial:(n:number)=>void;onWeight:(n:number)=>void}){
 const {t,locale}=useLanguage();const [wrong,setWrong]=useState(false);const [badMaterial,setBadMaterial]=useState<{ index: number; attempt: number } | null>(null);const ready=material===1||solved;const value=solved?400:weight;
 function change(n:number){onWeight(n);setWrong(false);}
 return <div className={`pf-scale-game pf-craft-layout ${solved ? "is-result" : "is-play"}`}>
 <div className="pf-craft-visual"><BambooSpecimen weight={ready ? value : 50}/></div>
 <div className="pf-craft-interaction">
 {solved ? knowledge : <>
 <QuestionPrompt index={2} total={4}
  question={ready ? t("Một cấu kiện rèm nặng khoảng bao nhiêu ký?", "Roughly how much does one screen element weigh?") : t("Rèm ‘đốt trúc’ trên mặt tiền Dinh được làm từ vật liệu gì?", "What are the façade’s ‘bamboo’ screens made of?")}/>
 {!ready ? <><div className="pf-materials">{facadeQuestions[1].answers[locale].map((name,i)=><button key={badMaterial?.index === i ? `${i}-${badMaterial.attempt}` : i} disabled={busy} className={`pf-material material-${i} ${badMaterial?.index===i?'is-wrong':''}`} onClick={()=>{if(i===1)onMaterial(i);else setBadMaterial(previous => ({ index: i, attempt: (previous?.attempt ?? 0) + 1 }));}}><MaterialSwatch index={i}/>{name}</button>)}</div>
 {badMaterial && <SheetActions busy={busy}><SheetFeedback key={badMaterial.attempt}
   detail={t("Nghe tên ‘rèm hoa đá’ hay nhìn thanh thoát như tre rất dễ nhầm, nhưng đây là một vật liệu xây dựng cực kỳ quen thuộc đấy!", "The name suggests stone and the graceful shape suggests bamboo, but this is a very familiar construction material.")}
   onDismiss={() => setBadMaterial(null)}/></SheetActions>}
 </> : <><output className="pf-weight">{value}<small> KG</small></output><div className="pf-weight-controls"><button disabled={busy||solved||weight<=50} aria-label={t("Giảm 50 kg","Decrease by 50 kg")} onClick={()=>change(weight-50)}><Minus aria-hidden="true" size={18}/></button><WeightRuler value={value} onChange={change} disabled={busy||solved} label={t("Khối lượng ước lượng","Estimated weight")}/><button disabled={busy||solved||weight>=800} aria-label={t("Tăng 50 kg","Increase by 50 kg")} onClick={()=>change(weight+50)}><Plus aria-hidden="true" size={18}/></button></div><div className="pf-motorcycle-row" aria-hidden="true">{Array.from({length:Math.max(1,Math.ceil(value/100))},(_,i)=><span key={i} style={{opacity:i>=Math.floor(value/100)?.4:1}}><Motorcycle/></span>)}</div><p className="pf-one-line">≈ {value/100} {t("xe máy", "motorbikes")} <span className="pf-mobile-motorcycle"><Motorcycle/></span><small>{t("(100 kg/xe)","(100 kg each)")}</small></p>{!solved&&<SheetActions busy={busy}>{wrong && <SheetFeedback detail={t("Nặng hơn 300 kg và nhẹ hơn 500 kg đấy! Thử chỉnh lại nhé.", "Heavier than 300 kg and lighter than 500 kg! Adjust your estimate.")} onDismiss={() => setWrong(false)} />}<button className="pf-primary" disabled={busy} onClick={async()=>{setWrong(false);setWrong(await onSubmit([material!,weight])===false);}}>{busy?t("Đang kiểm tra…","Checking…"):t("Chốt ước lượng","Confirm estimate")}</button></SheetActions>}</>}
 </>}</div></div>;
}
