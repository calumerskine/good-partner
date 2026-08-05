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
  controlsConfig?: ControlsConfig;
};

export type AccountCreationStep = {
  _type: "accountCreationStep";
  _key: string;
  title: string;
  subtitle?: string;
  controlsConfig?: ControlsConfig;
};

/** Presentation only — the price never comes from here. */
export type PaywallPackage = {
  _key?: string;
  /** Matched against `PurchasesPackage.identifier`, e.g. `$rc_annual`. */
  rcPackageId: string;
  title?: string;
  badge?: string;
  subtitle?: string;
  features?: string[];
};

export type PaywallStep = {
  _type: "paywallStep";
  _key: string;
  /** Present the RevenueCat dashboard paywall; the fields below are the fallback. */
  useRevenueCatPaywall?: boolean;
  /** Specific RevenueCat offering; unset means the current one. */
  offeringId?: string;
  title: string;
  subtitle?: string;
  features: string[];
  packages?: PaywallPackage[];
  ctaLabel: string;
  controlsConfig?: ControlsConfig;
};

export type BridgeStep = {
  _type: "bridgeStep";
  _key: string;
  contextLabel?: string;
  title: string;
  insight?: string;
  actionEyebrow?: string;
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
};
