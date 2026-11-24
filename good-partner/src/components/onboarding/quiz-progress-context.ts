import { createContext, useContext } from 'react'
import type { SharedValue } from 'react-native-reanimated'

/**
 * The quiz bar's progress, 0 to 1. The onboarding scene owns it (the bar is in
 * its HUD) and provides it through `StepHudProvider`; the wizard is its only
 * writer (`progress-spring`).
 */
export const ProgressCtx = createContext<SharedValue<number> | null>(null)

export function useProgressWidth(): SharedValue<number> {
  const ctx = useContext(ProgressCtx)
  if (!ctx) throw new Error('useProgressWidth must be used inside a StepHudProvider')
  return ctx
}
