export const onboardingFlowsQuery = /* groq */ `
  *[_type == "onboardingFlow"] {
    _id,
    title,
    steps[] {
      _key,
      key,
      title,
      type,
      options[] {
        value,
        label
      }
    }
  }
`;
