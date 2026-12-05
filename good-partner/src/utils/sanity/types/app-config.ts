/** The three optional lines a CMS-authored state carries. */
export type ScreenState = {
  heading?: string
  body?: string
  cta?: string
}

export type ScoreBand = {
  min: number
  max: number
  label: string
  copy: string
}

export type AppDimension = {
  id: string
  name: string
  description?: string
  /** The round's one line under the dimension name. */
  summary?: string
  scoreBands?: ScoreBand[]
}

/** Global copy that rides the boot query — no extra fetch, no loading flash. */
export type AppChrome = {
  todayTabLabel?: string
  profileTabLabel?: string
  retryCta?: string
  loadingLabel?: string
  genericErrorState?: ScreenState
  /** Variable: {weeks}. */
  programWeeksLabel?: string
  /** Variable: {actions}. */
  programActionsLabel?: string
  effortLabels?: { easy?: string; moderate?: string; vulnerable?: string }
  continueCta?: string
  finishCta?: string
  backCta?: string
  closeCta?: string
}

export type AppConfig = {
  _id: string
  title?: string
  dimensions: AppDimension[]
  chrome?: AppChrome
}
