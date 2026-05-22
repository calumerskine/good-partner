export const actionQuery = /* groq */ `
  *[_type == "action" && _id == $id][0] {
    _id,
    actionId,
    title,
    description,
    rationale,
    sources,
    primaryDimensionTag,
    livingSituationTag,
    relationshipStateTag,
    momentTag,
    intensityLevel
  }
`;
