import { useQuery } from '@tanstack/react-query'
import { userProgressQueryKey, fetchUserProgress } from '@/utils/supabase/api/user-progress'

export function useUserProgress() {
  return useQuery({
    queryKey: userProgressQueryKey,
    queryFn: fetchUserProgress,
  })
}
