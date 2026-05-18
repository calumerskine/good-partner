import {defineField, defineType} from 'sanity'

export const completionStep = defineType({
  name: 'completionStep',
  title: 'Completion Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
    defineField({name: 'ctaLabel', title: 'CTA Label', type: 'string'}),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Completion: ${title ?? 'Untitled'}`}),
  },
})
