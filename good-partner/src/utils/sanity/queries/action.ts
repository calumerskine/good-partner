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
    intensityLevel,
    visualStyle { accent, surfaceTint, headingFont }
  }
`;

/**
 * Titles only, for the "kept so far" log. A separate query rather than N
 * `actionQuery` fetches: the log grows to 20 rows, and the row needs nothing
 * but the name.
 */
export const actionTitlesQuery = /* groq */ `
  *[_type == "action" && actionId in $actionIds] {
    actionId,
    title
  }
`;
