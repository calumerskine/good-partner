export type UserProgress = {
  programId: number
  programName: string
  currentWeek: number
  weekTheme: string | null
  completedActions: number
  totalActions: number
  todayActionId: string | null
}
