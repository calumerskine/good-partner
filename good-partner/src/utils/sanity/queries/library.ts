/**
 * Every action's tags, for the swap (spec §6.2) and the side deck (§6.5). Tags
 * only, no copy: the whole library in one small read. `id` is the `actionId`.
 */
export const libraryQuery = /* groq */ `
  *[_type == "action" && defined(actionId)] {
    "id": actionId,
    primaryDimensionTag,
    livingSituationTags,
    relationshipStateTags,
    momentTag,
    intensityLevel,
    estimatedMinutes
  }
`;
