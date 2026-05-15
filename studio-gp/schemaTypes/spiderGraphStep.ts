import {defineField, defineType} from 'sanity'

export const spiderGraphStep = defineType({
  name: 'spiderGraphStep',
  title: 'Spider Graph Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
    defineField({
      name: 'dimensions',
      title: 'Dimensions',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            {name: 'key', title: 'Key', type: 'string'},
            {name: 'label', title: 'Label', type: 'string'},
          ],
        },
      ],
    }),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Spider Graph: ${title ?? 'Untitled'}`}),
  },
})
