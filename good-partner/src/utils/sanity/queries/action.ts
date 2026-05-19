export const actionQuery = /* groq */ `
  *[_type == "action" && _id == $id][0] {
    _id,
    actionId,
    text,
    rationale,
    primaryDimensionTag,
    livingSituationTag,
    relationshipStateTag,
    momentTag,
    intensityLevel
  }
`
