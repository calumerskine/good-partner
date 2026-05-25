import {defineField, defineType} from 'sanity'

export const todayPage = defineType({
  name: 'todayPage',
  title: 'Today Page',
  type: 'document',
  fields: [
    defineField({
      name: 'actionTitle',
      title: 'Action Title',
      type: 'string',
    }),
    // TODO: Could add content blocks, ie "spider-graph", "switch-program", etc.
  ],
})
