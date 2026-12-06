// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/constants/copy.check.mjs
// The copy rules over everything under constants/ (D §5): no em dash shown anywhere, no retired word in any line,
// and the generated files untouched by hand.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { COPY_FALLBACK } from './copy/generated.ts'
import { emDashOutsideComments, retiredIn, stringsOf } from './copy/scan.ts'

const dir = new URL('./', import.meta.url)
const tsFiles = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.ts')).sort()
const gapFiles = tsFiles.filter((f) => f.startsWith('copy-gaps/'))

test('the rules have files to read', () => {
  assert.ok(tsFiles.includes('copy/generated.ts'))
  assert.equal(gapFiles.length, 8)
})

test('no em dash in any file under constants/, comments aside', () => {
  for (const f of tsFiles) assert.ok(!emDashOutsideComments(readFileSync(new URL(f, dir), 'utf8')), `${f} shows an em dash`)
})

test('no retired word in any line of COPY_FALLBACK or a copy gap', async () => {
  const lines = stringsOf(COPY_FALLBACK, 'COPY_FALLBACK')
  for (const f of gapFiles) lines.push(...stringsOf((await import(new URL(f, dir).href)).gaps, f))
  for (const [path, s] of lines) assert.deepEqual(retiredIn(s), [], `${path}: "${s}"`)
})

test('each generated file ends with the sha256 of everything above that line', () => {
  for (const url of [new URL('copy/generated.ts', dir), new URL('../utils/sanity/queries/copy.ts', dir)]) {
    const text = readFileSync(url, 'utf8')
    const m = text.match(/\/\/ sha256: ([0-9a-f]{64})\n$/)
    assert.ok(m, `${url.pathname}: no sha256 line`)
    const body = text.slice(0, text.length - m[0].length)
    assert.equal(createHash('sha256').update(body).digest('hex'), m[1], `${url.pathname} was edited by hand: run studio-gp/scripts/export-app-copy.ts`)
  }
})

test('the scanners can fail: an em dash, "Day 3", "streak" and a dash in a comment', () => {
  assert.equal(emDashOutsideComments("export const gaps = { a: 'One \u2014 two' }"), true)
  assert.equal(emDashOutsideComments("// one \u2014 two\nexport const a = 'x' /* \u2014 */"), false)
  assert.equal(emDashOutsideComments("const url = 'http://x' // \u2014"), false)
  assert.deepEqual(retiredIn('Day 3 of your program'), ['\\bDay \\d'])
  assert.ok(retiredIn('Keep your streak').length > 0)
  assert.deepEqual(retiredIn('Stage 2 of 4'), [])
})
