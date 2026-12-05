// File I/O for export-app-copy.ts, kept out of the TypeScript so the Studio needs no Node types.
// A generated file ends with `// sha256: <hex of everything above that line>`, so a hand edit is caught offline.
import {createHash} from 'node:crypto'
import {readFileSync, writeFileSync} from 'node:fs'

export const sealed = (body) => `${body}// sha256: ${createHash('sha256').update(body).digest('hex')}\n`

/** files: { [path relative to the repo root]: full text }. Writes them, or with check compares and reports the
 *  first differing line of the first file that differs. Returns the problems (empty when all match). */
export function writeOrCheck(files, check) {
  const root = new URL('../../', import.meta.url)
  const problems = []
  for (const [path, text] of Object.entries(files)) {
    const url = new URL(path, root)
    if (!check) {
      writeFileSync(url, text)
      continue
    }
    let have = ''
    try {
      have = readFileSync(url, 'utf8')
    } catch {
      problems.push(`${path}: missing`)
      continue
    }
    if (have === text) continue
    const a = have.split('\n'), b = text.split('\n')
    const i = b.findIndex((line, n) => line !== a[n])
    const at = i === -1 ? a.length : i
    problems.push(`${path}:${at + 1} differs from the schema\n    have: ${a[at] ?? '(end of file)'}\n    want: ${b[at] ?? '(end of file)'}`)
  }
  return problems
}
