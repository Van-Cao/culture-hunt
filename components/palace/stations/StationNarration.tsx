"use client";
import { useEffect, useRef, useState } from "react";
import { AudioLines, Pause, Play, RotateCcw } from "lucide-react";
import { useLanguage } from "@/components/UI/LanguageProvider";

export default function StationNarration({ src, paragraphs }: { src: string; paragraphs: string[] }) {
  const { locale, t } = useLanguage();
  const audio = useRef<HTMLAudioElement>(null);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const [mode, setMode] = useState<"loading" | "audio" | "speech" | "text">("loading");
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [notice, setNotice] = useState("");

  const text = paragraphs.join("\n\n");
  useEffect(() => {
    const controller = new AbortController();

    fetch(src, { method: "HEAD", signal: controller.signal }).then(r => {
      setMode(r.ok && (r.headers.get("content-type") || "").startsWith("audio/") ? "audio" : "speechSynthesis" in window ? "speech" : "text");
    }).catch(() => { if (!controller.signal.aborted) setMode("speechSynthesis" in window ? "speech" : "text"); });
    return () => { controller.abort(); if (utterance.current && "speechSynthesis" in window) { utterance.current = null; window.speechSynthesis.cancel(); } };
  }, [src]);
  useEffect(() => { const media = audio.current; return () => { media?.pause(); }; }, [mode]);
  function speak() {
    const synth = window.speechSynthesis;
    utterance.current = null;
    synth.cancel();
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = locale === "vi" ? "vi-VN" : "en-GB";
    const voice = synth.getVoices().find(v => v.lang.startsWith(locale));
    if (!voice) { setMode("text"); setPlaying(false); setPaused(false); setNotice(t("Thiết bị chưa có giọng đọc phù hợp. Đọc trọn câu chuyện bên dưới.", "No matching narration voice is installed. Read the complete story below.")); return; }
    speech.voice = voice; speech.rate = .9;
    speech.onend = () => { if (utterance.current !== speech) return; setPlaying(false); setPaused(false); utterance.current = null; };
    speech.onerror = () => { if (utterance.current !== speech) return; setPlaying(false); setPaused(false); setNotice(t("Chưa phát được giọng đọc. Bạn vẫn có thể đọc câu chuyện bên dưới.", "Narration is unavailable. The full story is below.")); };
    utterance.current = speech; synth.speak(speech); setPlaying(true); setPaused(false);
  }
  async function toggle() {
    if (mode === "audio") {
      if (playing) { audio.current?.pause(); return; }
      try { await audio.current?.play(); } catch { setMode("speechSynthesis" in window ? "speech" : "text"); setPlaying(false); }
      return;
    }
    if (mode !== "speech") return;
    const synth = window.speechSynthesis;
    if (playing) { synth.pause(); setPlaying(false); setPaused(true); return; }
    if (paused && synth.paused) { synth.resume(); setPlaying(true); setPaused(false); return; }
    speak();
  }
  function replay() {
    if (mode === "audio" && audio.current) { audio.current.currentTime = 0; setPosition(0); void audio.current.play().catch(() => { setMode("speechSynthesis" in window ? "speech" : "text"); setPlaying(false); }); }
    else if (mode === "speech") { utterance.current = null; speak(); }
  }
  return <div className="checkpoint-audio">
    {mode === "audio" && <audio ref={audio} src={src} preload="metadata" onLoadedMetadata={e => setDuration(e.currentTarget.duration)} onTimeUpdate={e => setPosition(e.currentTarget.currentTime)} onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setPosition(0); }} onError={() => { setMode("speechSynthesis" in window ? "speech" : "text"); setPlaying(false); }}/>}
    <div className="checkpoint-audio-heading"><AudioLines aria-hidden="true" size={20}/><span>{t("Thuyết minh di sản", "Heritage narration")}<small>{mode === "audio" ? t("Bản thu âm", "Recorded narration") : mode === "speech" ? t("Giọng đọc trên thiết bị", "On-device narration") : t("Bản đọc đầy đủ bên dưới", "Full transcript below")}</small></span><span className={`narration-wave ${playing ? "is-playing" : ""}`} aria-hidden="true">{[0, 1, 2, 3, 4].map(i => <i key={i}/>)}</span></div>
    <div className="checkpoint-audio-controls"><button className="checkpoint-audio-play" disabled={mode === "text" || mode === "loading"} aria-label={playing ? t("Tạm dừng câu chuyện", "Pause story") : t("Nghe câu chuyện", "Listen to story")} onClick={() => void toggle()}>{playing ? <Pause aria-hidden="true" size={21}/> : <Play aria-hidden="true" size={21}/>}</button><div>{mode === "audio" ? <input type="range" aria-label={t("Tiến độ câu chuyện", "Story progress")} min={0} max={duration || 1} step={.1} value={Math.min(position, duration)} onChange={e => { const value = Number(e.target.value); if (audio.current) audio.current.currentTime = value; setPosition(value); }}/> : <small>{paused ? t("Đã tạm dừng", "Paused") : playing ? t("Đang kể câu chuyện…", "Narrating…") : t("Sẵn sàng đọc câu chuyện", "Ready to read the story")}</small>}</div><button aria-label={t("Nghe lại từ đầu", "Replay from start")} disabled={mode === "text" || mode === "loading"} onClick={replay}><RotateCcw aria-hidden="true" size={17}/></button></div>
    {notice && <p role="status">{notice}</p>}
  </div>;
}
