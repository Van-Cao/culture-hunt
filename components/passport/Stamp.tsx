import { useId } from "react";
import type { CheckpointId } from "@/lib/palace/checkpoints";

type Shape = "circle" | "oval" | "rect" | "octagon" | "scallop";
export const stampStyle: Record<CheckpointId, { no: string; ink: string; shape: Shape; label: { vi: string; en: string } }> = {
  facade: { no: "01", ink: "#a8352a", shape: "circle", label: { vi: "MẶT TIỀN", en: "FAÇADE" } },
  reception: { no: "02", ink: "#2d4a7a", shape: "oval", label: { vi: "KHÁNH TIẾT", en: "RECEPTION" } },
  cabinet: { no: "03", ink: "#6a4524", shape: "rect", label: { vi: "NỘI CÁC", en: "CABINET" } },
  rooftop: { no: "04", ink: "#2f5d3a", shape: "octagon", label: { vi: "SÂN THƯỢNG", en: "ROOFTOP" } },
  bunker: { no: "05", ink: "#4a3566", shape: "scallop", label: { vi: "TẦNG HẦM", en: "BUNKER" } },
};

/** Line drawings drawn in a 200×200 box, centred on the stamp. */
export function StampIcon({ id }: { id: CheckpointId }) {
  const line = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round" as const };
  if (id === "facade") return <g {...line}><path d="M64 84h72M68 84v30h64V84M66 95h68M66 105h68M60 118h80M92 76h16"/><path strokeWidth={1.1} d="M74 85v28M80 85v28M86 85v28M92 85v28M98 85v28M104 85v28M110 85v28M116 85v28M122 85v28M128 85v28"/></g>;
  if (id === "reception") return <g {...line}><path d="M100 70v12M76 90q24 12 48 0M82 100q18 9 36 0M100 82v20M88 116l12 6 12-6"/><g fill="currentColor" stroke="none"><circle cx="76" cy="96" r="2.6"/><circle cx="124" cy="96" r="2.6"/><circle cx="84" cy="106" r="2.4"/><circle cx="116" cy="106" r="2.4"/><circle cx="100" cy="110" r="3"/></g></g>;
  if (id === "cabinet") return <g {...line}><ellipse cx="100" cy="98" rx="30" ry="14"/><g fill="currentColor" stroke="none">{[[70, 80], [86, 76], [100, 75], [114, 76], [130, 80], [70, 116], [86, 120], [100, 121], [114, 120], [130, 116], [62, 98], [138, 98]].map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3.2"/>)}</g></g>;
  if (id === "rooftop") return <g {...line}><path d="M68 82h60M98 82v6M80 100q0-12 18-12h6q12 0 12 12v2q0 8-12 8H92q-12 0-12-10zM116 98h24l4-6M84 118h30M90 110v8M108 110v8M86 98h10"/></g>;
  return <g {...line}><rect x="74" y="88" width="52" height="30" rx="3"/><circle cx="88" cy="103" r="6"/><circle cx="88" cy="103" r="1.6" fill="currentColor"/><path d="M102 96h16M102 103h16M102 110h10M118 88l10-20"/><circle cx="128" cy="67" r="2" fill="currentColor"/></g>;
}

function Outline({ shape }: { shape: Shape }) {
  if (shape === "circle") return <><circle cx="100" cy="100" r="90" strokeWidth="4"/><circle cx="100" cy="100" r="80" strokeWidth="1.4"/><circle cx="100" cy="100" r="52" strokeWidth="1.2"/></>;
  if (shape === "oval") return <><ellipse cx="100" cy="100" rx="94" ry="76" strokeWidth="4"/><ellipse cx="100" cy="100" rx="86" ry="68" strokeWidth="1.4"/></>;
  if (shape === "rect") return <><rect x="14" y="30" width="172" height="140" rx="10" strokeWidth="4"/><rect x="22" y="38" width="156" height="124" rx="6" strokeWidth="1.4"/></>;
  if (shape === "octagon") return <><path d="M64 12h72l52 52v72l-52 52H64l-52-52V64z" strokeWidth="4"/><path d="M68 22h64l46 46v64l-46 46H68l-46-46V68z" strokeWidth="1.4"/><circle cx="100" cy="100" r="50" strokeWidth="1.2"/></>;
  const points = Array.from({ length: 29 }, (_, i) => {
    const angle = i / 28 * Math.PI * 2, radius = i % 2 ? 86 : 92;
    return `${(100 + radius * Math.cos(angle)).toFixed(1)} ${(100 + radius * Math.sin(angle)).toFixed(1)}`;
  });
  return <><path d={`M${points.join("L")}Z`} strokeWidth="3"/><circle cx="100" cy="100" r="76" strokeWidth="1.4"/><circle cx="100" cy="100" r="50" strokeWidth="1.2"/></>;
}

/** A passport stamp. `date` is printed in the centre; an empty stamp is a dashed placeholder. */
export default function Stamp({ id, locale, date, empty = false, label }: { id: CheckpointId; locale: "vi" | "en"; date?: string; empty?: boolean; label: string }) {
  const arc = `pp-arc-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const style = stampStyle[id];
  const ring = style.shape === "circle" || style.shape === "octagon" || style.shape === "scallop";
  const name = style.label[locale];
  const place = locale === "vi" ? "DINH ĐỘC LẬP" : "INDEPENDENCE PALACE";
  // The English place name is longer, so its lettering is set a size smaller to fit the same ring.
  const vi = locale === "vi";
  const text = { fontFamily: "var(--font-vietnamese-body), system-ui, sans-serif", fontWeight: 700, fill: "currentColor", stroke: "none" };
  const mono = { fontFamily: "var(--font-field-mono), ui-monospace, monospace", fontWeight: 500, fontSize: 10, fill: "currentColor", stroke: "none" };
  return <svg viewBox="0 0 200 200" role="img" aria-label={label} className="pp-stamp-svg" style={{ color: empty ? "#b4ad94" : style.ink }}>
    <g fill="none" stroke="currentColor" filter={empty ? undefined : "url(#passport-ink)"} strokeDasharray={empty ? "5 6" : undefined}>
      <Outline shape={style.shape}/>
      {ring ? <>
        <path id={arc} d="M100 100m-66 0a66 66 0 1 1 132 0a66 66 0 1 1 -132 0" stroke="none"/>
        <text {...text} fontSize={vi ? 12 : 10.5} letterSpacing={vi ? 1 : 0.4}><textPath href={`#${arc}`} textLength="404" lengthAdjust="spacing">{`${place} ✦ ${name} ✦ CULTURE HUNT ✦`}</textPath></text>
      </> : <>
        <text {...text} x="100" y="62" textAnchor="middle" fontSize={vi ? 11 : 10} letterSpacing={vi ? 1.6 : 0.8}>{place}</text>
        <text {...text} x="100" y="156" textAnchor="middle" fontSize="11" letterSpacing="1.4">{name}</text>
      </>}
      {empty ? <>
        <text {...text} x="100" y="98" textAnchor="middle" fontSize="11" fontWeight={600} letterSpacing="1">{locale === "vi" ? "CHƯA CÓ DẤU" : "NOT STAMPED"}</text>
        <text {...mono} x="100" y="116" textAnchor="middle" fontSize="12">Nº {style.no}</text>
      </> : <>
        <g transform={`translate(0 ${ring ? 0 : 3})`}><StampIcon id={id}/></g>
        {ring && <text {...mono} x="100" y="70" textAnchor="middle">Nº {style.no}</text>}
        <text {...mono} x="100" y={ring ? 137 : 139} textAnchor="middle" letterSpacing=".5">{date || "✦"}</text>
      </>}
    </g>
  </svg>;
}

/** Shared ink texture; render once per page that shows stamps. */
export function StampInkFilter() {
  return <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
    <defs>
      <filter id="passport-ink" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves={2} seed={4} result="grain"/>
        <feDisplacementMap in="SourceGraphic" in2="grain" scale={2.4} xChannelSelector="R" yChannelSelector="G" result="rough"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.055" numOctaves={3} seed={11} result="blot"/>
        <feColorMatrix in="blot" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.45" result="mask"/>
        <feComposite in="rough" in2="mask" operator="in"/>
      </filter>
    </defs>
  </svg>;
}
