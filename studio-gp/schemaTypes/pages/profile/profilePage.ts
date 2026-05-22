import {defineField, defineType} from 'sanity'

export const profilePage = defineType({
  name: 'profilePage',
  title: 'Profile Page',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
    }),
    defineField({
      name: 'subtitle',
      title: 'Subtitle',
      type: 'string',
    }),
    // TODO: Could add content blocks, ie "spider-graph", "switch-program", etc.
  ],
})
