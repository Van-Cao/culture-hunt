"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useLanguage } from "@/components/UI/LanguageProvider";

type Playback = "idle" | "loading" | "playing" | "paused" | "ended" | "error";
type Props = {
  src: string;
  duration: number;
  paragraphStarts: number[];
  title: string;
  artwork: string;
  onParagraph?: (index: number) => void;
  onSeekReady?: (seek: (seconds: number) => void) => void;
};

const formatTime = (seconds: number) => {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

export default function NarrationPlayer({ src, duration, paragraphStarts, title, artwork, onParagraph, onSeekReady }: Props) {
  const { t } = useLanguage();
  const audio = useRef<HTMLAudioElement>(null);
  const lastParagraph = useRef(-1);
  const [status, setStatus] = useState<Playback>("idle");
  const [position, setPosition] = useState(0);
  const [actualDuration, setActualDuration] = useState(duration);

  const syncPosition = useCallback((seconds: number) => {
    setPosition(seconds);
    if (seconds <= 0 && lastParagraph.current === -1) return;
    const paragraph = Math.max(0, paragraphStarts.findLastIndex(start => start <= seconds));
    if (paragraph === lastParagraph.current) return;
    lastParagraph.current = paragraph;
    onParagraph?.(paragraph);
  }, [onParagraph, paragraphStarts]);

  const seek = useCallback((seconds: number) => {
    const media = audio.current;
    if (!media?.hasAttribute("src") || media.error) return;
    media.currentTime = Math.max(0, Math.min(actualDuration, seconds));
    syncPosition(media.currentTime);
  }, [actualDuration, syncPosition]);

  useEffect(() => { onSeekReady?.(seek); }, [onSeekReady, seek]);

  async function play() {
    const media = audio.current;
    if (!media || media.error) return;
    if (!media.hasAttribute("src")) media.src = src;
    if (media.ended) seek(0);
    setStatus("loading");
    try {
      await media.play();
    } catch (error) {
      if (audio.current === media && !(error instanceof DOMException && error.name === "AbortError")) setStatus("error");
    }
  }

  const activated = status !== "idle" && status !== "error";
  useEffect(() => {
    if (!activated || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    if (typeof MediaMetadata !== "undefined") {
      session.metadata = new MediaMetadata({ title, artist: "Culture Hunt · Dinh Độc Lập", artwork: [{ src: artwork }] });
    }
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ["play", () => { void audio.current?.play().catch(() => setStatus("error")); }],
      ["pause", () => audio.current?.pause()],
      ["seekbackward", () => seek((audio.current?.currentTime ?? 0) - 10)],
      ["seekforward", () => seek((audio.current?.currentTime ?? 0) + 10)],
    ];
    const installed: MediaSessionAction[] = [];
    for (const [action, handler] of handlers) {
      try { session.setActionHandler(action, handler); installed.push(action); } catch { /* Action unavailable on this browser. */ }
    }
    return () => {
      for (const action of installed) session.setActionHandler(action, null);
      session.metadata = null;
      session.playbackState = "none";
    };
  }, [activated, artwork, seek, title]);

  useEffect(() => {
    if (!activated || !("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = status === "playing" || status === "loading" ? "playing" : "paused";
  }, [activated, status, seek]);

  useEffect(() => {
    const media = audio.current;
    return () => {
      if (!media?.hasAttribute("src")) return;
      media.pause();
      media.removeAttribute("src");
      media.load();
    };
  }, []);

  const playing = status === "playing";
  const loading = status === "loading";
  const label = status === "ended" ? t("Nghe lại", "Listen again")
    : playing ? t("Tạm dừng", "Pause")
      : loading ? t("Đang tải…", "Loading…")
        : t("Nghe câu chuyện", "Listen to the story");
  const total = formatTime(actualDuration);
  const elapsed = formatTime(position);
  return <div className={`narration-player is-${status}`} role="group" aria-label={t("Trình phát thuyết minh", "Narration player")}
    onKeyDown={event => {
      if (!activated || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      seek((audio.current?.currentTime ?? 0) + (event.key === "ArrowLeft" ? -5 : 5));
    }}>
    <audio ref={audio} preload="none"
      onLoadedMetadata={event => { if (Number.isFinite(event.currentTarget.duration)) setActualDuration(event.currentTarget.duration); }}
      onTimeUpdate={event => syncPosition(event.currentTarget.currentTime)}
      onWaiting={event => { if (!event.currentTarget.paused) setStatus("loading"); }}
      onStalled={event => { if (!event.currentTarget.paused && event.currentTarget.readyState < 3) setStatus("loading"); }}
      onCanPlay={event => { if (!event.currentTarget.paused) setStatus("playing"); }}
      onPlaying={() => setStatus("playing")}
      onPause={event => { if (!event.currentTarget.ended && !event.currentTarget.error) setStatus("paused"); }}
      onEnded={() => setStatus("ended")}
      onError={() => setStatus("error")}/>
    <div className="narration-heading">
      <button className="narration-play" type="button" disabled={status === "error"}
        aria-label={loading ? t("Hủy phát", "Cancel playback") : label}
        onClick={() => {
          const media = audio.current;
          if (media && !media.paused && !media.ended) media.pause();
          else void play();
        }}>
        {loading ? <span className="narration-spinner" aria-hidden="true"/>
          : playing ? <Pause size={22} aria-hidden="true"/>
            : status === "ended" ? <RotateCcw size={22} aria-hidden="true"/> : <Play size={22} aria-hidden="true"/>}
      </button>
      <div><strong>{label}</strong><small>{t("Thuyết minh", "Narration")} · {total}</small></div>
      <span className={`narration-wave ${playing ? "is-playing" : ""}`} aria-hidden="true">
        {[0, 1, 2, 3, 4].map(index => <i key={index}/>)}
      </span>
    </div>
    <div className="narration-progress">
      <input type="range" min={0} max={actualDuration} step={0.1} value={Math.min(position, actualDuration)}
        disabled={!activated} style={{ "--p": `${Math.min(100, position / actualDuration * 100)}%` } as CSSProperties}
        aria-label={t("Tiến độ thuyết minh", "Narration progress")}
        aria-valuetext={t(`${elapsed} trên ${total}`, `${elapsed} of ${total}`)}
        onChange={event => seek(event.currentTarget.valueAsNumber)}/>
      <small>{elapsed} / {total}</small>
    </div>
    {status === "error" && <p role="status">{t(
      "Chưa phát được bản thu. Bạn vẫn có thể đọc câu chuyện bên dưới.",
      "The recording can't play right now. The full story is below.",
    )}</p>}
  </div>;
}
