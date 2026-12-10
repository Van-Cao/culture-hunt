"use client";
import { useRef, useState } from "react";
export default function WeightRuler({value,onChange,disabled,label}:{value:number;onChange:(v:number)=>void;disabled:boolean;label:string}) {
  const root=useRef<HTMLDivElement>(null);
  const [position,setPosition]=useState<number|null>(null);
  const dragging=useRef(false);
  function at(x:number){if(disabled)return;const box=root.current!.getBoundingClientRect();setPosition(Math.max(0,Math.min(100,(x-box.left)/box.width*100)));onChange(Math.max(50,Math.min(800,50+Math.round((x-box.left)/box.width*15)*50)));}
  return <div ref={root} className="pf-custom-ruler" role="slider" tabIndex={disabled?-1:0} aria-label={label} aria-valuemin={50} aria-valuemax={800} aria-valuenow={value} aria-valuetext={`${value} kg`} aria-disabled={disabled}
    onPointerDown={e=>{if(disabled)return;e.preventDefault();dragging.current=true;e.currentTarget.setPointerCapture(e.pointerId);at(e.clientX);}} onPointerMove={e=>{if(dragging.current)at(e.clientX);}}
    onPointerUp={()=>{dragging.current=false;setPosition(null);}} onPointerCancel={()=>{dragging.current=false;setPosition(null);}}
    onKeyDown={e=>{if(disabled)return;const next=e.key==='Home'?50:e.key==='End'?800:e.key==='ArrowLeft'?value-50:e.key==='ArrowRight'?value+50:null;if(next!==null){e.preventDefault();onChange(Math.max(50,Math.min(800,next)));}}}>
    <div className="pf-ruler-ticks" aria-hidden="true">{Array.from({length:16},(_,i)=><span key={i}><i className={(i+1)%2===0?"is-major":""}/>{(i+1)%2===0&&<small>{50+i*50}</small>}</span>)}</div><span className="pf-ruler-cursor" style={{left:`${position??(value-50)/750*100}%`,transition:position===null?"left .22s cubic-bezier(.2,.8,.2,1)":"none"}} aria-hidden="true">▼</span>
  </div>;
}
