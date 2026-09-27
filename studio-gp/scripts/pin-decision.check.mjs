// node --test scripts/pin-decision.check.mjs   (from studio-gp/)
import assert from 'node:assert/strict'
import {pinDecision} from './pin-decision.ts'

const t = 'todayPage'
assert.deepEqual(pinDecision(t, []), {action: 'create'})
assert.deepEqual(pinDecision(t, ['abc']), {action: 'move', from: 'abc'})
assert.deepEqual(pinDecision(t, [t]), {action: 'done'})

// A stray beside the pinned doc: the fill would target the empty pinned one
// and orphan the editor's real copy.
assert.equal(pinDecision(t, [t, 'abc']).action, 'refuse', 'pinned + unpinned duplicate')
// Any draft — pinned or not — would overwrite the fill when later published.
assert.equal(pinDecision(t, [t, `drafts.${t}`]).action, 'refuse', 'draft of the pinned doc')
assert.equal(pinDecision(t, ['abc', 'drafts.abc']).action, 'refuse', 'draft of the unpinned doc')
assert.equal(pinDecision(t, ['abc', 'def']).action, 'refuse', 'two unpinned')

console.log('pin-decision: checks passed')
