export type AppDimension = {
  id: string
  name: string
  description?: string
  color?: string
}

export type AppConfig = {
  _id: string
  title?: string
  dimensions: AppDimension[]
}
