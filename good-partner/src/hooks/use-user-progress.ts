import { useQuery } from '@tanstack/react-query'
import {
  fetchLatestProgram,
  fetchUserProgress,
  latestProgramQueryKey,
  userProgressQueryKey,
} from '@/utils/supabase/api/user-progress'

/** The active program. Null once the last day is kept — see `useLatestProgram`. */
export function useUserProgress() {
  return useQuery({
    queryKey: userProgressQueryKey,
    queryFn: fetchUserProgress,
  })
}

/** The active program, else the most recently completed one. */
export function useLatestProgram() {
  return useQuery({
    queryKey: latestProgramQueryKey,
    queryFn: fetchLatestProgram,
  })
}
