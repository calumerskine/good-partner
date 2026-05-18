import { useCallback, useEffect, useRef, useState } from 'react'
import { useSQLiteContext } from 'expo-sqlite'
import {
  clearOnboardingState,
  generateId,
  getOnboardingState,
  markOnboardingComplete,
  upsertOnboardingState,
  type OnboardingStateRow,
} from '@/utils/sqlite/onboarding'

export function useOnboardingState() {
  const db = useSQLiteContext()
  const [state, setState] = useState<OnboardingStateRow | null | undefined>(undefined)
  const [error, setError] = useState<Error | null>(null)
  const idRef = useRef<string | null>(null)

  useEffect(() => {
    getOnboardingState(db)
      .then((row) => {
        setState(row)
        if (row) idRef.current = row.id
      })
      .catch((e) => {
        setError(e instanceof Error ? e : new Error(String(e)))
        setState(null)
      })
  }, [db])

  const saveState = useCallback(
    async (currentStep: string, answers: Record<string, unknown>) => {
      if (!idRef.current) idRef.current = generateId()
      try {
        await upsertOnboardingState(db, idRef.current, currentStep, answers)
      } catch (e) {
        console.error('[sqlite] Failed to save onboarding state', e)
      }
    },
    [db]
  )

  const clearState = useCallback(async () => {
    try {
      await clearOnboardingState(db)
      setState(null)
      idRef.current = null
    } catch (e) {
      console.error('[sqlite] Failed to clear onboarding state', e)
    }
  }, [db])

  const markComplete = useCallback(async () => {
    try {
      await markOnboardingComplete(db)
      setState((prev) => (prev ? { ...prev, completedAt: new Date().toISOString() } : prev))
    } catch (e) {
      console.error('[sqlite] Failed to mark onboarding complete', e)
    }
  }, [db])

  return {
    state: state ?? null,
    isLoading: state === undefined,
    error,
    completedAt: state?.completedAt ?? null,
    saveState,
    clearState,
    markComplete,
  }
}
