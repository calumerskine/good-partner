// The copy rules (D §5) as pure scanners, shared by constants/copy.check.mjs and scripts/content-revision.mjs.

/** One word per concept: the words the revision retired, and how a day or week may not be numbered. */
export const RETIRED_PATTERNS: readonly RegExp[] = [
  /\bstreak/i,
  /\bkept\b/i,
  /\bdiary\b/i,
  /\bjournal/i,
  /\bthe board\b/i,
  /\breflection/i,
  /\bDay \d/,
  /\bW[1-4]\b/,
  /\bWeek \d/,
  /\bin difficulty\b/i,
]

/** U+2014, written by its code so this file shows none. */
export const EM_DASH = String.fromCharCode(0x2014)

/** The retired patterns a line matches, by source. Empty when the line is clean. */
export function retiredIn(line: string): string[] {
  return RETIRED_PATTERNS.filter((p) => p.test(line)).map((p) => p.source)
}

/** Every string under a value (keys are not scanned), with a readable path. `_`-keys are skipped. */
export function stringsOf(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]]
  if (Array.isArray(value)) return value.flatMap((v, i) => stringsOf(v, `${path}[${i}]`))
  if (value && typeof value === 'object')
    return Object.entries(value)
      .filter(([k]) => !k.startsWith('_'))
      .flatMap(([k, v]) => stringsOf(v, path ? `${path}.${k}` : k))
  return []
}

/** Source text with its comments removed, strings kept: `/* … *\/` and `// …` outside a string or template. */
export function stripComments(src: string): string {
  let out = ''
  let i = 0
  while (i < src.length) {
    const c = src[i]
    const n = src[i + 1]
    if (c === '/' && n === '*') {
      const end = src.indexOf('*/', i + 2)
      i = end === -1 ? src.length : end + 2
      continue
    }
    if (c === '/' && n === '/') {
      const end = src.indexOf('\n', i)
      i = end === -1 ? src.length : end
      continue
    }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1
      while (j < src.length && src[j] !== c) j += src[j] === '\\' ? 2 : 1
      out += src.slice(i, j + 1)
      i = j + 1
      continue
    }
    out += c
    i++
  }
  return out
}

/** Whether source text shows an em dash anywhere but a comment. */
export function emDashOutsideComments(src: string): boolean {
  return stripComments(src).includes(EM_DASH)
}
