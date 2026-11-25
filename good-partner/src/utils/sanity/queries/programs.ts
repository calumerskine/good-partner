export const programsQuery = /* groq */ `
  *[_type == "program"] | order(programId asc) {
    _id,
    programId,
    name,
    primaryDimension,
    supportingDimension,
    eligibilityCriteria,
    minCompletedPrograms,
    "nextPrograms": nextPrograms[]->programId,
    weeks[] {
      weekNumber,
      theme,
      outcome,
      focusDimension,
      primaryFocus,
      supportingFocus,
      intensityTarget,
      actions
    }
  }
`
