export type UserProgress = {
  programId: number
  programName: string
  currentWeek: number
  weekTheme: string
  completedActions: number
  totalActions: number
  todayActionId?: string
}
