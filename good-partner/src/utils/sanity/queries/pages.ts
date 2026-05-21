export const profilePageQuery = /* groq */ `
  *[_type == "profilePage"][0] {
    _id,
    title,
    subtitle,
  }
`;
