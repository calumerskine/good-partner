export const profilePageQuery = /* groq */ `
  *[_type == "profilePage"][0] {
    _id,
    title,
    subtitle,
    chartTitle,
    strengthLabel,
    focusLabel,
  }
`;

export const todayPageQuery = /* groq */ `
  *[_type == "todayPage"][0] {
    _id,
    title,
    subtitle,
    actionTitle,
    completeCta,
    reflectionPrompt,
    reflectionOptions[] { value, label },
  }
`;
