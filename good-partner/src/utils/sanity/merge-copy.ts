// The CMS's copy merged over the fallback leaf by leaf (F3 §4.4). Walks the fallback's shape, never the CMS's, so a
// key the CMS has and the fallback lacks is dropped, and an empty or malformed value takes the fallback.

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/

type Raw = Record<string, unknown>
const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v)
const isChoice = (v: unknown): v is { value: string; label: string } =>
  isObj(v) && typeof v.value === 'string' && typeof v.label === 'string'

function leaf(fallback: unknown, raw: unknown): unknown {
  if (typeof fallback === 'string') {
    if (CLOCK.test(fallback)) return typeof raw === 'string' && CLOCK.test(raw) ? raw : fallback
    return typeof raw === 'string' && raw.trim().length > 0 ? raw : fallback
  }
  if (typeof fallback === 'number') return typeof raw === 'number' && Number.isFinite(raw) ? raw : fallback
  if (Array.isArray(fallback)) {
    // Quotes: the one list whose fallback is empty. Keep each whole entry, without its _key.
    if (fallback.length === 0) {
      if (!Array.isArray(raw)) return fallback
      return raw
        .filter((e): e is Raw => isObj(e) && typeof e.quote === 'string' && e.quote.trim().length > 0
          && typeof e.attribution === 'string' && e.attribution.trim().length > 0)
        .map((e) => ({ quote: e.quote, attribution: e.attribution }))
    }
    // Choices: the fallback's values in its order, each with the CMS label when there is one.
    if (fallback.every(isChoice)) {
      const cms = Array.isArray(raw) ? raw.filter(isChoice) : []
      return fallback.map((f) => {
        const label = cms.find((c) => c.value === f.value)?.label
        return { value: f.value, label: label && label.trim().length > 0 ? label : f.label }
      })
    }
    // A pool: the CMS's non-empty lines in its order, if there is at least one.
    if (!Array.isArray(raw)) return fallback
    const lines = raw.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    return lines.length > 0 ? lines : fallback
  }
  if (isObj(fallback)) {
    const from = isObj(raw) ? raw : undefined
    return Object.fromEntries(Object.entries(fallback).map(([k, f]) => [k, leaf(f, from?.[k])]))
  }
  return fallback
}

/** The fallback's shape with each CMS value that is filled and well-formed. `null`, or anything that is not an
 *  object, returns the fallback itself. */
export function mergeCopy<T>(fallback: T, raw: unknown): T {
  if (!isObj(raw)) return fallback
  return leaf(fallback, raw) as T
}
