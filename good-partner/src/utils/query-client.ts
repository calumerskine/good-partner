import { MutationCache, QueryClient } from '@tanstack/react-query'

export const queryClient: QueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 2,
    },
  },
  // A refused write may be an ended session (review 18-I1: the database answers it with no rows and refuses its
  // writes). The profile is read again, and an ended session reads it as no row: the shell's dead-session path signs
  // the device out at once, rather than at the next foreground or token refresh.
  mutationCache: new MutationCache({
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: ['db', 'profile'] })
    },
  }),
})
