import {defineField, defineType} from 'sanity'

/** The quiz: 13 question cards, then the free text, in the order they are asked. The intro screen
 *  before the first card, and the free text's own words, are under "v1: Onboarding". */
export const quizStep = defineType({
  name: 'quizStep',
  title: 'Quiz Step',
  type: 'object',
  fields: [
    defineField({
      name: 'questions',
      title: 'Questions',
      description: 'Twelve scored cards (two per dimension), the blind spot, then the free text, last.',
      type: 'array',
      of: [{type: 'onboardingQuestion'}],
      validation: (rule) => rule.required().min(1),
    }),
  ],
  preview: {
    select: {questions: 'questions'},
    prepare: ({questions}) => ({title: `Quiz: ${(questions as unknown[] | undefined)?.length ?? 0} questions`}),
  },
})
