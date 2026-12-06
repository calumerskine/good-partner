// Pure mappers between the database's snake_case rows and the app's camelCase
// rows (architecture §6.2). The row types live here and are re-exported by the
// api file that owns each table. Checked by rows.check.mjs.

import type {
  Clock,
  DayKey,
  DayState,
  DimensionId,
  Feedback,
  Instant,
  LivingSituation,
  ProfileKey,
  RelationshipState,
  Scores,
  SwapReason,
} from '@/types/domain'
import type { Insert, Row, Update } from '@/utils/supabase/types/database'

export type RunRow = {
  id: string
  programId: number
  programName: string
  profile: ProfileKey
  /** 20 action ids, slot 1 first. */
  sequence: string[]
  status: 'active' | 'completed' | 'abandoned'
  enrolledOn: DayKey
  enrolledAt: Instant
  completedAt: Instant | null
}

export type CompletionRow = {
  id: string
  runId: string
  slot: number
  actionId: string
  dimension: DimensionId
  dayKey: DayKey
  pulledForward: boolean
  feedback: Feedback | null
  note: string | null
  celebrationLine: string | null
  /** The server's clock, whatever the client sent. */
  completedAt: Instant
}

export type DayRowDb = {
  runId: string
  dayKey: DayKey
  state: DayState
  slot: number
  remindAt: Instant | null
  onItAt: Instant | null
  closedBy: 'user' | 'notification' | null
  oneMore: boolean
}

export type SwapRow = {
  runId: string
  slot: number
  originalActionId: string
  replacementActionId: string
  kind: 'backup' | 'alternate'
  reason: SwapReason | null
  createdAt: Instant
}

export type ProfileRow = {
  id: string
  livingSituation: LivingSituation | null
  relationshipState: RelationshipState | null
  blindspotDimension: DimensionId | null
  /** All six dimensions, each 0 to 100, when set (the server refuses anything else). */
  baselineScores: Scores | null
  /** 0 to 1200. */
  relationshipAgeMonths: number | null
  onboardingCompletedAt: Instant | null
  onboardingFreeText: string | null
  sealedLetter: string | null
  sealedLetterAt: Instant | null
  sealedLetterOpenedAt: Instant | null
  sealedLetterAskedAt: Instant | null
  morningTime: Clock
  morningTimeChangedOn: DayKey | null
  eveningTime: Clock
  offersOptIn: boolean
  notificationAsks: number
  softOfferSeenAt: Instant | null
  paywallFirstSeenAt: Instant | null
  subscriptionStatus: 'free' | 'paid'
  createdAt: Instant
}

export type MilestoneEvent = {
  id: string
  type: 'stage_complete' | 'program_complete'
  runId: string
  /** 5, 10 or 15 for a stage; 20 for the program. */
  slot: number
  createdAt: Instant
}

/** Postgres `time` reads back as "HH:MM:SS"; the app's clock is "HH:MM". */
export function toClock(t: string): Clock {
  return t.slice(0, 5)
}

export function toRunRow(r: Row<'user_programs'>): RunRow {
  return {
    id: r.id,
    programId: r.program_id,
    programName: r.program_name,
    profile: r.profile,
    sequence: [...r.sequence],
    status: r.status,
    enrolledOn: r.enrolled_on,
    enrolledAt: r.enrolled_at,
    completedAt: r.completed_at,
  }
}

export function toCompletionRow(r: Row<'user_action_completions'>): CompletionRow {
  return {
    id: r.id,
    runId: r.user_program_id,
    slot: r.slot,
    actionId: r.action_id,
    dimension: r.dimension,
    dayKey: r.day_key,
    pulledForward: r.pulled_forward === true,
    feedback: r.feedback,
    note: r.note,
    celebrationLine: r.celebration_line,
    completedAt: r.completed_at,
  }
}

/** Only the keys present are written; `null` clears. */
export function toCompletionPatch(p: {
  feedback?: Feedback | null
  note?: string | null
}): Update<'user_action_completions'> {
  const out: Update<'user_action_completions'> = {}
  if (p.feedback !== undefined) out.feedback = p.feedback
  if (p.note !== undefined) out.note = p.note
  return out
}

export function toDayRow(r: Row<'user_days'>): DayRowDb {
  return {
    runId: r.user_program_id,
    dayKey: r.day_key,
    state: r.state,
    slot: r.slot,
    remindAt: r.remind_at,
    onItAt: r.on_it_at,
    closedBy: r.closed_by,
    oneMore: r.one_more,
  }
}

/** `undefined` fields are left out (unchanged on update, default on insert); `null` clears. */
export function toDayPatch(
  r: Partial<DayRowDb> & Pick<DayRowDb, 'runId' | 'dayKey' | 'slot'>,
): Insert<'user_days'> {
  const out: Insert<'user_days'> = { user_program_id: r.runId, day_key: r.dayKey, slot: r.slot }
  if (r.state !== undefined) out.state = r.state
  if (r.remindAt !== undefined) out.remind_at = r.remindAt
  if (r.onItAt !== undefined) out.on_it_at = r.onItAt
  if (r.closedBy !== undefined) out.closed_by = r.closedBy
  if (r.oneMore !== undefined) out.one_more = r.oneMore
  return out
}

export function toSwapRow(r: Row<'user_swaps'>): SwapRow {
  return {
    runId: r.user_program_id,
    slot: r.slot,
    originalActionId: r.original_action_id,
    replacementActionId: r.replacement_action_id,
    kind: r.kind,
    reason: r.reason,
    createdAt: r.created_at,
  }
}

export function toSwapInsert(
  i: Omit<SwapRow, 'createdAt'> & { programId: number; profile: ProfileKey },
): Insert<'user_swaps'> {
  return {
    user_program_id: i.runId,
    slot: i.slot,
    program_id: i.programId,
    profile: i.profile,
    original_action_id: i.originalActionId,
    replacement_action_id: i.replacementActionId,
    kind: i.kind,
    reason: i.reason,
  }
}

export function toProfileRow(r: Row<'profiles'>): ProfileRow {
  return {
    id: r.id,
    livingSituation: r.living_situation,
    relationshipState: r.relationship_state,
    blindspotDimension: r.blindspot_dimension,
    baselineScores: r.baseline_scores,
    relationshipAgeMonths: r.relationship_age_months,
    onboardingCompletedAt: r.onboarding_completed_at,
    onboardingFreeText: r.onboarding_free_text,
    sealedLetter: r.sealed_letter,
    sealedLetterAt: r.sealed_letter_at,
    sealedLetterOpenedAt: r.sealed_letter_opened_at,
    sealedLetterAskedAt: r.sealed_letter_asked_at,
    morningTime: toClock(r.morning_time),
    morningTimeChangedOn: r.morning_time_changed_on,
    eveningTime: toClock(r.evening_time),
    offersOptIn: r.offers_opt_in,
    notificationAsks: r.notification_asks,
    softOfferSeenAt: r.soft_offer_seen_at,
    paywallFirstSeenAt: r.paywall_first_seen_at,
    subscriptionStatus: r.subscription_status,
    createdAt: r.created_at,
  }
}

type ProfilePatch = Partial<Omit<ProfileRow, 'id' | 'createdAt'>>

/** camelCase key to column, for every field a client may write. */
const PROFILE_COLUMNS = {
  livingSituation: 'living_situation',
  relationshipState: 'relationship_state',
  blindspotDimension: 'blindspot_dimension',
  baselineScores: 'baseline_scores',
  relationshipAgeMonths: 'relationship_age_months',
  onboardingCompletedAt: 'onboarding_completed_at',
  onboardingFreeText: 'onboarding_free_text',
  sealedLetter: 'sealed_letter',
  sealedLetterAt: 'sealed_letter_at',
  sealedLetterOpenedAt: 'sealed_letter_opened_at',
  sealedLetterAskedAt: 'sealed_letter_asked_at',
  morningTime: 'morning_time',
  morningTimeChangedOn: 'morning_time_changed_on',
  eveningTime: 'evening_time',
  offersOptIn: 'offers_opt_in',
  notificationAsks: 'notification_asks',
  softOfferSeenAt: 'soft_offer_seen_at',
  paywallFirstSeenAt: 'paywall_first_seen_at',
  subscriptionStatus: 'subscription_status',
} as const satisfies Record<keyof ProfilePatch, keyof Update<'profiles'>>

/** Only the keys present are written; `null` clears. */
export function toProfilePatch(p: ProfilePatch): Update<'profiles'> {
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(PROFILE_COLUMNS) as (keyof ProfilePatch)[]) {
    if (p[key] !== undefined) out[PROFILE_COLUMNS[key]] = p[key]
  }
  return out as Update<'profiles'>
}

/** Null for a row whose type or payload does not map: it is skipped, never thrown. */
export function toMilestoneEvent(r: Row<'user_event_queue'>): MilestoneEvent | null {
  const payload: unknown = r.payload
  if (r.event_type !== 'stage_complete' && r.event_type !== 'program_complete') return null
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) return null
  const { user_program_id: runId, slot } = payload as Record<string, unknown>
  if (typeof runId !== 'string' || runId.length === 0) return null
  if (typeof slot !== 'number' || !Number.isInteger(slot)) return null
  return { id: r.id, type: r.event_type, runId, slot, createdAt: r.created_at }
}
