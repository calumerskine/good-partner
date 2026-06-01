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

export type AppConfig = {
  _id: string
  title?: string
  dimensions: AppDimension[]
}
