import assert from 'node:assert/strict'
import { restatedFigures } from './one-figure.ts'

assert.deepEqual(restatedFigures({}), [], 'empty page is fine')
assert.deepEqual(restatedFigures(null), [], 'missing page is fine')
assert.deepEqual(
  restatedFigures({
    stepCaption: 'of {total} · {minutes} min',
    doneTodayHeading: 'Kept for today',
    actionCompleteState: { heading: 'Another day kept', body: 'One more.' },
    weekCompleteState: { heading: 'Week {week} complete', body: '{program}, deeper.' },
    programCompleteState: { heading: 'Program complete', body: 'Every day of {program}.' },
  }),
  [],
  'the shipped defaults pass',
)

const hits = (page) => restatedFigures(page).map((h) => h.split(' ')[0])
assert.deepEqual(hits({ stepCaption: 'Day {day} of {total}' }), ['todayPage.stepCaption'], 'caption beside the numeral')
assert.deepEqual(hits({ doneTodayHeading: 'Day {day}, kept' }), ['todayPage.doneTodayHeading'])
assert.deepEqual(hits({ actionCompleteState: { body: 'Day {day} is done' } }), ['todayPage.actionCompleteState.body'], 'body, not just heading')
assert.deepEqual(hits({ weekCompleteState: { heading: '{days} days kept' } }), ['todayPage.weekCompleteState.heading'], 'heading, not just body')
assert.deepEqual(hits({ programCompleteState: { heading: 'All {total} done' } }), ['todayPage.programCompleteState.heading'])

console.log('one-figure: checks passed')
