import {defineField, defineType} from 'sanity'

export const dimensionsStep = defineType({
  name: 'dimensionsStep',
  title: 'Dimensions Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Dimensions: ${title ?? 'Untitled'}`}),
  },
})
