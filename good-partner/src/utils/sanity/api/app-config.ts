import { client } from '@/utils/sanity/client'
import { toAppConfig } from '@/utils/sanity/normalise'
import { appConfigQuery } from '@/utils/sanity/queries/app-config'
import type { AppConfig } from '@/utils/sanity/types/app-config'

export const appConfigQueryKey = ['sanity', 'app-config'] as const

/** Throws `ContentError` when config cannot draw the spider (A §6.4). */
export async function fetchAppConfig(): Promise<AppConfig> {
  return toAppConfig(await client.fetch<unknown>(appConfigQuery))
}
