"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Play } from "lucide-react";
import { useLanguage } from "@/components/UI/LanguageProvider";
import type { StationGameProps } from "@/lib/palace/stations/types";
import type { MorseGame } from "@/lib/palace/stations/terminal-types";

function MorsePulse({ code, reduced }: { code: string; reduced: boolean | null }) {
  const [phase, setPhase] = useState(0);
  const on = phase % 2 === 0;
  const last = code.length * 2 - 1;

  useEffect(() => {
    if (reduced) return;
    const duration = on ? (code[phase >> 1] === "-" ? 540 : 180) : phase === last ? 1200 : 180;
    const timer = setTimeout(() => setPhase(phase === last ? 0 : phase + 1), duration);
    return () => clearTimeout(timer);
  }, [code, last, on, phase, reduced]);

  return <i className={`terminal-led ${!reduced && on ? "is-lit" : ""}`} aria-hidden="true"/>;
}

const symbols = (code: string) => code.replaceAll(".", "·").replaceAll("-", "−");

export default function MorseDecoder({ config, busy, onComplete }: StationGameProps<MorseGame>) {
  const { t } = useLanguage();
  const reduced = useReducedMotion();
  const groups = config.morseConfig.morseCode.trim().split(/\s+/);
  const { referenceTable } = config.morseConfig;
  const [letters, setLetters] = useState(() => groups.map(() => ""));
  const [active, setActive] = useState(0);
  const [replay, setReplay] = useState(0);
  const [pending, setPending] = useState(false);
  const slots = useRef<(HTMLButtonElement | null)[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chart = useId();
  const spokenCode = (code: string) => [...code].map(mark =>
    mark === "." ? t("chấm", "dot") : t("gạch", "dash"),
  ).join(" ");

  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current); }, []);

  function enter(char: string, code: string) {
    if (busy || pending || timer.current !== null) return;
    const next = letters.map((letter, index) => index === active ? char : letter);
    setLetters(next);
    if (code !== groups[active]) {
      if (!reduced) slots.current[active]?.animate(
        [{ translate: "0" }, { translate: "-5px" }, { translate: "5px" }, { translate: "0" }], { duration: 300 },
      );
      return;
    }

    const missing = groups.findIndex((group, index) => referenceTable.find(item => item.char === next[index])?.code !== group);
    if (missing !== -1) {
      setActive(missing);
      setReplay(replay + 1);
      return;
    }

    setPending(true);
    timer.current = setTimeout(async () => {
      try { await onComplete(next.join("")); }
      finally { timer.current = null; setPending(false); }
    }, reduced ? 0 : 520);
  }

  const currentCode = groups[active];
  return <div className="pf-craft-layout is-play bunker-morse">
    <section className={`terminal-telegraph bunker-signal ${pending ? "is-decoded" : ""}`} aria-label={t("Tín hiệu đang giải", "Signal being decoded")}>
      <div className="bunker-signal-slots" role="group" aria-label={t("Các nhóm Morse và chữ đã giải", "Morse groups and decoded letters")}>
        {letters.map((letter, index) => {
          const code = groups[index];
          const matches = referenceTable.find(item => item.char === letter)?.code === code;
          return <button key={index} type="button" ref={node => { slots.current[index] = node; }}
            className={matches ? "is-correct" : letter ? "is-wrong" : ""}
            aria-current={active === index ? "step" : undefined}
            aria-label={`${t("Ô", "Slot")} ${index + 1}: ${spokenCode(code)}; ${letter || t("Trống", "Empty")}${letter ? matches ? t(", đúng", ", correct") : t(", chưa đúng", ", incorrect") : ""}`}
            onClick={() => { setActive(index); setReplay(replay + 1); }} disabled={pending || busy}>
            <span>{letter || "_"}</span>
            <code>{symbols(code)}</code>
          </button>;
        })}
      </div>
      <div className="bunker-signal-line">
        <MorsePulse key={`${active}:${replay}`} code={currentCode} reduced={reduced || pending}/>
        <code aria-live="polite" aria-label={`${t("Nhóm", "Group")} ${active + 1}: ${spokenCode(currentCode)}`}>{symbols(currentCode).split("").join(" ")}</code>
        <button type="button" className="terminal-play" disabled={Boolean(reduced) || pending} onClick={() => setReplay(replay + 1)}>
          <Play aria-hidden="true" size={16}/>{t("Phát lại", "Replay")}
        </button>
      </div>
    </section>
    <section className="bunker-morse-reference" aria-labelledby={chart}>
      <h3 id={chart}>{t("Bảng Morse A–Z", "A–Z Morse chart")}</h3>
      <div className="bunker-morse-keys">
        {referenceTable.map(({ char, code }) => <button key={char} type="button" disabled={busy || pending}
          aria-label={`${char}: ${spokenCode(code)}`} onClick={() => enter(char, code)}><b>{char}</b><code>{symbols(code)}</code></button>)}
      </div>
    </section>
  </div>;
}
