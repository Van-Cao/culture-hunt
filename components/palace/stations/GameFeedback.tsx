import { useLanguage } from "@/components/UI/LanguageProvider";
import { stationText } from "@/lib/palace/stations";
import type { MinigameConfig } from "@/lib/palace/stations/types";

export default function GameFeedback({ config, wrongAttempts }: { config: MinigameConfig; wrongAttempts: number }) {
  const { locale } = useLanguage();
  if (!wrongAttempts) return null;
  const message = wrongAttempts === 1 ? config.onWrong.firstWrongHint || config.onWrong.message || config.onWrong.defaultMessage : config.onWrong.message || config.onWrong.defaultMessage || config.onWrong.firstWrongHint;
  return <p className="pf-hint station-hint" role="status">{stationText(message || "", locale)}</p>;
}
