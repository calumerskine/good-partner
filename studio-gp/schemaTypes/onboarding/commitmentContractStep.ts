import {defineField, defineType} from 'sanity'

export const commitmentContractStep = defineType({
  name: 'commitmentContractStep',
  title: 'Commitment Contract Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'body', title: 'Body', type: 'text'}),
    defineField({name: 'ctaLabel', title: 'CTA Label', type: 'string'}),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Commitment: ${title ?? 'Untitled'}`}),
  },
})
