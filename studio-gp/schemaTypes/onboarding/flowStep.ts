import {defineField, defineType} from 'sanity'

const KINDS = [
  {title: 'Welcome', value: 'welcome'},
  {title: 'Setup', value: 'setup'},
  {title: 'Results', value: 'results'},
  {title: 'Program', value: 'program'},
  {title: 'Account', value: 'account'},
]

/** A screen of the onboarding flow, in its place. A marker only: the step's words live in its
 *  section under "v1: Onboarding". The quiz is the one step with content of its own (`quizStep`). */
export const flowStep = defineType({
  name: 'flowStep',
  title: 'Flow Step',
  type: 'object',
  fields: [
    defineField({
      name: 'kind',
      type: 'string',
      options: {list: KINDS, layout: 'radio'},
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: {kind: 'kind'},
    prepare: ({kind}) => ({
      title: `${KINDS.find((k) => k.value === kind)?.title ?? 'Step'}: copy under v1: Onboarding`,
    }),
  },
})
