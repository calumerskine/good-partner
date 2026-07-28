import {defineField, defineType} from 'sanity'

export const screenState = defineType({
  name: 'screenState',
  title: 'Screen State',
  type: 'object',
  description: 'Copy shown when a screen is empty, blocked, or errored.',
  fields: [
    defineField({name: 'heading', title: 'Heading', type: 'string'}),
    defineField({name: 'body', title: 'Body', type: 'text', rows: 2}),
    defineField({
      name: 'cta',
      title: 'Button Label',
      description: 'Leave empty to hide the button.',
      type: 'string',
    }),
  ],
  preview: {
    select: {title: 'heading', subtitle: 'body'},
    prepare: ({title, subtitle}) => ({title: title || 'Untitled state', subtitle}),
  },
})
