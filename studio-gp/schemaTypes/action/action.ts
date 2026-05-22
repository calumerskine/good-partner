import {defineField, defineType} from 'sanity'

export const action = defineType({
  name: 'action',
  title: 'Action',
  type: 'document',
  fields: [
    defineField({
      name: 'actionId',
      title: 'Action ID',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'text',
      title: 'Text',
      description: 'The explicit task instruction, e.g. "Six second kiss"',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'rationale',
      title: 'Rationale / Framing',
      description: 'Context explaining why this action matters',
      type: 'text',
    }),
    defineField({
      name: 'primaryDimensionTag',
      title: 'Primary Dimension',
      type: 'string',
      options: {
        list: ['presence', 'expression', 'initiative', 'resilience', 'curiosity', 'reliability'],
      },
    }),
    defineField({
      name: 'livingSituationTag',
      title: 'Living Situation',
      type: 'string',
      options: {list: ['cohabitants', 'separated', 'ldr', 'all']},
    }),
    defineField({
      name: 'relationshipStateTag',
      title: 'Relationship State',
      type: 'string',
      options: {list: ['healthy', 'tension', 'crisis', 'all']},
    }),
    defineField({
      name: 'momentTag',
      title: 'Moment',
      type: 'string',
      options: {list: ['solo', 'presence', 'conversation', 'all']},
    }),
    defineField({
      name: 'intensityLevel',
      title: 'Intensity Level',
      type: 'string',
      options: {list: ['easy', 'moderate', 'vulnerable']},
    }),
  ],
  preview: {
    select: {title: 'text', subtitle: 'primaryDimensionTag'},
    prepare: ({title, subtitle}) => ({title, subtitle}),
  },
})
