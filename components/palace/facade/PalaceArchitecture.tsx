import { elevation as e } from "./palace-geometry";
/** The same four components are drawn as ink before solving and stone afterwards. */
export default function PalaceArchitecture({index,ink,prefix}:{index:number;ink?:string;prefix:string}){
 const stone=ink||`url(#${prefix}-stone)`;const shadow=ink||"#b9ad91";const pale=ink||"#f2ead8";
 if(index===0)return <g>
  <path d="M130 218H670V346H130Z" fill={shadow}/>
  {[0,1].map(row=><g key={row}>{Array.from({length:23},(_,i)=>{const x=144+i*23;const y=230+row*62;return <g key={i}><rect x={x} y={y} width="15" height="44" fill={ink||`url(#${prefix}-glass)`}/>{!ink&&<><path d={`M${x+2} ${y+2}v38M${x+7} ${y+2}v38`} stroke="#abaf92" strokeWidth=".7" opacity=".45"/><rect x={x+2} y={y+3} width="10" height="3" fill={i%7===0?"#d6b26d":"#718574"} opacity=".6"/></>}</g>;})}</g>)}
  {Array.from({length:27},(_,i)=><g key={i}><path d={`M${137+i*20} 224q-6 7 0 14t0 14t0 14h7q-6-7 0-14t0-14t0-14Z`} fill={pale}/>{!ink&&<path d={`M${139+i*20} 227v36`} stroke="#a99e80" strokeWidth=".8"/>}</g>)}
  {!ink&&<path d="M130 268H670M130 330H670" stroke="#857d65" strokeWidth="2" opacity=".5"/>}
 </g>;
 if(index===1)return <g fill={stone}>
  <path d={`M130 ${e.roofY-9}H670V${e.roofY}H130Z M100 ${e.balconyY-9}H700V${e.balconyY}H100Z M70 ${e.baseY-10}H730V${e.baseY}H70Z`}/>
  {!ink&&<g stroke="#fff5db" strokeWidth="1.4"><path d="M130 209H670M100 271H700M70 343H730"/></g>}
  <path d="M344 280H456L478 290H322Z"/><path d="M359 290H368V352H359Z M432 290H441V352H432Z" fill={ink||"#9f8963"}/>
  {[0,1,2,3].map(i=><path key={i} d={`M${318-i*10} ${352+i*6}H${482+i*10}V${358+i*6}H${318-i*10}Z`} fill={i%2?shadow:stone}/>)}
 </g>;
 if(index===2)return <g>
  <rect x={e.pavilion.left} y={e.pavilion.top} width="144" height="62" fill={stone}/>
  {!ink&&<rect x="336" y="140" width="128" height="45" fill={`url(#${prefix}-glass)`}/>}
  {[342,365,388,411,434,457].map(x=><path key={x} d={`M${x} 139v48`} stroke={pale} strokeWidth="5"/>)}
  <path d="M326 127H474V135H326Z M317 194H483L494 205H306Z" fill={pale}/>
  <path d="M400 60V132" stroke={ink||"#c5ba9d"} strokeWidth="3"/>
  <path d="M402 63Q423 57 447 70V98Q425 86 402 93Z" fill={ink||"#b83b2a"}/>
  {!ink&&<path d="m424 69 2 7 8 1-6 5 2 7-6-4-6 4 2-7-6-5 8-1Z" fill="#f3d577"/>}
 </g>;
 return <g>
  <path d="M114 224H132V341H114Z M668 224H686V341H668Z M355 289H445V341H355Z" fill={ink||"#293c2e"}/>
  {!ink&&<g stroke="#b9af91" strokeWidth="1">{[365,382,400,418,435].map(x=><path key={x} d={`M${x} 296V337`}/>)}</g>}
  <path d="M64 354H736L760 380H40Z" fill={shadow}/>
  {!ink&&<><path d="M180 377H620L690 415H110Z" fill="#b1aa8b" opacity=".4"/><ellipse cx="400" cy="438" rx="112" ry="29" fill="#163a2b" stroke="#9cae92" strokeWidth="2"/></>}
  <ellipse cx="400" cy="432" rx="100" ry="23" fill={ink||`url(#${prefix}-water)`}/>
  <path d="M400 428V390M400 398q-21-19-34 3M400 398q21-19 34 3" fill="none" stroke={ink||"#b4d1bb"} strokeWidth={ink?4:2}/>
  {!ink&&<g fill="#bdd6c0" opacity=".45">{[0,1,2].map(i=><ellipse key={i} cx="400" cy="435" rx={30+i*24} ry={5+i*4} fill="none" stroke="#9bb8a2" strokeWidth=".8"/>)}</g>}
 </g>;
}
