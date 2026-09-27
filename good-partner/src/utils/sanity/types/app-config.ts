import type { ScreenState } from '@/utils/sanity/types/pages'
import type { BadgeStyle } from '@/utils/theme/visual-style'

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
  color?: string
  scoreBands?: ScoreBand[]
}

/** Global copy that rides the boot query — no extra fetch, no loading flash. */
export type AppChrome = {
  todayTabLabel?: string
  profileTabLabel?: string
  retryCta?: string
  loadingLabel?: string
  genericErrorState?: ScreenState
  programLengthLabel?: string
  continueCta?: string
  finishCta?: string
  backCta?: string
}

export type AppConfig = {
  _id: string
  title?: string
  dimensions: AppDimension[]
  /** Tag value → look. Consumed through `resolveBadge`, never read directly. */
  badgeStyles?: BadgeStyle[]
  /** `ruler` | `dots` | `minimalBar` — validated by `resolveProgressStyle`. */
  progressStyle?: string
  chrome?: AppChrome
}
