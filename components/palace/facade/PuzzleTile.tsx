import { forwardRef, type CSSProperties } from "react";
import { Check } from "lucide-react";
import { facadeAssets } from "@/lib/palace/facade-content";

const PuzzleTile=forwardRef<HTMLButtonElement,{index:number;topic:string;open:boolean;phase:'locate'|'turn'|null;disabled:boolean;label:string;onClick:()=>void;image?:string}>(function PuzzleTile({index,topic,open,phase,disabled,label,onClick,image=facadeAssets.front},ref){
 return <button ref={ref} className={`pf-tile pf-real-tile ${open?'is-open':''} ${phase==='locate'?'is-locating':''} ${phase==='turn'?'is-turning':''}`} data-piece={index} data-flip-phase={phase||'idle'} disabled={disabled} aria-label={label} onClick={onClick} style={{'--pf-piece-image':`url('${image}')`,'--pf-piece-position':`${index%2*100}% ${index<2?0:100}%`,'--pf-piece-x':`${index%2*-100}%`,'--pf-piece-y':index<2?'0%':'-100%'} as CSSProperties}>
  <span className="pf-tile-rotor" style={{transform:`rotateY(${open||phase==='turn'?180:0}deg)`}}>
   <span className="pf-tile-front"><b>0{index+1}</b><span>{topic}</span></span>
   <span className="pf-tile-back">{/* eslint-disable-next-line @next/next/no-img-element */}
    <img className="pf-tile-photo" src={image} alt="" draggable={false}/><span className="pf-tile-number">0{index+1} <Check aria-hidden="true" size={12}/></span></span>
  </span>
  {phase==='turn'&&<span className="pf-flip-shimmer" aria-hidden="true"/>}
 </button>;
});
export default PuzzleTile;
