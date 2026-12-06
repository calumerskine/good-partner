// The SQLSTATEs the v1 revision migration raises, so a caller can tell a
// repeat from a broken rule. errors.check.mjs asserts every code here appears
// in supabase/migrations/20261205000001_v1_revision.sql (GP301 retired with
// email_in_use, dropped by 20261205000002).

export const DB_ERROR = {
  /** The slot is already done, or already swapped: a repeat. */
  repeat: '23505',
  notActive: 'GP001',
  outOfOrder: 'GP002',
  wrongAction: 'GP003',
  dayFull: 'GP004',
  notPulled: 'GP005',
  frozen: 'GP010',
  swapNotActive: 'GP101',
  noSwapsLeft: 'GP102',
  swapDone: 'GP103',
  swapWrongAction: 'GP104',
  swapInRun: 'GP105',
  swapMismatch: 'GP106',
  baselineSet: 'GP201',
  eventFrozen: 'GP202',
  /**
   * Refused. Covers "not signed in" from delete_account and every row-security refusal (Postgres raises 42501 for a write a policy
   * rejects, such as a write on a run that is not the caller's). It does not
   * mean the session is gone: never sign a user out on it.
   */
  denied: '42501',
} as const

export type DbErrorKind = keyof typeof DB_ERROR | 'other'

const BY_CODE = new Map<string, keyof typeof DB_ERROR>(
  (Object.keys(DB_ERROR) as (keyof typeof DB_ERROR)[]).map((k) => [DB_ERROR[k], k]),
)

/** Reads `e.code` when `e` is an object (a PostgrestError keeps it); anything else is `other`. */
export function dbErrorKind(e: unknown): DbErrorKind {
  if (e === null || typeof e !== 'object' || !('code' in e)) return 'other'
  const code = (e as { code: unknown }).code
  return (typeof code === 'string' && BY_CODE.get(code)) || 'other'
}
