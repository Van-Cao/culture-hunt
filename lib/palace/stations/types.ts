import type { TerminalGame } from "./terminal-types";
import type { QuestionAnswer } from "../question-types";

export type StationCheckpointId = "reception" | "cabinet" | "rooftop" | "bunker";
export type PercentRect = { x: number; y: number; width: number; height: number };
export type BaseGame = {
  id: string; pieceIndex: number; pieceLabel: string; question: string;
  knowledgeCard: { title: string; body: string; enableImageZoom?: boolean };
  onWrong: { message?: string; firstWrongHint?: string; defaultMessage?: string; visualAction?: string; allowRetry: boolean };
};
export type ChoiceGame = BaseGame & {
  type: "choice_with_visual";
  assets: { initialImage: string; successImage?: string };
  options: { id: string; label: string }[];
};
export type RulerGame = BaseGame & {
  type: "ruler_slider";
  config: { min: number; max: number; step: number; initialValue: number; unit: string; showIncrementButtons: boolean };
};
export type RebusGame = BaseGame & {
  type: "rebus_word_input";
  assets: { clueImages: { src: string; alt: string }[]; revealImage: string };
  /** wordLengthsEn: letter boxes for the English answer, when the rebus only works in Vietnamese. */
  config: { wordLengths: number[]; wordLengthsEn?: number[]; ignoreDiacritics: boolean; caseInsensitive: boolean };
};
export type HotspotGame = BaseGame & {
  type: "image_hotspot";
  assets: { paintingImage: string; zoomedAnswerImage: string };
  config: { enableZoomPan: boolean; hotspotNote: string; revealLabel: string;
    mobileFallbackChoices: { id: string; label: string; cropImage: string }[] };
};
export type CountGame = BaseGame & {
  type: "number_count_input";
  assets: { observeImage: string; markedAnswerImage: string };
  config: { min: number; max: number; enableImageZoom: boolean };
};
export type SteppedGame = BaseGame & {
  type: "stepped_slider_choices";
  assets: { observeImage: string };
  steps: { stepIndex: number; id: string; value: number; shortLabel: string; description: string }[];
};
export type ClockGame = BaseGame & {
  type: "interactive_clock_event";
  config: { clockHours: number[]; initialHour: number; snapToAllowedHours: boolean };
  events: { id: string; hour: number; timeLabel: string; description: string }[];
};
export type MinigameConfig = TerminalGame | ChoiceGame | RulerGame | RebusGame | HotspotGame | CountGame | SteppedGame | ClockGame;
export type StationConfig = {
  audioEnabled?: boolean; stationId: string; checkpointId: StationCheckpointId; stationOrder: number;
  title: string; subtitle: string; xpReward: 150; xpAwardPolicy: "once_per_station";
  entryFlow: { reuseFromStation: string; keepCameraAndSamplePhotoModal: boolean;
    disableOnboardingSpotlightIfAlreadySeen: boolean; hubLayout: "2x2_puzzle_cover"; coverImagePlaceholder: string };
  minigames: MinigameConfig[];
  completion: { panoramaImage: string;
    actions: { listenStoryLabel?: string; readStoryLabel?: string; continueLabel: string } };
};
export type StationGameProps<T extends MinigameConfig> = {
  config: T; solved: boolean; busy: boolean; wrongAttempts: number;
  initialAnswer?: QuestionAnswer;
  onComplete: (answer: QuestionAnswer) => Promise<boolean | null>;
};
