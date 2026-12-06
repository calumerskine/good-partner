import type { DimensionId, Intensity, ProfileKey, RelationshipState } from '@/types/domain'

/** One of a program's four stages: five actions, shown as "Stage N · Theme". */
export type Stage = { theme: string; intent: string; intensity: Intensity }

export type Program = {
  programId: number
  name: string
  primaryDimension: DimensionId
  supportingDimension: DimensionId
  eligibilityCriteria: RelationshipState[]
  minCompletedPrograms: number
  nextPrograms: number[]
  /** The one reason a strained user reads; `null` when the program has none. */
  reasonInDifficulty: string | null
  stages: [Stage, Stage, Stage, Stage]
}

/** The 20 slots of one program for one profile, each an action id with its backup and alternate. */
export type ProgramSequence = {
  programId: number
  profile: ProfileKey
  slots: { action: string; backup: string; alternate: string }[]
}
