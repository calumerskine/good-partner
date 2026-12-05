export const actionsQuery = /* groq */ `
  *[_type == "action"]{
    actionId, title, description, rationale, sources,
    "dimension": primaryDimensionTag, "moment": momentTag, "intensity": intensityLevel,
    estimatedMinutes, feedbackType
  }
`
