import { useLanguage } from "@/components/UI/LanguageProvider";
import type { MinigameConfig } from "@/lib/palace/stations/types";
import type { QuestionAnswer } from "@/lib/palace/question-types";
import SafeStationImage from "./SafeStationImage";
import { ReceptionHallVisual } from "./ChoiceWithVisualGame";
import { OvalTable, GuestGroups, MicrophoneStudy, BunkerSection } from "./StationVisuals";

export default function StationDiscovery({ game, answer }: { game: MinigameConfig; answer?: QuestionAnswer }) {
  const { t } = useLanguage();
  let src: string | undefined;
  switch (game.type) {
    case "choice_with_visual": return game.id.startsWith("pkt-") ? <ReceptionHallVisual assets={game.assets} solved/> : <OvalTable hierarchy solved/>;
    case "ruler_slider": return game.id === "th-m2-rotary-dials"
      ? <div className="discovery-number"><strong>{t("72,5", "72.5")} <small>m</small></strong><span>{t("CHIỀU DÀI ĐƯỜNG HẦM", "TUNNEL LENGTH")}</span></div>
      : <div className="discovery-number"><strong>{String(answer || 500)}</strong><span>{t("KHÁCH", "GUESTS")}</span><GuestGroups value={Number(answer) || 500}/></div>;
    case "number_count_input": return <SafeStationImage className="palace-image-frame" src={game.assets.observeImage} alt={t("Mặt bàn họp Phòng Nội Các", "The Cabinet meeting table")}><MicrophoneStudy/></SafeStationImage>;
    case "stepped_slider_choices": return <OvalTable count={game.steps[typeof answer === "number" ? answer : 2].value}/>;
    case "rebus_word_input": src = game.assets.revealImage; break;
    case "image_hotspot": return <figure className="discovery-detail"><SafeStationImage frame="observation" src={game.assets.zoomedAnswerImage} alt={game.config.revealLabel}/><figcaption>{game.config.revealLabel}</figcaption></figure>;
    case "interactive_clock_event": return <div className="discovery-number"><strong>{Array.isArray(answer) ? answer[0] : 10}<small>h</small></strong><span>30 / 04 / 1975</span></div>;
    case "sliding_puzzle": src = game.assets.puzzleImage; break;
    case "timing_pointer_stop": return <div className="discovery-number"><strong>{String(answer || 2)}</strong><span>{t("QUẢ BOM · 08/04/1975", "BOMBS · 8 APRIL 1975")}</span></div>;
    case "ordered_card_flip": return <div className="pf-craft-layout is-result terminal-timeline-result">
      <ol className="terminal-history" aria-label={t("Dòng thời gian của chiếc trực thăng", "The helicopter’s timeline")}>
        {game.cards.map(card => <li key={card.order}>
          <SafeStationImage src={card.image} alt="" className="terminal-history-image"/>
          <div>
            <p className="terminal-card-date">{card.timeLabel}</p>
            <h3>{card.title}</h3>
            <p>{card.description}</p>
          </div>
        </li>)}
      </ol>
    </div>;
    case "aircraft_jigsaw_quiz": return <div className="aircraft-discovery"><SafeStationImage className="palace-image-frame" src={game.assets.targetAircraftImage} alt={t("Trực thăng trưng bày trên mái Dinh", "The helicopter on the Palace roof")}/></div>;
    case "blueprint_passcode_input": return <div className="discovery-blueprint drafting-plate palace-image-frame"><BunkerSection/><strong>{t("2 – 5 – 2", "2 – 5 – 2")}</strong><span>{t("Cửa hầm đã mở", "Bunker door unlocked")}</span></div>;
    case "morse_visual_decode": return <div className="discovery-transmission"><small>RX / 04.1975</small><div className="telegraph-tape">{[...game.morseConfig.encodedWord].map((letter,i) => <span key={i}>{letter}</span>)}</div><p>{t("Tín hiệu đã được giải mã.", "Transmission decoded.")}</p></div>;
    case "photo_verify_with_demo": return <figure className="discovery-photo"><SafeStationImage className="palace-image-frame" src={game.config.demoSampleImage} alt={t("Ảnh tư liệu máy vô tuyến điện quân sự", "Reference photograph of the military radio")}/><figcaption>{answer === "demo" ? t("Đã hoàn thành bằng ảnh mẫu.", "Completed using a sample.") : answer === "verified" ? t("Kết quả xác thực đã lưu · Ảnh tư liệu minh họa", "Verification saved · Reference photograph shown") : t("Ảnh tư liệu minh họa", "Reference photograph")}</figcaption></figure>;
  }
  return src ? <figure className="discovery-photo"><SafeStationImage frame="observation" src={src} alt={t("Ảnh tư liệu của khám phá", "Reference photograph for this discovery")}/></figure> : null;
}
