// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/onboarding/note.check.mjs
// The note's pure rules: what the footer offers, when the counter shows, and what is stored.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { noteCounter, noteExchanges, noteFields, noteFooter, noteForFinale, noteWrite } from './note.ts'

test('the footer follows the field', () => {
  assert.equal(noteFooter('', false), 'skip')
  assert.equal(noteFooter('  \n ', false), 'skip')
  assert.equal(noteFooter('we laugh less', false), 'seal')
  assert.equal(noteFooter('we laugh less', true), 'next')
})

test('the counter appears at 130 and counts down to 160', () => {
  assert.equal(noteCounter('x'.repeat(129), 160, 130), null)
  assert.equal(noteCounter('x'.repeat(130), 160, 130), 30)
  assert.equal(noteCounter('x'.repeat(160), 160, 130), 0)
})

test('noteFields stores the note, trimmed, with its seal time', () => {
  assert.deepEqual(
    noteFields({ openText: ' we laugh less ', openTextAt: '2026-11-25T10:00:00Z' }),
    { onboarding_note: 'we laugh less', onboarding_note_at: '2026-11-25T10:00:00Z' },
  )
})

test('a note over the cap is cut to 160 rather than failing the whole profile write', () => {
  const at = '2026-11-25T10:00:00Z'
  assert.deepEqual(noteFields({ openText: 'x'.repeat(200), openTextAt: at }), { onboarding_note: 'x'.repeat(160), onboarding_note_at: at })
  // cut on characters, never through the middle of an emoji
  const out = noteFields({ openText: 'a'.repeat(159) + '😀😀', openTextAt: at }).onboarding_note
  assert.equal(out, 'a'.repeat(159) + '😀')
})

test('a skipped or blank note stores nothing, whatever time is left over', () => {
  for (const openText of [undefined, null, '', '   ']) {
    assert.deepEqual(
      noteFields({ openText, openTextAt: '2026-11-25T10:00:00Z' }),
      { onboarding_note: null, onboarding_note_at: null },
    )
  }
})

test('a note with no seal time is not stored (it was never sealed)', () => {
  assert.deepEqual(noteFields({ openText: 'x' }), { onboarding_note: null, onboarding_note_at: null })
})

test('the finale shows only an unopened note on the first program', () => {
  const n = { text: 'x', sealedAt: 't', openedAt: null, firstProgram: true }
  assert.equal(noteForFinale(n), n)
  assert.equal(noteForFinale(undefined), null) // not resolved yet: no envelope this time
  assert.equal(noteForFinale({ ...n, firstProgram: false }), null)
  assert.equal(noteForFinale({ ...n, openedAt: 't' }), null)
})

test('the envelope trades into the deck only forward from a sealed note to the scores', () => {
  const sealed = { openText: 'we laugh less', openTextAt: '2026-11-25T10:00:00Z' }
  const move = { forward: true, fromNote: true, toScores: true }
  assert.equal(noteExchanges(move, sealed), true)
  // Skip clears both; spaces only is no note; words never sealed are not kept.
  assert.equal(noteExchanges(move, { openText: '', openTextAt: null }), false)
  assert.equal(noteExchanges(move, { openText: '  \n ', openTextAt: '2026-11-25T10:00:00Z' }), false)
  assert.equal(noteExchanges(move, { openText: 'we laugh less' }), false)
  // Any other move: back, from another step, or to anything but the scores.
  assert.equal(noteExchanges({ ...move, forward: false }, sealed), false)
  assert.equal(noteExchanges({ ...move, fromNote: false }, sealed), false)
  assert.equal(noteExchanges({ ...move, toScores: false }, sealed), false)
})

test('a skipped note writes nothing, so a retake never clears the note already sealed', () => {
  assert.deepEqual(noteWrite({ onboarding_note: null, onboarding_note_at: null }), {})
})

test('a written note writes both fields', () => {
  const fields = { onboarding_note: 'Be here.', onboarding_note_at: '2026-11-27T10:00:00.000Z' }
  assert.deepEqual(noteWrite(fields), fields)
})
