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
    livingSituationTags,
    relationshipStateTags,
    momentTag,
    intensityLevel
  }
`;

/**
 * The title and dimension of each kept day, for the "Kept so far" log and the
 * kept-day sheet. A separate query rather than N `actionQuery` fetches: the log
 * grows to 20 rows, and neither needs more than the name and the dimension.
 */
export const actionSummariesQuery = /* groq */ `
  *[_type == "action" && actionId in $actionIds] {
    actionId,
    title,
    primaryDimensionTag,
    rationale,
    sources
  }
`;
