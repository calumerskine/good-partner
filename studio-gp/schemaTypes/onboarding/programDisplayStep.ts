import {defineField, defineType} from 'sanity'

export const programDisplayStep = defineType({
  name: 'programDisplayStep',
  title: 'Program Display Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Program Display: ${title ?? 'Untitled'}`}),
  },
})
