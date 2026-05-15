export type OnboardingQuestionInputType = 'select_one' | 'select_many' | 'number';

export type OnboardingQuestionOption = {
  value: string;
  label: string;
};

export type OnboardingQuestion = {
  _key?: string;
  key: string;
  title: string;
  type: OnboardingQuestionInputType;
  options?: OnboardingQuestionOption[];
};

export type OnboardingFlow = {
  _id: string;
  title: string;
  steps?: OnboardingQuestion[];
};
