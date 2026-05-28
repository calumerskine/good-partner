import {defineField, defineType} from 'sanity'

export const quizStep = defineType({
  name: 'quizStep',
  title: 'Quiz Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
    defineField({
      name: 'preamble',
      title: 'Preamble',
      type: 'object',
      description: 'Sub-screen shown before first question',
      fields: [
        defineField({name: 'title', title: 'Title', type: 'string'}),
        defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
        defineField({name: 'estimatedTime', title: 'Estimated Time', type: 'string'}),
        defineField({name: 'ctaText', title: 'CTA Text', type: 'string'}),
      ],
    }),
    defineField({name: 'showPreamble', title: 'Show Preamble', type: 'boolean', description: 'Toggle to show/hide the preamble sub-screen. Defaults to shown when a preamble is configured.'}),
    defineField({name: 'showProgressBar', title: 'Show Progress Bar', type: 'boolean'}),
    defineField({
      name: 'questions',
      title: 'Questions',
      type: 'array',
      of: [{type: 'onboardingQuestion'}],
    }),
    defineField({
      name: 'controlsConfig',
      title: 'Controls',
      type: 'controlsConfig',
    }),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Quiz: ${title ?? 'Untitled'}`}),
  },
})
