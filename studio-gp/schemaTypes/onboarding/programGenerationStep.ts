import {defineField, defineType} from 'sanity'

export const programGenerationStep = defineType({
  name: 'programGenerationStep',
  title: 'Program Generation Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({
      name: 'loadingMessages',
      title: 'Loading Messages',
      description: 'Short strings shown progressively during program generation',
      type: 'array',
      of: [{type: 'string'}],
    }),
    defineField({
      name: 'testimonials',
      title: 'Testimonials',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            {name: 'quote', title: 'Quote', type: 'text'},
            {name: 'author', title: 'Author', type: 'string'},
          ],
        },
      ],
    }),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Program Generation: ${title ?? 'Untitled'}`}),
  },
})
