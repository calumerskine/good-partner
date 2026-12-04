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
      name: 'title',
      title: 'Title',
      description: 'The explicit task instruction, e.g. "Six second kiss"',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      description: 'The description of the action, e.g. "A kiss that lasts for six seconds"',
      type: 'text',
    }),
    defineField({
      name: 'estimatedMinutes',
      title: 'Estimated Minutes',
      description: 'Roughly how long this takes. Shown on the Today card as a time tag.',
      type: 'number',
      initialValue: 5,
      validation: (Rule) => Rule.min(1).max(120).integer(),
    }),
    defineField({
      name: 'rationale',
      title: 'Rationale / Framing',
      description: 'Context explaining why this action matters',
      type: 'text',
    }),
    defineField({
      name: 'sources',
      title: 'Source',
      description: 'The reference sources for the action',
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
      name: 'livingSituationTags',
      title: 'Living Situations',
      description: 'Every living situation this action works for, or just "all".',
      type: 'array',
      of: [{type: 'string'}],
      options: {list: ['cohabitants', 'separated', 'ldr', 'all']},
      validation: (Rule) => Rule.unique(),
    }),
    defineField({
      name: 'relationshipStateTags',
      title: 'Relationship States',
      // Must stay in sync with Supabase `profiles.relationship_state`
      // and `program.eligibilityCriteria`.
      description: 'Every relationship state this action suits, or just "all".',
      type: 'array',
      of: [{type: 'string'}],
      options: {list: ['thriving', 'drifting', 'strained', 'all']},
      validation: (Rule) => Rule.unique(),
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
    defineField({
      name: 'feedbackType',
      title: 'Feedback',
      description:
        'Which question follows Did it. Reaction: the partner sees or receives the action the same day ("How did they react?"). Feeling: it is done alone or inwardly ("How do you feel now?"). It cannot be worked out from the moment.',
      type: 'string',
      options: {list: ['reaction', 'feeling'], layout: 'radio'},
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    select: {title: 'title', subtitle: 'primaryDimensionTag'},
    prepare: ({title, subtitle}) => ({title, subtitle}),
  },
})
