// Raw GROQ results to the content contract (A §6.4). Pure, so Node checks load it: `@/` only as types, the
// fallback by relative path. An invalid entry is dropped, never guessed; `check:content` holds every rule here,
// so in `revision` nothing is dropped. In a dev build each drop is logged.
import type { DimensionId, FeedbackType, Intensity, Moment, ProfileKey, RelationshipState } from '@/types/domain'
import type { Action } from '@/utils/sanity/types/action'
import type { AppConfig, Dimension } from '@/utils/sanity/types/app-config'
import type { OnboardingContent, OnboardingQuestion } from '@/utils/sanity/types/onboarding'
import type { Program, ProgramSequence, Stage } from '@/utils/sanity/types/program'
import { CONFIG_FALLBACK } from '../../constants/copy/generated.ts'

/** Content the app cannot draw from (config without its six dimensions), told apart from a network failure. */
export class ContentError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ContentError'
  }
}

/** The setup screen's three answers, stored under the keys the old quiz used. */
export const SETUP_KEYS = {
  living: 'living_situation',
  state: 'relationship_state',
  months: 'relationship_age_months',
} as const

export const DIMENSION_IDS: readonly DimensionId[] = ['presence', 'expression', 'initiative', 'resilience', 'curiosity', 'reliability']
export const RELATIONSHIP_STATES: readonly RelationshipState[] = ['thriving', 'drifting', 'strained']
export const INTENSITIES: readonly Intensity[] = ['easy', 'moderate', 'vulnerable']
export const MOMENTS: readonly Moment[] = ['solo', 'presence', 'conversation', 'all']
export const FEEDBACK_TYPES: readonly FeedbackType[] = ['reaction', 'feeling']
export const PROFILE_KEYS: readonly ProfileKey[] = ['canonical', 'ldr', 'separated', 'drifting', 'ldr-drifting', 'separated-drifting']

type Raw = Record<string, unknown>
const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v)
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const text = (v: unknown): string => (typeof v === 'string' ? v : '')
const filled = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const oneOf = <T extends string>(values: readonly T[], v: unknown): v is T => typeof v === 'string' && (values as readonly string[]).includes(v)

declare const __DEV__: boolean | undefined
const dropped = (what: string, why: string) => {
  if (typeof __DEV__ !== 'undefined' && __DEV__) console.warn(`content: dropped ${what}: ${why}`)
}

export function toAppConfig(raw: unknown): AppConfig {
  if (!isObj(raw)) throw new ContentError('config is missing or unpublished')
  const dimensions: Dimension[] = []
  for (const d of list(raw.dimensions)) {
    if (!isObj(d) || !oneOf(DIMENSION_IDS, d.id)) {
      dropped('a dimension', `id "${isObj(d) ? String(d.id) : d}"`)
      continue
    }
    const bands = list(d.bands)
      .filter((b): b is Raw => isObj(b) && finite(b.min) && finite(b.max))
      .map((b) => ({ min: b.min as number, max: b.max as number, label: text(b.label), copy: text(b.copy) }))
      .sort((a, b) => a.min - b.min)
    dimensions.push({ id: d.id, name: text(d.name), description: text(d.description), bands })
  }
  for (const id of DIMENSION_IDS) {
    const n = dimensions.filter((d) => d.id === id).length
    if (n !== 1) throw new ContentError(`config has ${n} "${id}" dimensions, expected 1: the spider cannot be drawn`)
  }
  const steps = isObj(raw.scoreSteps) ? raw.scoreSteps : {}
  const fallback = CONFIG_FALLBACK.scoreSteps
  return {
    dimensions,
    scoreSteps: {
      perAction: finite(steps.perAction) ? steps.perAction : fallback.perAction,
      completionBonus: finite(steps.completionBonus) ? steps.completionBonus : fallback.completionBonus,
    },
  }
}

export function toPrograms(raw: unknown): Program[] {
  const out: Program[] = []
  for (const p of list(raw)) {
    if (!isObj(p)) continue
    const where = `program ${String(p.programId)}`
    const stages = list(p.stages).filter(
      (s): s is Raw => isObj(s) && filled(s.theme) && filled(s.intent) && oneOf(INTENSITIES, s.intensity),
    )
    if (!Number.isInteger(p.programId) || !filled(p.name)) { dropped(where, 'no id or name'); continue }
    if (list(p.stages).length !== 4 || stages.length !== 4) { dropped(where, 'not four whole stages'); continue }
    if (!oneOf(DIMENSION_IDS, p.primaryDimension) || !oneOf(DIMENSION_IDS, p.supportingDimension)) {
      dropped(where, 'a dimension is not one of the six')
      continue
    }
    out.push({
      programId: p.programId as number,
      name: p.name,
      primaryDimension: p.primaryDimension,
      supportingDimension: p.supportingDimension,
      eligibilityCriteria: list(p.eligibilityCriteria).filter((s): s is RelationshipState => oneOf(RELATIONSHIP_STATES, s)),
      minCompletedPrograms: Number.isInteger(p.minCompletedPrograms) ? (p.minCompletedPrograms as number) : 0,
      nextPrograms: list(p.nextPrograms).filter((n): n is number => Number.isInteger(n)),
      reasonInDifficulty: filled(p.reasonInDifficulty) ? p.reasonInDifficulty : null,
      stages: stages.map((s): Stage => ({ theme: s.theme as string, intent: s.intent as string, intensity: s.intensity as Intensity })) as Program['stages'],
    })
  }
  return out.sort((a, b) => a.programId - b.programId)
}

/** `"A (1999); B (2010);  "` to `["A (1999)", "B (2010)"]`. */
export const splitSources = (raw: unknown): string[] =>
  text(raw).split(';').map((s) => s.trim()).filter(Boolean)

export function toActions(raw: unknown): Record<string, Action> {
  const out: Record<string, Action> = {}
  for (const a of list(raw)) {
    if (!isObj(a)) continue
    const where = `action ${String(a.actionId)}`
    const ok =
      filled(a.actionId) && filled(a.title) && filled(a.description) &&
      oneOf(DIMENSION_IDS, a.dimension) && oneOf(MOMENTS, a.moment) && oneOf(INTENSITIES, a.intensity) &&
      oneOf(FEEDBACK_TYPES, a.feedbackType) && Number.isInteger(a.estimatedMinutes) && (a.estimatedMinutes as number) > 0
    if (!ok) { dropped(where, 'a field is missing or outside its vocabulary'); continue }
    out[a.actionId as string] = {
      actionId: a.actionId as string,
      title: a.title as string,
      description: a.description as string,
      rationale: text(a.rationale),
      sources: splitSources(a.sources),
      dimension: a.dimension as DimensionId,
      moment: a.moment as Moment,
      intensity: a.intensity as Intensity,
      estimatedMinutes: a.estimatedMinutes as number,
      feedbackType: a.feedbackType as FeedbackType,
    }
  }
  return out
}

export function toSequences(raw: unknown): ProgramSequence[] {
  const out: ProgramSequence[] = []
  for (const s of list(raw)) {
    if (!isObj(s)) continue
    const slots = list(s.slots).filter(
      (x): x is Raw => isObj(x) && filled(x.action) && filled(x.backup) && filled(x.alternate),
    )
    if (!Number.isInteger(s.programId) || !oneOf(PROFILE_KEYS, s.profile) || list(s.slots).length !== 20 || slots.length !== 20) {
      dropped(`sequence ${String(s.programId)}-${String(s.profile)}`, 'not a known profile with 20 whole slots')
      continue
    }
    out.push({
      programId: s.programId as number,
      profile: s.profile,
      slots: slots.map((x) => ({ action: x.action as string, backup: x.backup as string, alternate: x.alternate as string })),
    })
  }
  return out
}

function toQuestion(q: Raw): OnboardingQuestion {
  const text_ = q.type === 'text'
  return {
    key: text(q.key),
    title: text(q.title),
    dimension: oneOf(DIMENSION_IDS, q.dimension) ? q.dimension : null,
    isBlindSpot: q.isBlindSpot === true,
    isOpenText: q.isOpenText === true,
    options: text_
      ? []
      : list(q.options).filter(isObj).map((o) => ({
          value: text(o.value),
          label: text(o.label),
          score: finite(o.score) ? o.score : null,
          mapsToDimension: oneOf(DIMENSION_IDS, o.mapsToDimension) ? o.mapsToDimension : null,
        })),
  }
}

export function toOnboarding(raw: unknown): OnboardingContent {
  const asked = list(isObj(raw) ? raw.questions : undefined).filter((q): q is Raw => isObj(q) && filled(q.key))
  const cards = asked.filter((q) => q.type === 'select_one' && q.isOpenText !== true).map(toQuestion)
  const free = asked.find((q) => q.isOpenText === true)
  return {
    questions: free ? [...cards, toQuestion(free)] : cards,
    keys: { ...SETUP_KEYS, openText: free ? text(free.key) : '' },
  }
}
