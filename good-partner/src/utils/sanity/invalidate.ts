import type { QueryClient } from '@tanstack/react-query'

export function invalidateSanityQueries(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: ['sanity'] })
}
