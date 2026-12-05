import {defineField, defineType} from 'sanity'
import {onboardingV1Fields, onboardingV1Group} from './v1'

/** The onboarding flow: the order of its screens (`steps`) and every word they show (v1 sections). */
export const onboardingFlow = defineType({
  name: 'onboardingFlow',
  title: 'Onboarding Flow',
  type: 'document',
  groups: [{name: 'flow', title: 'Flow', default: true}, onboardingV1Group],
  fields: [
    defineField({
      name: 'title',
      title: 'Flow Title',
      group: 'flow',
      type: 'string',
      initialValue: 'Main Onboarding Flow',
    }),
    defineField({
      name: 'steps',
      title: 'Onboarding Steps',
      description: 'Welcome, Setup, the quiz, Results, Program, Account, in that order.',
      group: 'flow',
      type: 'array',
      of: [{type: 'flowStep'}, {type: 'quizStep'}],
    }),
    ...onboardingV1Fields,
  ],
})
