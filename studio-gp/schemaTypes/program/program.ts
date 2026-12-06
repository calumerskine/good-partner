import {defineArrayMember, defineField, defineType} from 'sanity'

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
      name: 'reasonInDifficulty',
      title: 'Reason, for a strained user',
      description:
        'The one reason shown when the state picked the program, e.g. "Things are hard right now, so we start by steadying you." Only for programs a strained user can start. Everyone else reads the score reason.',
      type: 'string',
      hidden: ({document}) =>
        !((document?.eligibilityCriteria as string[] | undefined) ?? []).includes('strained'),
    }),
    defineField({
      name: 'stages',
      description:
        'Exactly four, in order. A stage is five actions; which actions is the Program Sequence\'s job, not this one.',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'stage',
          type: 'object',
          fields: [
            defineField({
              name: 'theme',
              description: 'Shown as "Stage N · Theme". The number is the position in this list.',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'intent',
              description:
                'One line under the theme, and Today\'s reason for the action: what this stage is for.',
              type: 'text',
              rows: 2,
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'intensity',
              description:
                'The stage as a whole, shown as bars. Authored, not worked out: a stage with one hard action can still be an easy stage.',
              type: 'string',
              options: {list: ['easy', 'moderate', 'vulnerable'], layout: 'radio'},
              validation: (Rule) => Rule.required(),
            }),
          ],
          preview: {select: {title: 'theme', subtitle: 'intent'}},
        }),
      ],
      validation: (Rule) => Rule.required().length(4),
    }),
  ],
  preview: {
    select: {title: 'name', subtitle: 'programId'},
    prepare: ({title, subtitle}) => ({title, subtitle: `Program ${subtitle}`}),
  },
})
