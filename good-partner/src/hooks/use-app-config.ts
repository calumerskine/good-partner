import { useQuery } from '@tanstack/react-query'
import type { Copy } from '@/constants/copy'
import { useCopy } from '@/hooks/use-copy'
import { appConfigQueryKey, fetchAppConfig } from '@/utils/sanity/api/app-config'
import { retryUnlessContent } from '@/utils/sanity/retry'

/** The six dimensions and the score steps. Errors with `ContentError` when config cannot draw the spider. */
export function useAppConfig() {
  return useQuery({ queryKey: appConfigQueryKey, queryFn: fetchAppConfig, retry: retryUnlessContent })
}

export type Chrome = Copy['chrome'] & {
  loading: string
  retry: string
  genericError: Copy['chrome']['genericErrorState']
}

/**
 * Kept for the frozen kit only (`components/sheet.tsx` reads `closeCta`, `components/ui/button.tsx` reads
 * `loading`) and the placeholder root (`retry`, `genericError`). New code reads `useCopy().chrome`. The three short
 * names are aliases of `loadingLabel`, `retryCta` and `genericErrorState`.
 */
export function useChrome(): Chrome {
  const chrome = useCopy().chrome
  return { ...chrome, loading: chrome.loadingLabel, retry: chrome.retryCta, genericError: chrome.genericErrorState }
}
