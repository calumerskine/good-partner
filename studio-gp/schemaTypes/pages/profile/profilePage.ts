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
      description: 'Shown under the chart heading — how to read the shape',
      type: 'text',
    }),
    defineField({
      name: 'chartTitle',
      title: 'Chart Section Title',
      description: 'Heading on the identity chart card, e.g. "Your six dimensions"',
      type: 'string',
    }),
    defineField({
      name: 'strengthLabel',
      title: 'Strength Label',
      description: 'Label above the highest-scoring dimension, e.g. "Strongest"',
      type: 'string',
    }),
    defineField({
      name: 'focusLabel',
      title: 'Focus Label',
      description: 'Label above the lowest-scoring dimension, e.g. "Where to grow"',
      type: 'string',
    }),
    // TODO: Could add content blocks, ie "spider-graph", "switch-program", etc.
  ],
})
