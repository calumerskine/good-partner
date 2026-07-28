import { useEffect, type ReactNode } from 'react'
import { AppState, type AppStateStatus, Platform } from 'react-native'
import { useQueryClient } from '@tanstack/react-query'
import { createClient } from '@sanity/client'
import { invalidateSanityQueries } from '@/utils/sanity/invalidate'

const LISTEN_TYPES = [
  'config',
  'onboardingFlow',
  'program',
  'action',
  'todayPage',
  'profilePage',
] as const

function ensureEventSource() {
  if (Platform.OS === 'web') return
  const g = globalThis as typeof globalThis & { EventSource?: unknown }
  if (g.EventSource) return
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const RNEventSource = require('react-native-sse').default
  g.EventSource = RNEventSource
}

function createListenClient() {
  const token = process.env.EXPO_PUBLIC_SANITY_TOKEN
  return createClient({
    projectId: process.env.EXPO_PUBLIC_SANITY_PROJECT_ID!,
    dataset: process.env.EXPO_PUBLIC_SANITY_DATASET ?? 'production',
    apiVersion: process.env.EXPO_PUBLIC_SANITY_API_VERSION ?? '2026-05-15',
    useCdn: false,
    ...(token ? { token } : {}),
  })
}

export function SanitySyncProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (__DEV__) {
      ensureEventSource()
      const listenClient = createListenClient()
      const subscription = listenClient
        .listen(
          `*[_type in $types]`,
          { types: [...LISTEN_TYPES] },
          {
            includeResult: false,
            events: ['mutation', 'welcome', 'reconnect'],
            tag: 'gp-dev-sanity-sync',
          },
        )
        .subscribe({
          next: (update) => {
            if (update.type === 'mutation') {
              void invalidateSanityQueries(queryClient)
            }
          },
          error: (err) => {
            console.warn(
              '[SanitySync] listen failed — set EXPO_PUBLIC_SANITY_TOKEN (viewer) for live CMS updates',
              err,
            )
          },
        })
      return () => subscription.unsubscribe()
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
