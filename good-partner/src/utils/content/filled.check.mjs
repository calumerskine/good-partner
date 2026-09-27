import assert from 'node:assert/strict'
import { filled } from './filled.ts'

assert.equal(filled('Kept'), true)
assert.equal(filled('   '), false, 'whitespace is empty')
assert.equal(filled(null), false)
assert.equal(filled(undefined), false)
assert.equal(filled([]), false, 'empty list')
assert.equal(filled([{ time: '09:00' }]), true)
// A screen state is usable once it has a heading; body and cta are optional
// (GROQ projects them as null when unset).
assert.equal(filled({ heading: 'Oops', body: null, cta: null }), true)
assert.equal(filled({ heading: null, body: 'Try again' }), false, 'state with no heading')
assert.equal(filled({}), false, 'empty object')
// Any other object needs every key: a half-filled label set still has holes.
assert.equal(filled({ cohabitants: 'Together', separated: 'Apart', ldr: 'Far' }), true)
assert.equal(filled({ cohabitants: 'Together', separated: null, ldr: 'Far' }), false)

console.log('filled: checks passed')
