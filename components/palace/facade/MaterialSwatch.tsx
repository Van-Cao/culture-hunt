import { useId } from "react";
export default function MaterialSwatch({index}:{index:number}){
 const id=useId().replaceAll(':','');
 return <svg className="pf-material-swatch" viewBox="0 0 40 48" aria-hidden="true"><defs><pattern id={id} width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill={['#936344','#c9c4b6','#c3ccca','#c8c2b4'][index]}/>{index===0?<path d="M0 2q6 6 12 0M0 9q6-5 12 0" stroke="#68402b" fill="none"/>:index===1?<g fill="#969184"><circle cx="3" cy="4" r="1"/><circle cx="10" cy="9" r="1.4"/><circle cx="9" cy="2" r=".6"/></g>:index===2?<path d="M0 0L12 12M-6 0L6 12M6 0L18 12" stroke="#edf1ea" strokeWidth="3"/>:<path d="M0 1 7 5 4 9 12 12M9 0 8 3 12 6" stroke="#8b887e" fill="none"/>}</pattern></defs><rect width="40" height="48" rx="4" fill={`url(#${id})`}/></svg>;
}
