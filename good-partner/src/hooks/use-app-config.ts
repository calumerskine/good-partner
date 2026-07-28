import { useQuery } from '@tanstack/react-query'
import { appConfigQueryKey, fetchAppConfig } from '@/utils/sanity/api/app-config'

export function useAppConfig() {
  return useQuery({ queryKey: appConfigQueryKey, queryFn: fetchAppConfig })
}
