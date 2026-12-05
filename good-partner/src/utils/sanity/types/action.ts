import type { DimensionId, FeedbackType, Intensity, Moment } from '@/types/domain'

export type Action = {
  actionId: string
  title: string
  description: string
  /** "Why this works", on the card's back. */
  rationale: string
  /** The CMS's one `;`-separated line, split. */
  sources: string[]
  dimension: DimensionId
  moment: Moment
  intensity: Intensity
  estimatedMinutes: number
  feedbackType: FeedbackType
}
