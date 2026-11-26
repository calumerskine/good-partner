import type { PaywallTimelineEntry } from "@/utils/sanity/types/paywall";

export type OnboardingQuestionInputType =
  | "select_one"
  | "select_many"
  | "number"
  | "text";

export type OnboardingQuestionOption = {
  value: string;
  label: string;
  score?: number | null;
  mapsToDimension?: string;
};

export type OnboardingQuestion = {
  _key?: string;
  key: string;
  title: string;
  type: OnboardingQuestionInputType;
  options?: OnboardingQuestionOption[];
  dimension?: string;
  isBlindSpot?: boolean;
  isOpenText?: boolean;
  subtext?: string;
  placeholder?: string;
};

export type ControlsConfig = {
  showControls?: boolean;
  showBack?: boolean;
  backLabel?: string;
  ctaLabel?: string;
};

export type WelcomeStep = {
  _type: "welcomeStep";
  _key: string;
  title: string;
  subtitle?: string;
  ctaText: string;
  signInPrompt?: string;
  controlsConfig?: ControlsConfig;
};

export type QuizStep = {
  _type: "quizStep";
  _key: string;
  title: string;
  subtitle?: string;
  preamble?: {
    title: string;
    subtitle?: string;
    estimatedTime?: string;
    ctaText: string;
  };
  showPreamble?: boolean;
  showProgressBar?: boolean;
  /** `round` is one dimension's two cards, dealt together; `cards` (the default) is a plain run. */
  layout?: "cards" | "round";
  /** The dimension a `round` scores. Unused for `cards`. */
  dimension?: string;
  questions: OnboardingQuestion[];
  controlsConfig?: ControlsConfig;
};

export type ResultsStep = {
  _type: "resultsStep";
  _key: string;
  title: string;
  subtitle?: string;
  aiAnalysisEnabled?: boolean;
  programCards: {
    _key: string;
    ctaLabel: string;
  }[];
  loadingLabel?: string;
  scoresLabel?: string;
  /** Screen-reader label per score. Variables: {label}, {score}, {max}. */
  scoreA11yLabel?: string;
  /** Variables: {dimension} (lower-cased, set in bold), {copy} (the score band's fragment). */
  scoreSentence?: string;
  /** The legend beside "Your scores", and what a lowest row says to a screen reader. */
  startHereLabel?: string;
  bestMatchLabel?: string;
  chooseCta?: string;
  previewCta?: string;
  /** Variables: {primary}, {supporting}. */
  matchReasonWeakest?: string;
  matchReasonDefault?: string;
  /** The program screen's heading. Variables: {first}, {second} — the two lowest dimensions. */
  programTitle?: string;
  /** Under the program heading. Variables: {first}, {second}. */
  programSubtitle?: string;
  /** In place of `programSubtitle` when the best match works only one of the two
   *  lowest. Variables: {dimension} — that one's name. */
  programSubtitleOne?: string;
  /** In place of `programSubtitle` when the best match works neither of the two lowest. */
  programSubtitleNone?: string;
  /** Over the alternative, under the best match. */
  alternativesLabel?: string;
  /** The scores screen's button, which opens the program screen. */
  seeProgramCta?: string;
  controlsConfig?: ControlsConfig;
};

export type ProgramOverviewStep = {
  _type: "programOverviewStep";
  _key: string;
  title: string;
  tagline?: string;
  freeWeekCta: string;
  backCtaLabel?: string;
  controlsConfig?: ControlsConfig;
};

export type AccountCreationStep = {
  _type: "accountCreationStep";
  _key: string;
  title: string;
  subtitle?: string;
  dividerLabel?: string;
  emailSignUpCta?: string;
  emailSignInCta?: string;
  emailPlaceholder?: string;
  /** Variable: {min}. */
  passwordPlaceholder?: string;
  /** Under the email field when Create account is pressed with an invalid address. */
  emailError?: string;
  /** Under the password field when it is too short. Variable: {min}. */
  passwordError?: string;
  createAccountCta?: string;
  signInCta?: string;
  toSignInLink?: string;
  toSignUpLink?: string;
  googleCta?: string;
  connectionError?: string;
  /** Variable: {error} — the underlying message. */
  syncFailedMessage?: string;
  retryFailedMessage?: string;
  saveFailedMessage?: string;
  confirmEmailState?: { heading?: string; body?: string };
  controlsConfig?: ControlsConfig;
};

/**
 * The trial promise, not the sale. Nothing is purchasable here — the first week
 * is free for everyone, and the purchase screen is `PaywallPage`, shown once
 * that week's actions are done.
 */
export type PaywallStep = {
  _type: "paywallStep";
  _key: string;
  title: string;
  subtitle?: string;
  /** Copy only. The rule is `TRIAL_DAYS` in `@/utils/paywall/access`. */
  trialDays?: number;
  timeline?: PaywallTimelineEntry[];
  features?: string[];
  ctaLabel?: string;
  footnote?: string;
  controlsConfig?: ControlsConfig;
};

export type BridgeStep = {
  _type: "bridgeStep";
  _key: string;
  contextLabel?: string;
  title: string;
  insight?: string;
  insightLabel?: string;
  ctaLabel?: string;
  /** Under the week track. Variables: {week}, {weeks}. */
  weekCaption?: string;
  /** A tile, spoken. Variable: {day}. */
  tileLabel?: string;
  /** Today's tile, spoken. Variable: {day}. */
  todayTileLabel?: string;
  /** The dealt card's flip hint; also heads its back. */
  cardFlipHint?: string;
  /** The back's way home. */
  cardBackHint?: string;
  /** After the action's minutes on the card. */
  minutesUnit?: string;
  /** The deck's count pill. Variable: {count}, set in bold. */
  deckLabel?: string;
  /** The deck's count, spoken. Variable: {count}. */
  deckA11yLabel?: string;
  controlsConfig?: ControlsConfig;
};

export type OnboardingStep =
  | WelcomeStep
  | QuizStep
  | ResultsStep
  | ProgramOverviewStep
  | AccountCreationStep
  | PaywallStep
  | BridgeStep;

export type OnboardingFlow = {
  _id: string;
  title: string;
  steps: OnboardingStep[];
  quizMessages?: {
    selectOneError?: string;
    selectManyError?: string;
    numberError?: string;
    textError?: string;
    numberPlaceholder?: string;
    /** The preamble's time chip. Variable: {time} — the quiz step's estimated time. */
    preambleTimeLabel?: string;
    /** The preamble's second chip. */
    preambleNote?: string;
    /** The note's skip button. */
    noteSkip?: string;
    /** The note's seal button. */
    noteSeal?: string;
    /** Characters left under the note. Variable: {n}. */
    noteCounter?: string;
    /** Title once the note is sealed. */
    noteSealedTitle?: string;
    /** Caption on the sealed envelope. */
    noteEnvelope?: string;
    /** The button after the note, into the results. */
    noteNext?: string;
    /** The token tray, read as one element. Variable: {done}. */
    trayA11y?: string;
    /** Announced when a round closes. Variable: {dimension}. */
    trayDone?: string;
  };
};
