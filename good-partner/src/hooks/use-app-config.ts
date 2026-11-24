import { useQuery } from '@tanstack/react-query'
import { Copy } from '@/constants/copy'
import { appConfigQueryKey, fetchAppConfig } from '@/utils/sanity/api/app-config'

export function useAppConfig() {
  return useQuery({ queryKey: appConfigQueryKey, queryFn: fetchAppConfig })
}

/**
 * Global copy with a per-field fallback. GROQ returns `null` for an unset
 * field, so a spread over `Copy.chrome` would blank it — every field is `??`.
 */
export function useChrome() {
  const chrome = useAppConfig().data?.chrome
  const err = chrome?.genericErrorState
  return {
    todayTab: chrome?.todayTabLabel ?? Copy.chrome.todayTabLabel,
    profileTab: chrome?.profileTabLabel ?? Copy.chrome.profileTabLabel,
    retry: chrome?.retryCta ?? Copy.chrome.retryCta,
    loading: chrome?.loadingLabel ?? Copy.chrome.loading,
    genericError: {
      heading: err?.heading ?? Copy.chrome.genericErrorState.heading,
      body: err?.body ?? Copy.chrome.genericErrorState.body,
      cta: err?.cta ?? Copy.chrome.genericErrorState.cta,
    },
    programWeeks: chrome?.programWeeksLabel ?? Copy.chrome.programWeeksLabel,
    programActions: chrome?.programActionsLabel ?? Copy.chrome.programActionsLabel,
    effort: {
      easy: chrome?.effortLabels?.easy ?? Copy.chrome.effortLabels.easy,
      moderate: chrome?.effortLabels?.moderate ?? Copy.chrome.effortLabels.moderate,
      vulnerable: chrome?.effortLabels?.vulnerable ?? Copy.chrome.effortLabels.vulnerable,
    },
    continueCta: chrome?.continueCta ?? Copy.chrome.continueCta,
    finishCta: chrome?.finishCta ?? Copy.chrome.finishCta,
    backCta: chrome?.backCta ?? Copy.chrome.backCta,
    closeCta: chrome?.closeCta ?? Copy.chrome.closeCta,
  }
}
