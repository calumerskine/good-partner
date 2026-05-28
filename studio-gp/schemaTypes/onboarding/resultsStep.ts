import {defineField, defineType} from 'sanity'

export const resultsStep = defineType({
  name: 'resultsStep',
  title: 'Results Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
    defineField({name: 'aiAnalysisEnabled', title: 'AI Analysis Enabled', type: 'boolean'}),
    defineField({
      name: 'programCards',
      title: 'Program Cards',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({name: 'ctaLabel', title: 'CTA Label', type: 'string'}),
          ],
          preview: {
            select: {title: 'ctaLabel'},
          },
        },
      ],
    }),
    defineField({
      name: 'controlsConfig',
      title: 'Controls',
      type: 'controlsConfig',
    }),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Results: ${title ?? 'Untitled'}`}),
  },
})
