import type { DimensionId } from '@/types/domain'

/** One of the six dimensions, as config holds it: the spider's labels, the intro's lines, the Me tab's bands. */
export type Dimension = {
  id: DimensionId
  name: string
  description: string
  /** Sorted by `min`. `label` is `''` when the CMS leaves it unset. */
  bands: { min: number; max: number; label: string; copy: string }[]
}

/** How far the spider graph moves (config.scoreSteps). */
export type ScoreSteps = { perAction: number; completionBonus: number }

export type AppConfig = { dimensions: Dimension[]; scoreSteps: ScoreSteps }
