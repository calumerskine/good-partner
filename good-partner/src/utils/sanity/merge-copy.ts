// The CMS's copy merged over the fallback leaf by leaf (F3 §4.4). Walks the fallback's shape, never the CMS's, so a
// key the CMS has and the fallback lacks is dropped, and an empty or malformed value takes the fallback.

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/

type Raw = Record<string, unknown>
export type Bounds = { min?: number; max?: number; integer?: boolean }
/** What the fallback alone cannot say, both generated from the schema: each number's bounds and each list's
 *  entry fields, by path from the root (`today.swap.perProgram`, `paywall.body.quotes`). Required, both halves:
 *  without them a CMS number is taken unbounded and every CMS list entry is dropped. The app passes
 *  `{ bounds: COPY_BOUNDS, lists: COPY_LISTS, ceilings: COPY_CEILINGS }`. `ceilings`: figures the database also
 *  enforces; a CMS value inside its bounds but above the ceiling is clamped to it. */
export type CopyShape = {
  bounds: Record<string, Bounds>
  lists: Record<string, readonly string[]>
  ceilings?: Record<string, number>
}

/**
 * The database's own limits on CMS figures (final review M5). `today.swap.perProgram`: the swap trigger refuses a
 * third swap in a run (GP102), whatever the Studio allows (its schema's max is 5).
 */
export const COPY_CEILINGS: Record<string, number> = { 'today.swap.perProgram': 2 }

const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v)
const isChoice = (v: unknown): v is { value: string; label: string } =>
  isObj(v) && typeof v.value === 'string' && typeof v.label === 'string'
const filled = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0

/** A number inside its bounds; with none, any finite number. */
export function inBounds(n: unknown, b: Bounds | undefined): n is number {
  if (typeof n !== 'number' || !Number.isFinite(n)) return false
  if (!b) return true
  return (b.min === undefined || n >= b.min) && (b.max === undefined || n <= b.max) && (!b.integer || Number.isInteger(n))
}

function leaf(fallback: unknown, raw: unknown, path: string, shape: CopyShape): unknown {
  if (typeof fallback === 'string') {
    if (CLOCK.test(fallback)) return typeof raw === 'string' && CLOCK.test(raw) ? raw : fallback
    return filled(raw) ? raw : fallback
  }
  if (typeof fallback === 'number') {
    const n = inBounds(raw, shape.bounds[path]) ? raw : fallback
    const ceiling = shape.ceilings?.[path]
    return ceiling === undefined ? n : Math.min(n, ceiling)
  }
  if (Array.isArray(fallback)) {
    // A list of entries (its fallback is empty): keep each entry whose fields are all filled, by name, without _key.
    if (fallback.length === 0) {
      if (!Array.isArray(raw)) return fallback
      const fields = shape.lists[path] ?? []
      if (!fields.length) return fallback
      return raw
        .filter((e): e is Raw => isObj(e) && fields.every((f) => filled(e[f])))
        .map((e) => Object.fromEntries(fields.map((f) => [f, e[f]])))
    }
    // Choices: the fallback's values in its order, each with the CMS label when there is one.
    if (fallback.every(isChoice)) {
      const cms = Array.isArray(raw) ? raw.filter(isChoice) : []
      return fallback.map((f) => {
        const label = cms.find((c) => c.value === f.value)?.label
        return { value: f.value, label: filled(label) ? label : f.label }
      })
    }
    // A pool: the CMS's non-empty lines in its order, if there is at least one.
    if (!Array.isArray(raw)) return fallback
    const lines = raw.filter(filled)
    return lines.length > 0 ? lines : fallback
  }
  if (isObj(fallback)) {
    const from = isObj(raw) ? raw : undefined
    return Object.fromEntries(
      Object.entries(fallback).map(([k, f]) => [k, leaf(f, from?.[k], path ? `${path}.${k}` : k, shape)]),
    )
  }
  return fallback
}

/** The fallback's shape with each CMS value that is filled and well-formed. `null`, or anything that is not an
 *  object, returns the fallback itself. */
export function mergeCopy<T>(fallback: T, raw: unknown, shape: CopyShape): T {
  if (!isObj(raw)) return fallback
  return leaf(fallback, raw, '', shape) as T
}
