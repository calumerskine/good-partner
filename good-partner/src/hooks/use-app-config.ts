import { useQuery } from 'react-query'
import { appConfigQueryKey, fetchAppConfig } from '@/utils/sanity/api/app-config'

export function useAppConfig() {
  return useQuery(appConfigQueryKey, fetchAppConfig)
}
