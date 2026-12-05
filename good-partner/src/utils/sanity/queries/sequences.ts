/** Param `$programId`: every profile's sequence of one program. */
export const sequencesQuery = /* groq */ `
  *[_type == "programSequence" && program->programId == $programId]{
    "programId": program->programId, profile,
    "slots": slots[]{ "action": action->actionId, "backup": backup->actionId, "alternate": alternate->actionId }
  }
`
