export const profilePageQuery = /* groq */ `
  *[_type == "profilePage"][0] {
    _id,
    title,
    subtitle,
  }
`;

export const todayPageQuery = /* groq */ `
  *[_type == "todayPage"][0] {
    _id,
    title,
    subtitle,
    actionTitle,
  }
`;
