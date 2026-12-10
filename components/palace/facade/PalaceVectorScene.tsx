import { memo, useId } from "react";
import { motion, useTransform, useReducedMotion, type MotionValue } from "framer-motion";
import PalaceArchitecture from "./PalaceArchitecture";
import { characterStrokes } from "./palace-geometry";

function ShadowLayer({x,y,index,prefix}:{x:MotionValue<number>;y:MotionValue<number>;index:number;prefix:string}){
 const transform=useTransform([x,y],values=>{
  const ax=Number(values[0]),ay=Number(values[1]),rx=ax*Math.PI/180,ry=ay*Math.PI/180;
  const tx=Math.sin(ry)*[85,-65,50,-95][index]+Math.sin(rx)*[12,32,-14,20][index];
  const ty=Math.sin(rx)*[60,-40,-75,48][index]+Math.sin(ry)*[12,-15,22,9][index];
  const turn=Math.sin(ry)*[48,-35,65,-25][index]+Math.sin(rx)*[25,40,-22,-38][index];
  return `translate(${tx}px,${ty}px) rotate(${turn}deg) scale(${.78+.22*Math.cos(ry)},${.78+.22*Math.cos(rx)})`;
 });
 const blur=useTransform([x,y],v=>`blur(${Math.min(2.2,Math.hypot(Math.sin(Number(v[0])*Math.PI/360),Math.sin(Number(v[1])*Math.PI/360))*1.8)}px)`);
 return <motion.g className="pf-ink-layer" data-layer={index} style={{transform,filter:blur,transformOrigin:"400px 250px"}}><PalaceArchitecture index={index} ink="#15221b" prefix={prefix}/></motion.g>;
}
function PalaceVectorScene({x,y,selected=0,solved=false,label}:{x:MotionValue<number>;y:MotionValue<number>;selected?:number;solved?:boolean;label:string}){
 const id=useId().replaceAll(':','');const reduced=useReducedMotion();
 return <svg className={`pf-vector-scene pf-detailed-elevation ${solved?'is-solved':''}`} viewBox="0 0 800 500" role="img" aria-label={label}>
  <defs>
   <radialGradient id={`${id}-paper`}><stop stopColor="#fff4d9"/><stop offset=".72" stopColor="#e5c787"/><stop offset="1" stopColor="#586245"/></radialGradient>
   <linearGradient id={`${id}-sky`} x2="0" y2="1"><stop stopColor="#0b1d15"/><stop offset="1" stopColor="#274b35"/></linearGradient>
   <linearGradient id={`${id}-stone`} x2="0" y2="1"><stop stopColor="#f2ead8"/><stop offset=".6" stopColor="#e1d6bf"/><stop offset="1" stopColor="#b4a68a"/></linearGradient>
   <linearGradient id={`${id}-glass`} x2="1" y2="1"><stop stopColor="#1a3429"/><stop offset=".5" stopColor="#263e30"/><stop offset="1" stopColor="#10251e"/></linearGradient>
   <radialGradient id={`${id}-water`}><stop stopColor="#597f67"/><stop offset="1" stopColor="#234a37"/></radialGradient>
   <radialGradient id={`${id}-halo`}><stop stopColor="#e7c77f" stopOpacity=".2"/><stop offset="1" stopColor="#e7c77f" stopOpacity="0"/></radialGradient>
   <filter id={`${id}-glow`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <rect width="800" height="500" fill={`url(#${id}-paper)`}/>
  <motion.rect width="800" height="500" fill={`url(#${id}-sky)`} initial={false} animate={{opacity:solved?1:0}} transition={{duration:reduced?0:.7}}/>
  <motion.g data-scene="shadows" initial={false} animate={{opacity:solved?0:1}} transition={{duration:reduced?0:.65}}>{[0,1,2,3].map(i=><ShadowLayer key={i} x={x} y={y} index={i} prefix={id}/>)}</motion.g>
  <motion.g data-scene="elevation" initial={false} animate={{opacity:solved?1:0}} transition={{duration:reduced?0:.7}}>
   <ellipse cx="400" cy="255" rx="350" ry="240" fill={`url(#${id}-halo)`}/>
   <g className="pf-vector-cloud" fill="#829581" opacity=".12"><path d="M30 112Q150 79 266 112Q154 124 30 112M530 81Q620 49 754 81Q630 90 530 81"/></g>
   <ellipse cx="400" cy="435" rx="380" ry="65" fill="#1d4533"/>
   <g className="pf-vector-building">{[0,3,1,2].map(i=><PalaceArchitecture key={i} index={i} prefix={id}/>)}</g>
  </motion.g>
  {solved&&<g className="pf-vector-strokes" fill="none" stroke="#f2c94c" strokeLinecap="round" strokeLinejoin="round" filter={`url(#${id}-glow)`} data-character={selected}>
   {characterStrokes[selected].map((stroke,i)=><motion.path key={`${selected}-${i}`} className="pf-calligraphy-stroke" d={stroke.d} strokeWidth={stroke.width} initial={reduced?false:{pathLength:0,opacity:.5}} animate={{pathLength:1,opacity:1}} transition={{duration:reduced?0:.55,delay:reduced?0:i*.04,ease:'easeOut'}}/>)}
  </g>}
  <g className="pf-golden-motes" fill="#f7d67f" aria-hidden="true">{[0,1,2,3,4,5].map(i=><circle key={i} cx={75+i*124} cy={80+(i%3)*110} r={i%2?1.6:1} style={{animationDelay:`${-i*1.7}s`}}/>)}</g>
 </svg>;
}
export default memo(PalaceVectorScene);
