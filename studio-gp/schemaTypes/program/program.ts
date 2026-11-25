import {defineField, defineType} from 'sanity'

const DIMENSIONS = [
  'presence',
  'expression',
  'initiative',
  'resilience',
  'curiosity',
  'reliability',
] as const

const RELATIONSHIP_STATES = [
  {title: 'Thriving', value: 'thriving'},
  {title: 'Drifting', value: 'drifting'},
  {title: 'Strained', value: 'strained'},
] as const

export const program = defineType({
  name: 'program',
  title: 'Program',
  type: 'document',
  fields: [
    defineField({
      name: 'programId',
      title: 'Program ID',
      type: 'number',
      validation: (Rule) => Rule.required().integer().min(1).max(8),
    }),
    defineField({
      name: 'name',
      title: 'Name',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'primaryDimension',
      title: 'Primary Dimension',
      type: 'string',
      options: {list: DIMENSIONS.map((d) => ({title: d, value: d}))},
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'supportingDimension',
      title: 'Supporting Dimension',
      type: 'string',
      options: {list: DIMENSIONS.map((d) => ({title: d, value: d}))},
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'eligibilityCriteria',
      title: 'Eligibility Criteria',
      description: 'Relationship states required to access this program',
      type: 'array',
      of: [
        {
          type: 'string',
          options: {list: [...RELATIONSHIP_STATES]},
        },
      ],
      options: {list: [...RELATIONSHIP_STATES]},
    }),
    defineField({
      name: 'minCompletedPrograms',
      title: 'Unlocks after N completed programs',
      type: 'number',
      initialValue: 0,
      validation: (Rule) => Rule.required().integer().min(0).max(7),
    }),
    defineField({
      name: 'nextPrograms',
      title: 'Recommended next programs',
      description:
        "In order of preference. Of these, the app offers the one that best fits the user's scores, among those that fit their relationship state and are unlocked; this order breaks ties.",
      type: 'array',
      of: [{type: 'reference', to: [{type: 'program'}]}],
      validation: (Rule) => Rule.unique(),
    }),
    defineField({
      name: 'unlockCondition',
      title: 'Unlock note (internal)',
      description: 'Editors only; the app reads Unlocks after N completed programs.',
      type: 'string',
    }),
    defineField({
      name: 'weeks',
      title: 'Weeks',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({
              name: 'weekNumber',
              title: 'Week Number',
              type: 'number',
            }),
            defineField({
              name: 'theme',
              title: 'Theme',
              description: 'Short module title shown on the week card, e.g. "Taking the lead"',
              type: 'string',
            }),
            defineField({
              name: 'outcome',
              title: 'Outcome',
              description:
                'One user-facing sentence under the title: what they will actually do this week',
              type: 'text',
              rows: 2,
            }),
            defineField({
              name: 'focusDimension',
              title: 'Focus Dimension',
              description: 'Drives the icon on the week card',
              type: 'string',
              options: {list: DIMENSIONS.map((d) => ({title: d, value: d}))},
            }),
            defineField({
              name: 'primaryFocus',
              title: 'Primary Focus (internal)',
              description: 'Editorial shorthand for picking actions — not shown in the app',
              type: 'string',
            }),
            defineField({
              name: 'supportingFocus',
              title: 'Supporting Focus (internal)',
              type: 'string',
            }),
            defineField({
              name: 'intensityTarget',
              title: 'Intensity Target',
              type: 'string',
              options: {list: ['easy', 'moderate', 'vulnerable']},
            }),
            defineField({
              name: 'actions',
              title: 'Actions',
              description: 'Ordered list of action IDs for this week',
              type: 'array',
              of: [{type: 'string'}],
            }),
          ],
        },
      ],
    }),
  ],
  preview: {
    select: {title: 'name', subtitle: 'programId'},
    prepare: ({title, subtitle}) => ({title, subtitle: `Program ${subtitle}`}),
  },
})
