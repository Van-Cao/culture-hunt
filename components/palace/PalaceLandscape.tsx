import { palaceScenes, palaceWorld } from "./palace-map-scenes";

// Broad tropical crowns and palms replace the old repeated leaf-shaped trees.
function Tree({ x, y, size = 1, palm = false }: { x: number; y: number; size?: number; palm?: boolean }) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    <ellipse cx="13" cy="8" rx="39" ry="17" fill="#315b4140" />
    <path d="M0 0Q-5-35 2-58" stroke="#756f4b" strokeWidth="7" fill="none" />
    {palm ? <g transform="translate(2 -61)">{[-140, -100, -60, -20, 25, 70, 115, 160].map((a, i) => <path key={a} d={`M0 0Q${i % 2 ? 17 : 22}-32 61-17Q27-10 0 0`} transform={`rotate(${a})`} fill={i % 2 ? "#779651" : "#426e49"} stroke="#68874b" strokeWidth="1" />)}<ellipse cy="3" rx="6" ry="5" fill="#998050" /></g> : <g>
      <path d="M0-23L-17-44M0-31L19-56" stroke="#756f4b" strokeWidth="3" />
      <ellipse cx="2" cy="-62" rx="40" ry="31" fill="#38684b" />
      <ellipse cx="-19" cy="-55" rx="28" ry="27" fill="#4f7d50" />
      <ellipse cx="18" cy="-72" rx="28" ry="25" fill="#608850" />
      <ellipse cx="-11" cy="-78" rx="26" ry="23" fill="#7a9a5f" />
      <path d="M-32-70q10-12 20-10M1-88q14-7 24 3M-7-47q12 5 23-2" stroke="#9db079" strokeWidth="2" fill="none" opacity=".5" />
    </g>}
  </g>;
}

const trees = [
  [40, 1390, 1.5], [120, 1300, 1.1], [30, 1110, 1.3], [120, 920, 1], [20, 730, 1.4],
  [160, 580, 1.2], [70, 360, 1.5], [170, 160, 1], [100, -60, 1.4], [190, -280, 1.1],
  [130, -510, 1.5], [210, -720, 1.2], [260, -930, 1.3], [470, -990, 1], [1080, -950, 1.4],
  [1330, -850, 1.2], [1620, -650, 1.3], [1790, -380, 1.4], [1850, -100, 1.1],
  [1840, 150, 1.5], [1730, 370, 1.1], [1790, 630, 1.4], [1730, 920, 1.2], [1600, 1160, 1.4],
  [1400, 1390, 1.2], [1120, 1430, 1.4], [880, 1450, 1.1], [690, 1380, 1],
  [850, 1020, .8], [850, 430, .8], [1100, 220, .8], [450, -170, .8], [1000, -160, .9],
] as const;

export default function PalaceLandscape({ uid }: { uid: string }) {
  return <g aria-hidden="true" pointerEvents="none">
    <defs>
      <linearGradient id={`${uid}-lawn`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#b8c795" /><stop offset=".5" stopColor="#91ae78" /><stop offset="1" stopColor="#6e9365" /></linearGradient>
      <pattern id={`${uid}-grass`} width="68" height="59" patternUnits="userSpaceOnUse"><path d="M8 16l2-4 3 3m25 28 3-5 2 4M60 9l2-4" stroke="#e0dfae" strokeWidth="1.2" opacity=".28" /><circle cx="16" cy="49" r="1" fill="#476c48" opacity=".18" /></pattern>
      <pattern id={`${uid}-paving`} width="28" height="17" patternUnits="userSpaceOnUse"><rect width="28" height="17" fill="#d9d3b7" /><path d="M0 0H28M14 0V8M0 8H28M4 8V17" stroke="#b9bc9d" strokeWidth=".7" /></pattern>
      <filter id={`${uid}-terrain-shadow`} x="-20%" y="-20%" width="150%" height="160%"><feDropShadow dx="10" dy="18" stdDeviation="16" floodColor="#254d3a" floodOpacity=".22" /></filter>
    </defs>
    <rect x={palaceWorld.left} y={palaceWorld.top} width={palaceWorld.width} height={palaceWorld.height} fill={`url(#${uid}-lawn)`} />
    <path d="M-90 1310Q-140 960-20 580T20-80L240-980Q760-1180 1300-870L1810-480Q2020 160 1750 1090Q1430 1600 640 1480Z" fill="#729567" opacity=".36" stroke="#d0cfa8" strokeWidth="6" />
    <path d="M-50 1330Q-100 970 20 580T60-60L275-945Q760-1130 1280-830L1770-460Q1960 150 1720 1070Q1410 1550 650 1440Z" fill="none" stroke="#e8dfb8" strokeWidth="15" opacity=".5" />
    <rect x={palaceWorld.left} y={palaceWorld.top} width={palaceWorld.width} height={palaceWorld.height} fill={`url(#${uid}-grass)`} />
    {Object.entries(palaceScenes).map(([id, { x, y }]) => <g key={id}>
      <ellipse cx={x + 16} cy={y + 106} rx={id === "facade" ? 354 : 294} ry={id === "facade" ? 206 : 156} fill="#52794e" opacity=".14" />
      <ellipse cx={x} cy={y + 70} rx={id === "facade" ? 350 : 285} ry={id === "facade" ? 200 : 150} fill="#c2c99b" opacity=".58" />
      {id !== "facade" && <path d={`M${x - 250} ${y + 55}Q${x} ${y - 70} ${x + 250} ${y + 70}L${x + 110} ${y + 166}Q${x - 150} ${y + 180} ${x - 250} ${y + 55}Z`} fill={`url(#${uid}-paving)`} stroke="#ddd8b9" strokeWidth="3" />}
    </g>)}
    {[[360, 660], [1560, 420], [1000, -690]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}>
      <path d="M-125-8Q-60-77 18-49T141 8Q84 81-17 56T-125-8Z" fill="#c7cfaa" stroke="#dfe0bd" strokeWidth="6" />
      <path d="M-115-8Q-56-66 18-40T131 8Q80 69-17 46T-115-8Z" fill="#78a195" />
      <path d="M-64-6Q-20-27 15-12M29 17Q58 6 90 15M-13 31L18 34" stroke="#c7dfbb" strokeWidth="2" fill="none" />
      <ellipse cx="-50" cy="16" rx="11" ry="4" fill="#739965" /><ellipse cx="55" cy="-6" rx="9" ry="3" fill="#8caf73" />
    </g>)}
    {[[950, 1160], [290, 320], [1650, -10], [510, -470]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}>
      <path d="M-65 0L15-35 80-5 0 30Z" fill="#b7c48a" stroke="#d4d3a9" strokeWidth="5" />
      <path d="M-55 0L15-28 68-5 0 23Z" fill="#548451" />
      {[-20, 0, 20].map(v => <g key={v}><ellipse cx={v} cy="-2" rx="14" ry="8" fill="#729552" /><circle cx={v + 2} cy="-8" r="2" fill="#e4c68b" /></g>)}
    </g>)}
    <g filter={`url(#${uid}-terrain-shadow)`}>{trees.map(([x, y, size], i) => <Tree key={i} x={x} y={y} size={size} palm={i % 5 === 0} />)}</g>
    {[[400, 1370], [1390, 1090], [300, 80], [1610, -400]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}>
      <path d="M-24 0L18 13M-24-5L18 8M-24-10L18 3" stroke="#9f8b5c" strokeWidth="4" />
      <path d="M-22-8V10M17 4V22" stroke="#46654a" strokeWidth="3" />
    </g>)}
  </g>;
}
