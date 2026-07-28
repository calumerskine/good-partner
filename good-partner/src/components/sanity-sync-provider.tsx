import { useEffect, type ReactNode } from 'react'
import { AppState, type AppStateStatus } from 'react-native'
import { useQueryClient } from '@tanstack/react-query'
import { invalidateSanityQueries } from '@/utils/sanity/invalidate'

/** How often to pull Sanity in __DEV__. RN has no reliable EventSource for client.listen(). */
const DEV_POLL_MS = 2000

/**
 * Keeps Sanity-backed react-query caches fresh.
 *
 * - __DEV__: poll-invalidate every 2s (Sanity's SSE listen needs EventSource;
 *   XHR polyfills are unreliable on React Native, so we don't use them).
 * - production: invalidate when the app returns to the foreground.
 */
export function SanitySyncProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (__DEV__) {
      const id = setInterval(() => {
        void invalidateSanityQueries(queryClient)
      }, DEV_POLL_MS)
      return () => clearInterval(id)
    }

    const onChange = (state: AppStateStatus) => {
      if (state === 'active') {
        void invalidateSanityQueries(queryClient)
      }
    }
    const sub = AppState.addEventListener('change', onChange)
    return () => sub.remove()
  }, [queryClient])

  return children
}
