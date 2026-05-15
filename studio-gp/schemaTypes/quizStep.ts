import {defineField, defineType} from 'sanity'

export const quizStep = defineType({
  name: 'quizStep',
  title: 'Quiz Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
    defineField({
      name: 'questions',
      title: 'Questions',
      type: 'array',
      of: [{type: 'onboardingQuestion'}],
    }),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Quiz: ${title ?? 'Untitled'}`}),
  },
})
