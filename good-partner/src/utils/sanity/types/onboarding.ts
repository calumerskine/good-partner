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
  whereToStartLabel?: string;
  /** Variables: {dimension} (lower-cased), {copy} (the score band's fragment). */
  scoreSentence?: string;
  /** Variables: {first}, {firstScore}, {second}, {secondScore}, {program}. */
  whereToStartBody?: string;
  programsLabel?: string;
  bestMatchLabel?: string;
  alternativeLabel?: string;
  chooseCta?: string;
  previewCta?: string;
  /** Variables: {primary}, {supporting}. */
  matchReasonWeakest?: string;
  matchReasonDefault?: string;
  /** The program screen's heading. Variables: {first}, {second} — the two lowest dimensions. */
  programTitle?: string;
  /** Under the program heading. Variables: {first}, {second}. */
  programSubtitle?: string;
  /** Over the alternatives, under the best match. */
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
  firstActionPreview?: string;
  firstActionLabel?: string;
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
  actionEyebrow?: string;
  insightLabel?: string;
  ctaLabel?: string;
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
  };
};
