// The values each check constraint allows, as tuples. values.check.mjs reads
// the migrations and asserts every named constraint lists exactly these, so
// the SQL and the app cannot drift. The type lines below fail to compile when
// a domain union gains a value a tuple lacks.

import type {
  DayState,
  DimensionId,
  Feedback,
  LivingSituation,
  ProfileKey,
  RelationshipState,
  SwapReason,
} from '@/types/domain'

export const DIMENSIONS = [
  'presence',
  'expression',
  'initiative',
  'resilience',
  'curiosity',
  'reliability',
] as const satisfies readonly DimensionId[]

export const RELATIONSHIP_STATES = ['thriving', 'drifting', 'strained'] as const satisfies readonly RelationshipState[]

export const LIVING_SITUATIONS = ['cohabitants', 'ldr', 'separated'] as const satisfies readonly LivingSituation[]

export const PROFILE_KEYS = [
  'canonical',
  'ldr',
  'separated',
  'drifting',
  'ldr-drifting',
  'separated-drifting',
] as const satisfies readonly ProfileKey[]

export const FEEDBACKS = [
  'noticed',
  'smiled',
  'talked',
  'nothing_yet',
  'lighter',
  'clearer',
  'not_sure',
] as const satisfies readonly Feedback[]

export const SWAP_REASONS = ['not_for_us', 'too_much', 'already_do'] as const satisfies readonly SwapReason[]

export const DAY_STATES = ['waiting', 'active', 'closed'] as const satisfies readonly DayState[]

export const CLOSED_BY = ['user', 'notification'] as const

export const RUN_STATUSES = ['active', 'completed', 'abandoned'] as const

export const SWAP_KINDS = ['backup', 'alternate'] as const

export const EVENT_TYPES = ['stage_complete', 'program_complete'] as const

export const SUBSCRIPTION_STATUSES = ['free', 'paid'] as const

// Exhaustiveness: each is `true` only when the tuple covers its whole union.
type Covers<Union, Tuple extends readonly unknown[]> = [Exclude<Union, Tuple[number]>] extends [never] ? true : false
const covered: [
  Covers<DimensionId, typeof DIMENSIONS>,
  Covers<RelationshipState, typeof RELATIONSHIP_STATES>,
  Covers<LivingSituation, typeof LIVING_SITUATIONS>,
  Covers<ProfileKey, typeof PROFILE_KEYS>,
  Covers<Feedback, typeof FEEDBACKS>,
  Covers<SwapReason, typeof SWAP_REASONS>,
  Covers<DayState, typeof DAY_STATES>,
] = [true, true, true, true, true, true, true]
void covered
