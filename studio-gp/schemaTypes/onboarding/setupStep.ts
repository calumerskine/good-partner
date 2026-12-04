import {defineField, defineType} from 'sanity'
import {copy} from '../shared/copy'

/** The step's fields, shared with the v1 copy group on `onboardingFlow` (./v1.ts). */
export const setupStepFields = [
  copy('title', 'First, the two of you'),
  copy('subtitle', 'Three quick things, one screen.'),
  copy('livingLabel', 'You live'),
  defineField({
    name: 'livingOptions',
    type: 'object',
    description: 'Labels only. The values are the profile\'s enum and cannot change here.',
    fields: [copy('cohabitants', 'Together'), copy('separated', 'Apart'), copy('ldr', 'Long distance')],
  }),
  copy('stateLabel', 'Right now it feels'),
  defineField({
    name: 'stateOptions',
    type: 'object',
    description: 'Labels only. "Strained" is the UI label for the state the docs call In difficulty.',
    fields: [copy('thriving', 'Thriving'), copy('drifting', 'Drifting'), copy('strained', 'Strained')],
  }),
  copy('timeLabel', 'Together for'),
  copy('yearsUnit', 'years'),
  copy('monthsUnit', 'months'),
  defineField({
    name: 'maxYears',
    type: 'number',
    initialValue: 70,
    description: 'The years stepper stops here. Months run 0 to 11.',
    validation: (rule) => rule.required().integer().min(1).max(100),
  }),
  copy('remaining', '{n} left', 'Top right on every screen from here to the free text. Variable: {n}'),
  copy('ctaText', 'Continue'),
]

/**
 * "First, the two of you" (onboarding spec, step 2): living situation, state and time together on
 * one screen, replacing three quiz screens. The answers keep the keys and values the quiz used
 * (`living_situation`, `relationship_state`, `relationship_age_months`), so scoring and the
 * profile read them unchanged. Not in the live flow yet: it joins the step list with the
 * onboarding build (design §15, phase 4).
 */
export const setupStep = defineType({
  name: 'setupStep',
  title: 'Setup Step',
  type: 'object',
  fields: setupStepFields,
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Setup: ${title ?? 'Untitled'}`}),
  },
})
