import { useId } from "react";
import type { CheckpointId } from "@/lib/palace/checkpoints";
import { cabinetSeats, cabinetTable, floorTransform, orientPoint, projectDioramaPoint } from "./palace-diorama-geometry";

// Drawn from the Palace's published photographs and official VR360 tour.
// These cutaways preserve identifying details, not measured room dimensions.
// https://thamquanvr360.dinhdoclap.gov.vn/
// https://dinhdoclap.gov.vn/anh-dinh-doc-lap-noi-luu-giu-dau-an-sau-50-nam-giai-phong/
const p = (x: number, y: number, z = 0) => {
  const point = projectDioramaPoint(x, y, z);
  return `${point.x},${point.y}`;
};
const floorMatrix = floorTransform();
type Surface = { x?: number; y?: number; z?: number; w: number; d: number; fill: string; stroke?: string };
function Floor({ x = 0, y = 0, z = 0, w, d, fill, stroke }: Surface) {
  return <polygon points={`${p(x, y, z)} ${p(x + w, y, z)} ${p(x + w, y + d, z)} ${p(x, y + d, z)}`} fill={fill} stroke={stroke} strokeWidth=".8" />;
}
function Solid({ x = 0, y = 0, z = 0, w, d, h, top, front = "#bcb69e", side = "#8c9786" }: Omit<Surface, "fill"> & { h: number; top: string; front?: string; side?: string }) {
  return <g>
    <polygon points={`${p(x, y + d, z)} ${p(x + w, y + d, z)} ${p(x + w, y + d, z + h)} ${p(x, y + d, z + h)}`} fill={front} />
    <polygon points={`${p(x + w, y, z)} ${p(x + w, y + d, z)} ${p(x + w, y + d, z + h)} ${p(x + w, y, z + h)}`} fill={side} />
    <Floor x={x} y={y} z={z + h} w={w} d={d} fill={top} />
  </g>;
}
function WallPanel({ axis = "back", start, width, bottom = 0, height, fill }: { axis?: "back" | "left"; start: number; width: number; bottom?: number; height: number; fill: string }) {
  return <polygon points={axis === "back" ? `${p(start, 5, bottom)} ${p(start + width, 5, bottom)} ${p(start + width, 5, bottom + height)} ${p(start, 5, bottom + height)}` : `${p(5, start, bottom)} ${p(5, start + width, bottom)} ${p(5, start + width, bottom + height)} ${p(5, start, bottom + height)}`} fill={fill} />;
}
function Shell({ floor, wood = false }: { floor: string; wood?: boolean }) {
  return <g>
    <Solid x={-8} y={-8} z={-15} w={316} d={226} h={15} top="#f3eddc" front="#c8b99a" side="#9c9d87" />
    <Solid w={300} d={210} h={2} top={floor} front="#eadfc7" side="#cbbda2" />
    <Solid w={5} d={210} h={153} top="#fffbef" front={wood ? "#886147" : "#e7e4d4"} side="#cbc6b0" />
    <Solid w={300} d={5} h={153} top="#fffbef" front={wood ? "#9b5d43" : "#ece9dd"} side="#bdb8a2" />
    <Solid z={150} w={300} d={7} h={5} top="#fffdf2" front="#cabd9f" side="#aeab96" />
    <Solid z={150} w={7} d={210} h={5} top="#fffdf2" front="#b39b7b" side="#e3d8bf" />
    <path d={`M${p(6, 210, 4)}L${p(6, 6, 4)}L${p(300, 6, 4)}`} stroke="#a38b63" strokeWidth="2" fill="none" />
  </g>;
}
function DrapedWindows({ axis, green = false }: { axis: "left" | "back"; green?: boolean }) {
  return <g>{Array.from({ length: axis === "left" ? 5 : 7 }, (_, i) => {
    const start = 10 + i * 41;
    return <g key={i}>
      <WallPanel axis={axis} start={start} width={33} bottom={8} height={132} fill="#f9f4df" />
      <WallPanel axis={axis} start={start + 2} width={29} bottom={9} height={127} fill="#b2c9c4" />
      <WallPanel axis={axis} start={start + 15} width={1.2} bottom={9} height={127} fill="#f9f7e7" />
      {[0, 25].map(edge => <g key={edge}>
        <WallPanel axis={axis} start={start + edge} width={8} bottom={8} height={133} fill={green ? "#9c9c43" : "#b79a64"} />
        {[1, 4, 7].map(fold => <WallPanel key={fold} axis={axis} start={start + edge + fold} width={.8} bottom={10} height={128} fill={green ? "#d0c96e" : "#e6d1a5"} />)}
        <WallPanel axis={axis} start={start + edge} width={8} bottom={49} height={2} fill="#d1ad5e" />
      </g>)}
      <WallPanel axis={axis} start={start - 2} width={37} bottom={139} height={6} fill={green ? "#8c8b37" : "#78513c"} />
    </g>;
  })}</g>;
}
function CeilingFrame({ metal = false }: { metal?: boolean }) {
  const top = metal ? "#cfd5c7" : "#f5efdf", edge = metal ? "#95a393" : "#d1c4a7";
  return <g data-part="ceiling-frame">
    <Solid x={295} y={5} z={151} w={5} d={205} h={5} top={top} front={edge} side={edge} />
    <Solid x={5} y={205} z={151} w={295} d={5} h={5} top={top} front={edge} side={edge} />
    <Solid x={147} y={5} z={153} w={6} d={200} h={4} top={top} front={edge} side={edge} />
  </g>;
}
function Chandelier({ x, y, crystal = false }: { x: number; y: number; crystal?: boolean }) {
  return <g transform={`translate(${p(x, y, 124)})`} data-part="suspended-chandelier">
    <ellipse cy="13" rx="30" ry="11" fill="#fff9c7" opacity=".18" />
    <ellipse cy="-33" rx="4" ry="1.7" fill="#b69c68" />
    <path d="M0-33V-8" stroke="#aa8750" strokeWidth="1.8" />
    {[0, 8, 15].map((dy, row) => <g key={dy}>
      <ellipse cy={dy} rx={25 - row * 7} ry={7 - row} stroke="#bc985d" strokeWidth="1.3" fill="none" />
      {Array.from({ length: 13 - row * 3 }, (_, j) => {
        const angle = j / (13 - row * 3) * Math.PI * 2;
        const cx = Math.cos(angle) * (25 - row * 7), cy = Math.sin(angle) * (7 - row) + dy;
        return <g key={j}><path d={`M${cx} ${cy}v${crystal ? 10 : 6}`} stroke={crystal ? "#fff8e0" : "#cfb56f"} strokeWidth="1.2" /><rect x={cx - 1.4} y={cy + 4} width="2.8" height={crystal ? 8 : 5} rx="1" fill="#fffbe9" /></g>;
      })}
    </g>)}
  </g>;
}
type FurniturePart = { x: number; y: number; z: number; w: number; d: number; h: number; top: string; front: string; side: string };
function Furniture({ x, y, angle, parts }: { x: number; y: number; angle: number; parts: FurniturePart[] }) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const faces = parts.flatMap(part => {
    const { x: left, y: back, z, w, d, h } = part;
    const vertices = [
      [left, back, z], [left + w, back, z], [left + w, back + d, z], [left, back + d, z],
      [left, back, z + h], [left + w, back, z + h], [left + w, back + d, z + h], [left, back + d, z + h],
    ].map(([a, b, c]) => orientPoint(a, b, c, x, y, angle));
    return [
      { indices: [4, 5, 6, 7], visible: true, fill: part.top },
      { indices: [3, 2, 6, 7], visible: cos - sin > .000001, fill: part.front },
      { indices: [1, 2, 6, 5], visible: cos + sin > .000001, fill: part.side },
      { indices: [0, 1, 5, 4], visible: sin - cos > .000001, fill: part.side },
      { indices: [0, 3, 7, 4], visible: -cos - sin > .000001, fill: part.front },
    ].filter(face => face.visible).map(face => {
      const points = face.indices.map(i => vertices[i]);
      return { fill: face.fill, points: points.map(v => p(v.x, v.y, v.z)).join(" "), depth: points.reduce((sum, v) => sum + v.x + v.y + .64 * v.z, 0) / 4 };
    });
  }).sort((a, b) => a.depth - b.depth);
  return <g>{faces.map((face, i) => <polygon key={i} points={face.points} fill={face.fill} />)}</g>;
}
function Chair({ x, y, angle, upholstery = "#304b3d", simple = false }: { x: number; y: number; angle: number; upholstery?: string; simple?: boolean }) {
  const frame = { top: "#b2b39a", front: "#788c7a", side: "#526b59" };
  const cushion = { top: "#526d57", front: upholstery, side: "#243d30" };
  const parts: FurniturePart[] = [
    ...[-8, 7].flatMap(dx => [-8, 7].map(dy => ({ x: dx, y: dy, z: 2, w: 2, d: 2, h: 13, ...frame }))),
    { x: -11, y: -10, z: 14, w: 22, d: 22, h: 6, ...cushion },
    { x: -11, y: -13, z: 18, w: 22, d: 5, h: simple ? 23 : 28, ...cushion },
    ...[-10.5, 8.5].map(dx => ({ x: dx, y: -6, z: 25, w: 2, d: 16, h: 3, ...(simple ? cushion : { top: "#a79763", front: "#6d7350", side: "#465b3f" }) })),
    ...(simple ? [] : [-8, 1].map(dx => ({ x: dx, y: -7.95, z: 25, w: 7, d: .2, h: 17, top: "#54715a", front: "#46604d", side: "#2b4635" }))),
  ];
  return <g data-part="chair" data-facing={angle}><Furniture x={x} y={y} angle={angle} parts={parts} /></g>;
}
function Sofa({ x, y, angle, carpet }: { x: number; y: number; angle: number; carpet: string }) {
  const wood = { top: "#aa7d51", front: "#815335", side: "#5d402d" };
  const parts: FurniturePart[] = [
    ...[-16, 13].flatMap(dx => [-10, 8].map(dy => ({ x: dx, y: dy, z: 2, w: 3, d: 3, h: 7, ...wood }))),
    { x: -21, y: -14, z: 8, w: 42, d: 28, h: 6, ...wood },
    { x: -20, y: -15, z: 14, w: 40, d: 4, h: 27, ...wood },
    { x: -17, y: -10, z: 14, w: 34, d: 22, h: 4, top: carpet, front: "#9b5038", side: "#75412e" },
    { x: -17, y: -10.9, z: 21, w: 34, d: .2, h: 17, top: "#d6bb84", front: carpet, side: "#a3774c" },
    ...[-21, 17].map(dx => ({ x: dx, y: -12, z: 18, w: 4, d: 26, h: 10, ...wood })),
  ];
  return <Furniture x={x} y={y} angle={angle} parts={parts} />;
}
function Vase({ x, y, z = 0 }: { x: number; y: number; z?: number }) {
  return <g transform={`translate(${(x - y) * .78 - 35} ${(x + y) * .32 - z - 65})`}>
    <path d="M-3 0Q-7-9-4-15H4Q7-9 3 0Z" fill="#e8e6d7" stroke="#899f99" strokeWidth=".8" />
    <path d="M0-15V-34M0-20L-12-29M0-23L12-35" stroke="#527849" strokeWidth="1.5" />
    {[-9, -3, 4, 10].map((v, i) => <circle key={v} cx={v} cy={-29 - i % 2 * 6} r="3" fill={i % 2 ? "#fff4b5" : "#df976d"} />)}
  </g>;
}

export function PalaceDiorama({ id }: { id: CheckpointId }) {
  const uid = useId().replace(/:/g, "");
  return <g strokeLinejoin="round" strokeLinecap="round" className="palace-diorama">
    <defs>
      <pattern id={`${uid}-carpet`} width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#aa3d36" /><path d="M15 3Q19 10 27 15Q19 19 15 27Q11 19 3 15Q11 11 15 3Z" fill="none" stroke="#deb97d" strokeWidth=".8" /><circle cx="15" cy="15" r="3" fill="#d7b582" /><path d="M0 0L5 5M30 0L25 5M0 30L5 25M30 30L25 25" stroke="#e4c79a" strokeWidth="1" /></pattern>
      <pattern id={`${uid}-green`} width="18" height="12" patternUnits="userSpaceOnUse"><rect width="18" height="12" fill="#a7ab65" /><path d="M0 4L18 8M3 0L1 12M12 0L15 12" stroke="#c4c38b" strokeWidth="1.1" /><path d="M0 10H18" stroke="#788d68" strokeWidth=".7" /></pattern>
      <pattern id={`${uid}-tiles`} width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#e9e5d3" stroke="#a4a491" strokeWidth=".6" /><path d="M10 8C1 1 1 10 8 10C1 19 10 19 10 12C19 19 19 10 12 10C19 1 10 1 10 8Z" fill="#3d4941" /></pattern>
      <linearGradient id={`${uid}-glass`} x2="1" y2="1"><stop stopColor="#adc7bc" /><stop offset=".5" stopColor="#4e6d64" /><stop offset="1" stopColor="#294d46" /></linearGradient>
      <linearGradient id={`${uid}-stone`} x2="0" y2="1"><stop stopColor="#fff9e9" /><stop offset="1" stopColor="#c8c6b2" /></linearGradient>
    </defs>
    <ellipse cy="76" rx={id === "facade" ? 280 : 220} ry="63" fill="#1f4233" opacity=".16" />
    <g className="palace-diorama-architecture">
      {id === "facade" ? <PalaceExterior glass={`url(#${uid}-glass)`} stone={`url(#${uid}-stone)`} /> : id === "reception" ? <Reception carpet={`url(#${uid}-carpet)`} /> : id === "cabinet" ? <Cabinet carpet={`url(#${uid}-green)`} /> : id === "rooftop" ? <Helipad /> : <Communications tiles={`url(#${uid}-tiles)`} />}
    </g>
  </g>;
}

function Reception({ carpet }: { carpet: string }) {
  return <g>
    <Shell floor="#a84336" wood />
    <g transform={floorTransform(2.1)}><rect x="6" y="6" width="288" height="198" fill={carpet} /><rect x="22" y="21" width="257" height="168" fill="none" stroke="#e4bf82" strokeWidth="2" /><ellipse cx="150" cy="115" rx="70" ry="48" fill="none" stroke="#e6c590" strokeWidth="2" /><ellipse cx="150" cy="115" rx="61" ry="39" fill="none" stroke="#d4ab71" strokeDasharray="2 4" strokeWidth="3" /></g>
    <DrapedWindows axis="left" />
    {/* Wall columns belong behind the freestanding seating in this cutaway. */}
    {[9, 51, 93, 135, 177, 206].map(y => <Solid key={y} x={0} y={y} w={8} d={4} h={150} top="#9b7650" front="#6f412e" side="#a16d46" />)}
    <WallPanel start={6} width={288} bottom={4} height={141} fill="#972e2b" />
    {Array.from({ length: 58 }, (_, i) => <WallPanel key={i} start={7 + i * 4.95} width={2} bottom={5} height={136} fill={i % 3 ? "#b63f35" : "#702624"} />)}
    <WallPanel start={6} width={288} bottom={139} height={6} fill="#d27b50" />
    <Solid x={63} y={12} z={2} w={18} d={15} h={36} top="#dfbd7c" front="#9f724b" side="#795239" />
    <g transform={`translate(${p(72, 19, 38)})`}><path d="M-9 0Q-9-16-3-18L-4-25Q0-32 5-25L4-18Q10-16 10 0Z" fill="#d9b85e" stroke="#f0d78c" strokeWidth="1" /></g>
    <g transform={`translate(${(152 - 5) * .78 - 35} ${(152 + 5) * .32 - 181})`}><path d="M0-12L3-4 12-4 5 2 8 11 0 6-8 11-5 2-12-4-3-4Z" fill="#f3d16c" /></g>
    {[39, 91, 143].map(y => <g key={y}>
      <Sofa x={34} y={y + 20} angle={-Math.PI / 2} carpet={carpet} />
      <Sofa x={273} y={y + 20} angle={Math.PI / 2} carpet={carpet} />
      {[57, 220].map(x => <g key={x}><Solid x={x} y={y + 10} z={2} w={18} d={20} h={13} top="#795332" front="#583d2c" side="#473728" /><Vase x={x + 9} y={y + 18} z={15} /></g>)}
    </g>)}
    <Chandelier x={150} y={64} crystal /><Chandelier x={150} y={145} crystal />
    <CeilingFrame />
    <Vase x={101} y={25} z={2} />
  </g>;
}

function Cabinet({ carpet }: { carpet: string }) {
  const middleDepth = cabinetTable.x + cabinetTable.y;
  return <g>
    <Shell floor="#a7ac6b" />
    <g transform={floorTransform(2.1)}><rect x="6" y="6" width="288" height="198" fill={carpet} /></g>
    <DrapedWindows axis="left" green /><DrapedWindows axis="back" green />
    <g transform={floorTransform(2.2)}><ellipse cx="150" cy="106" rx="114" ry="68" fill="#4c4932" opacity=".15" /></g>
    {cabinetSeats.filter(c => c.x + c.y < middleDepth).map((c, i) => <Chair key={i} {...c} simple />)}
    <ConferenceTable />
    {cabinetSeats.filter(c => c.x + c.y >= middleDepth).map((c, i) => <Chair key={i} {...c} simple />)}
    <Chandelier x={150} y={64} /><Chandelier x={150} y={145} />
    <CeilingFrame />
  </g>;
}

function ConferenceTable() {
  const { x: cx, y: cy, rx, ry, innerRx, innerRy, height } = cabinetTable;
  const panels = Array.from({ length: 64 }, (_, i) => {
    const a = i / 64 * Math.PI * 2, b = (i + 1) / 64 * Math.PI * 2, mid = (a + b) / 2;
    return { a, b, mid };
  });
  return <g data-part="conference-table">
    {[[78, 76], [218, 76], [78, 132], [218, 132]].map(([x, y]) => <Solid key={`${x}-${y}`} x={x} y={y} z={2} w={4} d={4} h={27} top="#a49c7e" front="#6e7868" side="#455e4d" />)}
    {panels.filter(({ mid }) => Math.cos(mid) / rx + Math.sin(mid) / ry > 0).map(({ a, b }, i) => <polygon key={`outer-${i}`} points={`${p(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, 27)} ${p(cx + Math.cos(b) * rx, cy + Math.sin(b) * ry, 27)} ${p(cx + Math.cos(b) * rx, cy + Math.sin(b) * ry, height)} ${p(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, height)}`} fill="#947149" />)}
    {panels.filter(({ mid }) => Math.cos(mid) / innerRx + Math.sin(mid) / innerRy < 0).map(({ a, b }, i) => <polygon key={`inner-${i}`} points={`${p(cx + Math.cos(a) * innerRx, cy + Math.sin(a) * innerRy, 8)} ${p(cx + Math.cos(b) * innerRx, cy + Math.sin(b) * innerRy, 8)} ${p(cx + Math.cos(b) * innerRx, cy + Math.sin(b) * innerRy, height)} ${p(cx + Math.cos(a) * innerRx, cy + Math.sin(a) * innerRy, height)}`} fill="#a18154" />)}
    <g transform={floorTransform(height)} data-part="tabletop">
      <path d={`M${cx + rx} ${cy}a${rx} ${ry} 0 1 0 ${-2 * rx} 0a${rx} ${ry} 0 1 0 ${2 * rx} 0Z M${cx + innerRx} ${cy}a${innerRx} ${innerRy} 0 1 0 ${-2 * innerRx} 0a${innerRx} ${innerRy} 0 1 0 ${2 * innerRx} 0Z`} fill="#e1c296" stroke="#a27b50" strokeWidth="1.8" fillRule="evenodd" />
      {cabinetSeats.map(({ theta: a }, i) => <path key={i} d={`M${cx + Math.cos(a) * (rx - 1)} ${cy + Math.sin(a) * (ry - 1)}L${cx + Math.cos(a) * (innerRx + 1)} ${cy + Math.sin(a) * (innerRy + 1)}`} stroke="#b99b71" strokeWidth=".6" />)}
    </g>
    {Array.from({ length: 6 }, (_, i) => {
      const theta = i / 6 * Math.PI * 2;
      const x = cx + Math.cos(theta) * 90, y = cy + Math.sin(theta) * 48;
      const base = projectDioramaPoint(x, y, height + .5), tip = projectDioramaPoint(x, y, height + 14);
      return <g key={i} data-part="table-microphone"><ellipse cx={base.x} cy={base.y} rx="2.8" ry="1.2" fill="#334638" /><path d={`M${base.x} ${base.y}L${tip.x} ${tip.y}`} stroke="#344735" strokeWidth="1.15" /><circle cx={tip.x} cy={tip.y} r="1.5" fill="#293f30" /></g>;
    })}
  </g>;
}

function Communications({ tiles }: { tiles: string }) {
  const furniture = [
    ...[20, 80, 140].flatMap((x, i) => [
      { key: `console-${x}`, depth: x + 64, node: <Teleprinter x={x} dark={i === 1} /> },
      { key: `chair-${x}`, depth: x + 112, node: <Chair x={x + 24} y={88} angle={Math.PI} upholstery="#a4b39e" /> },
    ]),
    { key: "bulkhead", depth: 250, node: <Solid x={211} y={6} w={7} d={62} h={62} top="#d5dac5" front="#9da996" side="#b4bda8" /> },
    { key: "radio-rack", depth: 288, node: <EquipmentRack /> },
  ].sort((a, b) => a.depth - b.depth);
  return <g>
    <Shell floor="#dddcc6" wood />
    <g transform={floorTransform(2.1)}><rect x="5" y="5" width="290" height="201" fill={tiles} /></g>
    {Array.from({ length: 38 }, (_, i) => <WallPanel key={i} start={6 + i * 5.3} width={1} height={145} fill="#784832" />)}
    <Solid x={211} w={89} d={8} h={148} top="#d1d4c0" front="#a8b2a1" side="#7f9082" />
    <path d={`M${p(5, 12, 133)}L${p(194, 12, 133)}L${p(194, 12, 115)}`} stroke="#d9caae" strokeWidth="3" fill="none" />
    {furniture.map(item => <g key={item.key}>{item.node}</g>)}
    <path d={`M${p(221, 66, 0)}L${p(221, 200, 0)}L${p(291, 200, 0)}`} fill="none" stroke="#748c79" strokeWidth="1.5" />
    {[30, 125].map(y => <g key={y} data-part="ceiling-light">
      <Solid x={5} y={y - 2} z={153} w={290} d={4} h={3} top="#dce0cd" front="#b4bea9" side="#93a38e" />
      {[60, 165].map(x => <path key={x} d={`M${p(x, y, 153)}L${p(x, y, 145)}`} stroke="#9aaa94" strokeWidth="1.5" />)}
      <path d={`M${p(55, y, 144)}L${p(170, y, 144)}`} stroke="#8b9e8c" strokeWidth="6" />
      <path d={`M${p(58, y, 144)}L${p(167, y, 144)}`} stroke="#fffbe2" strokeWidth="3" />
    </g>)}
    <CeilingFrame metal />
  </g>;
}

function Teleprinter({ x, dark }: { x: number; dark: boolean }) {
  return <g data-part="teletype-workstation">
    <Solid x={x} y={18} z={2} w={48} d={42} h={29} top="#d4d1bc" front="#a9b2a0" side="#8d9d8a" />
    <Solid x={x + 4} y={22} z={31} w={39} d={24} h={19} top={dark ? "#809184" : "#e2dfc9"} front="#bec5b1" side="#91a18d" />
    <polygon points={`${p(x + 5, 42, 44)} ${p(x + 43, 42, 44)} ${p(x + 43, 58, 32)} ${p(x + 5, 58, 32)}`} fill="#506a59" stroke="#b1bca5" strokeWidth=".6" />
    {[0, 1, 2].map(row => {
      const y = 44 + row * 3.5, z = 44 - (y - 42) * .75 + .2;
      return <g key={row}>{Array.from({ length: 10 }, (_, col) => <Floor key={col} x={x + 7 + col * 3.4} y={y} z={z} w={2} d={1.5} fill="#e8e5cd" />)}</g>;
    })}
    <Solid x={x + 8} y={24} z={50} w={30} d={6} h={10} top="#4c6351" front="#344d3e" side="#273f32" />
    <Floor x={x + 10} y={22} z={60.2} w={26} d={9} fill="#fff9e3" />
    {[24, 26, 28].map(y => <path key={y} d={`M${p(x + 12, y, 60.5)}L${p(x + 32, y, 60.5)}`} stroke="#9ca590" strokeWidth=".55" />)}
  </g>;
}

function EquipmentRack() {
  return <g data-part="radio-rack">
    <Solid x={238} y={14} z={2} w={44} d={26} h={104} top="#acb7a4" front="#748979" side="#506d5a" />
    {Array.from({ length: 7 }, (_, i) => {
      const z = 12 + i * 13;
      return <g key={i}>
        <polygon points={`${p(242, 40.1, z)} ${p(278, 40.1, z)} ${p(278, 40.1, z + 10)} ${p(242, 40.1, z + 10)}`} fill="#687f6d" stroke="#4b6654" strokeWidth=".7" />
        <path d={`M${p(246, 40.3, z + 3)}L${p(274, 40.3, z + 3)}`} stroke="#2d4736" strokeWidth="2" />
        {[247, 258, 271].map(x => { const point = projectDioramaPoint(x, 40.5, z + 7); return <circle key={x} cx={point.x} cy={point.y} r="1.25" fill="#dfd99b" />; })}
      </g>;
    })}
  </g>;
}

function Helipad() {
  return <g>
    <Solid x={-26} y={-16} z={-18} w={354} d={250} h={18} top="#c8c6b5" front="#abae9a" side="#899a87" />
    <Floor x={-17} y={-7} w={335} d={233} fill="#b0b6a5" />
    <g transform={floorMatrix}>
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M-17 ${i * 29}H318`} stroke="#d2d0be" strokeWidth=".8" />)}
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${i * 29} -7V226`} stroke="#929f8d" strokeWidth=".5" />)}
      <circle cx="150" cy="110" r="98" fill="none" stroke="#eee7cf" strokeWidth="4" /><circle cx="150" cy="110" r="94" fill="none" stroke="#929f8a" strokeWidth="1" />
      <path d="M123 74V145M177 74V145M123 109H177" stroke="#f3ecd2" strokeWidth="8" />
      <circle cx="29" cy="192" r="15" fill="none" stroke="#b66244" strokeWidth="2" />
    </g>
    <Solid x={-26} y={-16} w={354} d={6} h={24} top="#faf2dd" front="#dbd7be" side="#b1b6a0" />
    <Solid x={322} y={-16} w={6} d={250} h={24} top="#f9f1dd" front="#d8d3b8" side="#a9b29b" />
    <g transform="translate(45 -2) scale(1.6)">
      <ellipse cx="-5" cy="6" rx="91" ry="17" fill="#334d3f" opacity=".22" />
      <path d="M-38-39L-119-69-116-80-34-54Z" fill="#70816a" stroke="#3e5848" strokeWidth="1" />
      <path d="M-105-71L-115-111-125-108-119-73Z" fill="#8b9975" stroke="#51634f" />
      <path d="M-41-56Q-34-75-7-74L19-70 38-57Q55-42 43-25L18-19-35-27Z" fill="#7d8d70" stroke="#405948" strokeWidth="1.4" />
      <path d="M-36-57L-21-71-13-64-22-42-39-42Z M-8-73L8-72 13-60 2-41-10-45Z M19-35L43-34 43-25 18-19 7-26Z" fill="#bdba8a" />
      <path d="M16-68L31-60 40-49 19-45Z M-4-72L10-69 14-49-4-51Z" fill="#a8c5bb" stroke="#354f44" strokeWidth="1.5" />
      <path d="M-24-60V-30M-7-52V-24M-24-44H-9" stroke="#415b47" fill="none" />
      <path d="M-18-68L-4-66V-57H-18Z" fill="#334f40" /><path d="M-17-66H-5M-17-63H-5M-17-60H-5" stroke="#9da68b" strokeWidth=".7" />
      {/* Tiny markings are painted on the illustrated tank, not gameplay text. */}
      <text x="-95" y="-62" fill="#f4edd4" fontSize="11" fontWeight="700" transform="rotate(18 -95 -62)">445</text>
      <text x="28" y="-34" fill="#f4edd4" fontSize="8" fontWeight="700">45</text>
      <path d="M-28-25L-34-7M24-23L29-2M-57-12L42 9Q47 10 49 7M-48-8L-35-7M28-2L41 9" stroke="#344d3f" strokeWidth="3" fill="none" />
      <path d="M-6-73V-96M-126-104L119-87M-71-126L44-66" stroke="#425a49" strokeWidth="3" />
      <path d="M-121-109L-133-82M-132-107L-119-87" stroke="#cfccaa" strokeWidth="2" />
      <circle cx="-6" cy="-96" r="4" fill="#d0cfb1" />
    </g>
  </g>;
}

function PalaceExterior({ glass, stone }: { glass: string; stone: string }) {
  return <g>
    <Solid x={-65} y={-24} z={-14} w={470} d={345} h={14} top="#a8bc88" front="#8b9f75" side="#698b66" />
    <g transform={floorMatrix}>
      <rect x="-58" y="-16" width="456" height="330" rx="22" fill="#a6bd84" />
      <ellipse cx="170" cy="228" rx="199" ry="78" fill="#e6dfc6" /><ellipse cx="170" cy="228" rx="187" ry="68" fill="#657d69" /><ellipse cx="170" cy="228" rx="172" ry="58" fill="#e3dfc5" /><ellipse cx="170" cy="228" rx="168" ry="55" fill="#9ab675" />
      {[-1, 0, 1].map(i => <path key={i} d={`M${170 + i * 52} 174V282`} stroke="#b7c78f" strokeWidth=".8" />)}
      <path d="M3 228H337M170 174V282" stroke="#d7d8ae" strokeWidth="3" />
      <ellipse cx="170" cy="228" rx="31" ry="24" fill="#d3d6b6" stroke="#f4edcf" strokeWidth="5" /><ellipse cx="170" cy="228" rx="25" ry="18" fill="#668f8a" /><ellipse cx="170" cy="228" rx="13" ry="10" fill="#c4d4b8" /><ellipse cx="170" cy="228" rx="7" ry="5" fill="#719a91" />
      <rect x="-35" y="121" width="410" height="32" rx="8" fill="#b9b9a4" />
    </g>
    <Solid x={-20} y={-15} w={380} d={110} h={122} top="#e3e0cf" front={stone} side="#c6cdbb" />
    <polygon points={`${p(-8, 95.2, 14)} ${p(348, 95.2, 14)} ${p(348, 95.2, 110)} ${p(-8, 95.2, 110)}`} fill={glass} />
    {[20, 53, 87, 120].map(z => <Solid key={z} x={-24} y={91} z={z} w={388} d={11} h={5} top="#fff8e5" front="#dfdcc7" side="#b3bda9" />)}
    {Array.from({ length: 46 }, (_, i) => {
      const x = -5 + i * 7.7;
      return <g key={i}>
        {[59, 93].map(z => <polygon key={z} points={`${p(x, 104, z - 4)} ${p(x + 2, 104, z - 4)} ${p(x + 4.4, 104, z + 9)} ${p(x + 2, 104, z + 24)} ${p(x, 104, z + 24)} ${p(x - 2, 104, z + 9)}`} fill="#faf3df" stroke="#c5cab6" strokeWidth=".4" />)}
        <path d={`M${p(x + 1, 105, 55)}L${p(x + 1, 105, 116)}`} stroke="#dfdfc7" strokeWidth=".5" />
        <polygon points={`${p(x, 103, 27)} ${p(x + 2.5, 103, 27)} ${p(x + 2.5, 103, 49)} ${p(x, 103, 49)}`} fill="#eae9d3" />
      </g>;
    })}
    {[-20, 340].map(x => <g key={x}><Solid x={x} y={94} w={20} d={9} h={121} top="#fff6e2" front="#e2e1cd" side="#afbda9" />{[28, 61, 95].map(z => <polygon key={z} points={`${p(x + 6, 104, z)} ${p(x + 14, 104, z)} ${p(x + 14, 104, z + 15)} ${p(x + 6, 104, z + 15)}`} fill="#6b8378" />)}</g>)}
    <Solid x={-26} y={-20} z={122} w={392} d={122} h={8} top="#efe9d7" front="#e0dbc4" side="#c0c7b1" />
    <Floor x={-16} y={-10} z={130.2} w={372} d={100} fill="#bcbba7" />
    <Solid x={104} y={5} z={130} w={130} d={57} h={28} top="#eddfc4" front="#e8e1ca" side="#bfc5af" />
    <Floor x={101} y={2} z={159} w={136} d={63} fill="#b8785a" />
    <Solid x={134} y={96} z={3} w={72} d={34} h={5} top="#f1ead6" front="#c8cbb5" side="#adbba4" />
    {[0, 1, 2, 3].map(i => <Solid key={i} x={126 - i * 4} y={124 + i * 6} w={88 + i * 8} d={7} h={8 - i * 2} top="#e0dfc8" front="#b7c0a7" side="#9fad95" />)}
    <Solid x={128} y={97} z={33} w={84} d={30} h={5} top="#f7efd9" front="#d0d1ba" side="#adb9a1" />
    {[135, 200].map(x => <Solid key={x} x={x} y={119} z={4} w={5} d={4} h={29} top="#977857" front="#6d4a34" side="#947354" />)}
    <g transform={`translate(${(170 - 228) * .78 - 35} ${(170 + 228) * .32 - 66})`}><path className="palace-fountain-water" d="M0 0V-45M0-2Q-16-51-27-16M0-4Q15-48 27-14M0-2Q-8-29-17-9M0-2Q8-29 17-9" stroke="#e4f3dc" strokeWidth="1.6" fill="none" /><ellipse rx="26" ry="7" fill="none" stroke="#cee0bf" opacity=".65" /></g>
    <path d={`M${p(169, 21, 159)}L${p(169, 21, 205)}`} stroke="#9d8b66" strokeWidth="1.8" />
    <g transform={`translate(${(169 - 21) * .78 - 35} ${(169 + 21) * .32 - 270})`}><path d="M0 0Q17-3 33 7L33 24Q16 14 0 18Z" fill="#c14c3a" /><path d="M16 5L18 10H24L19 14 21 20 16 16 11 20 13 14 8 10H14Z" fill="#f5d371" /></g>
    {[-38, 365].map(x => <g key={x}>{[152, 194, 262].map(y => <g key={y} transform={`translate(${(x - y) * .78 - 35} ${(x + y) * .32 - 65})`}><ellipse cy="3" rx="17" ry="7" fill="#627e55" opacity=".35" /><path d="M0 0V-28" stroke="#8c7954" strokeWidth="4" /><ellipse cy="-30" rx="14" ry="22" fill="#4c7852" /><ellipse cx="-4" cy="-35" rx="8" ry="16" fill="#73995f" /></g>)}</g>)}
  </g>;
}
