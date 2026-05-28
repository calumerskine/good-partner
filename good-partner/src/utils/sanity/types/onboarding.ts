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

export type WelcomeStep = {
  _type: "welcomeStep";
  _key: string;
  title: string;
  subtitle: string;
  ctaText: string;
};

export type QuizPreambleStep = {
  _type: "quizPreambleStep";
  _key: string;
  title: string;
  subtitle?: string;
  estimatedTime?: string;
  ctaText: string;
};

export type QuizStep = {
  _type: "quizStep";
  _key: string;
  title: string;
  subtitle?: string;
  questions: OnboardingQuestion[];
};

export type DimensionsStep = {
  _type: "dimensionsStep";
  _key: string;
  title: string;
  subtitle?: string;
};

export type AccountCreationStep = {
  _type: "accountCreationStep";
  _key: string;
  title: string;
  subtitle?: string;
};

export type SpiderGraphStep = {
  _type: "spiderGraphStep";
  _key: string;
  title: string;
  subtitle?: string;
  dimensions?: { key: string; label: string }[];
};

export type ProgramGenerationStep = {
  _type: "programGenerationStep";
  _key: string;
  title: string;
  loadingMessages?: string[];
  testimonials: { quote: string; author: string }[];
};

export type ProgramDisplayStep = {
  _type: "programDisplayStep";
  _key: string;
  title: string;
  subtitle?: string;
};

export type CommitmentContractStep = {
  _type: "commitmentContractStep";
  _key: string;
  title: string;
  body: string;
  ctaLabel: string;
};

export type PaywallStep = {
  _type: "paywallStep";
  _key: string;
  title: string;
  subtitle?: string;
  features: string[];
  ctaLabel: string;
};

export type CompletionStep = {
  _type: "completionStep";
  _key: string;
  title: string;
  subtitle?: string;
  ctaLabel: string;
};

export type OnboardingStep =
  | WelcomeStep
  | QuizPreambleStep
  | QuizStep
  | DimensionsStep
  | AccountCreationStep
  | SpiderGraphStep
  | ProgramGenerationStep
  | ProgramDisplayStep
  | CommitmentContractStep
  | PaywallStep
  | CompletionStep;

export type OnboardingFlow = {
  _id: string;
  title: string;
  steps: OnboardingStep[];
};
