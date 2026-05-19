import { useQuery } from 'react-query'
import { userProgressQueryKey, fetchUserProgress } from '@/utils/supabase/api/user-progress'

export function useUserProgress() {
  return useQuery(userProgressQueryKey, fetchUserProgress)
}
