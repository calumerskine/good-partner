export const programsQuery = /* groq */ `
  *[_type == "program"] | order(programId asc){
    programId, name, primaryDimension, supportingDimension, eligibilityCriteria, minCompletedPrograms,
    "nextPrograms": nextPrograms[]->programId,
    reasonInDifficulty,
    stages[]{ theme, intent, intensity }
  }
`
