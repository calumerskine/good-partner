import { createContext, useContext } from 'react'
import type { SharedValue } from 'react-native-reanimated'

export const ProgressCtx = createContext<SharedValue<number> | null>(null)

export function useProgressWidth(): SharedValue<number> {
  const ctx = useContext(ProgressCtx)
  if (!ctx) throw new Error('useProgressWidth must be used within Wizard')
  return ctx
}
