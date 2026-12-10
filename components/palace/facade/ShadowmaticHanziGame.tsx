"use client";
import QuestionPrompt from "../QuestionPrompt";
import { useRef, useState, type PointerEvent } from "react";
import { useSpring, useReducedMotion } from "framer-motion";
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Hand, Move } from "lucide-react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { hanzi } from "@/lib/palace/facade-content";
import { normalizeAngle, shadowDistance, isShadowAligned } from "@/lib/palace/shadow-alignment";
import PalaceVectorScene from "./PalaceVectorScene";
import { descriptions } from "./hanzi-descriptions";
import type { GameProps } from "./shared";

export default function ShadowmaticHanziGame({solved,busy,onSubmit,knowledge,angles,onAngles,viewed,onViewed}:GameProps&{angles:[number,number];onAngles:(v:[number,number])=>void;viewed:number;onViewed:(v:number)=>void}){
 const {t}=useLanguage();const reduce=useReducedMotion();
 const [touched,setTouched]=useState(false);const [snapping,setSnapping]=useState(false);
 const raw=useRef<[number,number]>(solved?[0,0]:angles);
 const x=useSpring(solved?0:angles[0],{stiffness:210,damping:28,mass:.55});
 const y=useSpring(solved?0:angles[1],{stiffness:210,damping:28,mass:.55});
 const drag=useRef<{x:number;y:number;angles:[number,number]}|null>(null);const pending=useRef(false);
 const current=solved||snapping?[0,0]:angles;
 async function rotate(ax:number,ay:number){
  if(solved||busy||pending.current)return;
  setTouched(true);raw.current=[ax,ay];const next:[number,number]=[normalizeAngle(ax),normalizeAngle(ay)];onAngles(next);
  if(reduce){x.jump(ax);y.jump(ay);}else{x.set(ax);y.set(ay);}
  const answer:[number,number]=[Math.round(next[0]),Math.round(next[1])];
  if(isShadowAligned(...next)&&isShadowAligned(...answer)){
   pending.current=true;setSnapping(true);
   // Nearest equivalent revolution: no 360-degree jump across the wrap seam.
   x.set(ax-next[0]);y.set(ay-next[1]);
   const ok=await onSubmit(answer);
   if(ok){raw.current=[0,0];onAngles([0,0]);}else{x.set(ax);y.set(ay);}
   setSnapping(false);pending.current=false;
  }
 }
 function down(e:PointerEvent<HTMLElement>){if(solved||busy)return;e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,angles:[...raw.current]};setTouched(true);}
 function move(e:PointerEvent<HTMLElement>){if(drag.current)void rotate(drag.current.angles[0]-(e.clientY-drag.current.y)*.5,drag.current.angles[1]+(e.clientX-drag.current.x)*.5);}
 function stop(){drag.current=null;}
 const convergence=Math.round(Math.max(0,1-shadowDistance(current[0],current[1])/Math.hypot(180,180))*100);
 return <div className={`pf-hanzi pf-craft-layout pf-shadow-360 ${solved ? "is-result" : "is-play"}`}><div className="pf-craft-visual"><div className="pf-scene-heading"><span>01 / {t("CHIẾU ẢNH DI SẢN","HERITAGE SHADOWS")}</span><i>{t("Tìm lại hình hài của Dinh","Find the Palace in the shadows")}</i></div>
  <div className={`pf-vector-stage pf-lantern-stage palace-image-frame ${solved?'is-illuminated':''}`} onPointerDown={down} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}>
   <PalaceVectorScene x={x} y={y} selected={viewed} solved={solved} label={t("Bốn lớp kiến trúc Dinh Độc Lập trong cùng hệ tọa độ", "Four Independence Palace architecture layers in one coordinate system")}/>
   {!touched&&!solved&&<span className="pf-vector-hint"><Hand aria-hidden="true" size={19}/>{t("Kéo tự do theo mọi hướng","Drag freely in any direction")}</span>}
   {solved&&<span className="pf-golden-sweep" aria-hidden="true"/>}
  </div><div className="pf-scene-caption">{t("Bốn lớp kiến trúc. Một điểm hội tụ.","Four architectural layers. One point of convergence.")}</div></div>
  <div className="pf-craft-interaction">{!solved && <QuestionPrompt index={1} total={4}
    question={t("Xoay các lớp bóng: hình hài nào của Dinh đang ẩn trong đó?", "Rotate the shadows: which form of the Palace is hidden inside?")}
    hint={t("Kéo ngang để xoay, kéo dọc để nghiêng.", "Drag sideways to turn, vertically to tilt.")}/>}
   {solved?<><div className="pf-hanzi-tabs" role="group" aria-label={t("Sáu chữ kiến trúc","Six architectural characters")}>{hanzi.map((h,i)=><button key={h.name} aria-pressed={viewed===i} onClick={()=>onViewed(i)}><b lang="zh">{h.glyph}</b><span>{h.name}</span></button>)}</div><p className="pf-one-line" aria-live="polite">{t(descriptions[viewed][0],descriptions[viewed][1])}</p></>:<>
    <div className="pf-trackball-panel"><div className="pf-trackball" role="group" tabIndex={busy?-1:0} aria-label={t("La bàn hai trục; dùng bốn phím mũi tên","Two-axis trackball; use the four arrow keys")} onPointerDown={down} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onKeyDown={e=>{const [ax,ay]=raw.current;if(e.key.startsWith('Arrow')){e.preventDefault();void rotate(ax+(e.key==='ArrowUp'?6:e.key==='ArrowDown'?-6:0),ay+(e.key==='ArrowRight'?6:e.key==='ArrowLeft'?-6:0));}}}>
      <span className="pf-trackball-orbit"/><span className="pf-trackball-cross"/><Move aria-hidden="true" size={16} className="pf-trackball-center"/><i className="pf-trackball-dot" style={{left:`${50+current[1]/180*37}%`,top:`${50-current[0]/180*37}%`}}/>
    </div><div className="pf-axis-controls">{[0,1].map(axis=><div key={axis} className="pf-axis-row"><span>{axis===0?'X':'Y'}</span><button disabled={busy} aria-label={axis===0?t("Giảm góc X","Decrease X angle"):t("Giảm góc Y","Decrease Y angle")} onClick={()=>void rotate(raw.current[0]+(axis===0?-6:0),raw.current[1]+(axis===1?-6:0))}>{axis===0?<ArrowDown aria-hidden="true" size={16}/>:<ArrowLeft aria-hidden="true" size={16}/>}</button><output aria-label={axis===0?t("Góc X","X angle"):t("Góc Y","Y angle")}>{Math.round(current[axis])}°</output><button disabled={busy} aria-label={axis===0?t("Tăng góc X","Increase X angle"):t("Tăng góc Y","Increase Y angle")} onClick={()=>void rotate(raw.current[0]+(axis===0?6:0),raw.current[1]+(axis===1?6:0))}>{axis===0?<ArrowUp aria-hidden="true" size={16}/>:<ArrowRight aria-hidden="true" size={16}/>}</button></div>)}</div></div>
    <div className="pf-alignment-meter" role="progressbar" aria-label={t("Độ hội tụ","Convergence")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={convergence}><span style={{width:`${convergence}%`}}/><b>{convergence}%</b><small>{t("hội tụ ánh sáng","light convergence")}</small></div>
   </>}{knowledge}
  </div>
 </div>;
}
