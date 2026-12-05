import { ContentError } from '@/utils/sanity/normalise'

/** A content query's retry: a `ContentError` is the dataset's, the same on every try, so the error state shows at
 *  once; a network failure is retried twice, as the shared query client does. */
export function retryUnlessContent(failureCount: number, error: unknown): boolean {
  return !(error instanceof ContentError) && failureCount < 2
}
