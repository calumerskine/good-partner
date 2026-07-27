export const actionQuery = /* groq */ `
  *[_type == "action" && actionId == $actionId][0] {
    _id,
    actionId,
    title,
    description,
    estimatedMinutes,
    rationale,
    sources,
    primaryDimensionTag,
    livingSituationTag,
    relationshipStateTag,
    momentTag,
    intensityLevel
  }
`;
