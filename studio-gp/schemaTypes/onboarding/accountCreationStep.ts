import {defineField, defineType} from 'sanity'

export const accountCreationStep = defineType({
  name: 'accountCreationStep',
  title: 'Account Creation Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
    defineField({
      name: 'controlsConfig',
      title: 'Controls',
      type: 'controlsConfig',
    }),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Account: ${title ?? 'Untitled'}`}),
  },
})
