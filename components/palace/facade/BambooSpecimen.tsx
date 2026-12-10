import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@/components/UI/LanguageProvider";
import ZoomableImage from "../ZoomableImage";
export default function BambooSpecimen({weight}:{weight:number}){
 const {t}=useLanguage();const id=useId().replaceAll(':','');const reduce=useReducedMotion();
 const illustration = t("Bản vẽ ba cấu kiện rèm đốt trúc, cao khoảng 2,3 m, rộng 0,85 m", "Drawing of three bamboo-inspired screen elements, about 2.3 m high and 0.85 m wide");
 return <figure className="pf-specimen"><figcaption><span>02 / {t("HỒ SƠ VẬT LIỆU", "MATERIAL ARCHIVE")}</span><strong>{t("Thanh thoát như trúc.","The lightness of bamboo.")}</strong></figcaption><ZoomableImage compact large width={360} height={420} alt={illustration}><svg viewBox="0 0 360 420" role="img" aria-label={illustration}>
 <defs><linearGradient id={id}><stop stopColor="#998665"/><stop offset=".3" stopColor="#eee1bd"/><stop offset=".55" stopColor="#cbbb95"/><stop offset="1" stopColor="#847052"/></linearGradient><pattern id={`${id}-grid`} width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#e3d2a4" strokeOpacity=".1"/></pattern></defs>
 <rect width="360" height="420" fill={`url(#${id}-grid)`}/>
 <motion.g animate={{y:reduce?0:weight/100}} transition={{type:'spring',stiffness:240,damping:11}}>{[85,158,231].map((x,i)=><g key={x} opacity={i===1?1:.65}><path d={`M${x} 48q-15 22 0 44t0 44t0 44t0 44t0 44t0 44h38q-15-22 0-44t0-44t0-44t0-44t0-44t0-44Z`} fill={`url(#${id})`}/><path d={`M${x+12} 54v250`} stroke="#f9e8bf" strokeOpacity=".5" strokeWidth="2"/></g>)}</motion.g>
 <g fill="none" stroke="#c5a965" strokeWidth="1"><path d="M57 48V312 M51 54l6-6 6 6 M51 306l6 6 6-6 M76 48H50 M76 312H50 M158 338H196 M164 332l-6 6 6 6 M190 332l6 6-6 6"/><path d="M158 317V347 M196 317V347" strokeOpacity=".5"/></g>
 <g fill="#d7c798" fontFamily="monospace" fontSize="12"><text x="35" y="200" transform="rotate(-90 35 200)">~ 2,3 m</text><text x="177" y="368" textAnchor="middle">~ 0,85 m</text></g>
 <path d="M83 390H276" stroke="#ceb47c" strokeOpacity=".4"/><motion.path d="M83 390H276" stroke="#e8cc7e" strokeWidth="3" initial={false} animate={{pathLength:weight/800}}/>
 </svg></ZoomableImage><div className="pf-specimen-foot"><span>{t("CẤU KIỆN MẶT ĐỨNG", "FAÇADE ELEMENT")}</span><b>{weight} KG</b></div></figure>;
}
