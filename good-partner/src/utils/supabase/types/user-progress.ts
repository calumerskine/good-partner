export type UserProgress = {
  programId: number
  programName: string
  currentDay: number
  totalActions: number
  completedActions: number
  lastCompletedAt: string | null
  /** The enrolment's `{ day: actionId }` swaps (spec §6.2); null when none were assigned. */
  swaps?: Record<string, string> | null
}
