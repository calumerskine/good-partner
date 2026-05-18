import { useQuery } from 'react-query'
import { client } from '@/utils/sanity/client'
import { brandThemeQuery } from '@/utils/sanity/queries/brand-theme'
import type { BrandTheme } from '@/utils/sanity/types/brand-theme'

export const brandThemeQueryKey = ['brand-theme'] as const

export async function fetchBrandTheme(): Promise<BrandTheme | null> {
  return client.fetch<BrandTheme | null>(brandThemeQuery)
}

export function useBrandTheme() {
  return useQuery(brandThemeQueryKey, fetchBrandTheme)
}
