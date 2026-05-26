export type UserProgress = {
  programId: number
  programName: string
  currentDay: number
  totalActions: number
  completedActions: number
  lastCompletedAt: string | null
}
