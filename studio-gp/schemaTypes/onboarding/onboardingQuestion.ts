import {defineField, defineType} from 'sanity'

const SNAKE_CASE = /^[a-z][a-z0-9_]*$/

const dimensionList = [
  {title: 'Presence', value: 'presence'},
  {title: 'Expression', value: 'expression'},
  {title: 'Initiative', value: 'initiative'},
  {title: 'Resilience', value: 'resilience'},
  {title: 'Curiosity', value: 'curiosity'},
  {title: 'Reliability', value: 'reliability'},
]

export const onboardingQuestion = defineType({
  name: 'onboardingQuestion',
  title: 'Onboarding Question',
  type: 'object',
  fields: [
    defineField({
      name: 'key',
      title: 'Data Key',
      type: 'string',
      description:
        'The key the answer is stored under, e.g. "presence_1". Never "living_situation", "relationship_state" or "relationship_age_months": the setup screen stores those.',
      validation: (Rule) => [
        Rule.required().error('Data Key is required.'),
        Rule.regex(SNAKE_CASE, {name: 'snake_case'}).error('Must be snake_case (e.g. "presence_1").'),
      ],
    }),
    defineField({
      name: 'title',
      title: 'Screen Title',
      type: 'string',
      description: 'The question as the card shows it.',
      validation: (Rule) => Rule.required().error('Title is required.'),
    }),
    defineField({
      name: 'type',
      title: 'Input Type',
      type: 'string',
      options: {
        list: [
          {title: 'Multiple Choice (Select One)', value: 'select_one'},
          {title: 'Free Text Input', value: 'text'},
        ],
      },
      validation: (Rule) => Rule.required().error('Input type is required.'),
    }),
    defineField({
      name: 'isOpenText',
      title: 'Is Open Text',
      type: 'boolean',
      description: 'The free text. Its words on screen are under v1: Onboarding, Free Text; the import keeps this title equal to that one.',
      hidden: ({parent}) => parent?.type !== 'text',
    }),
    defineField({
      name: 'dimension',
      title: 'Dimension',
      type: 'string',
      description: 'Which dimension this question scores',
      options: {
        list: dimensionList,
      },
      hidden: ({parent}) => parent?.type !== 'select_one',
    }),
    defineField({
      name: 'isBlindSpot',
      title: 'Is Blind Spot Question',
      type: 'boolean',
      description: 'Q12-style question where options map to dimensions for penalty',
      hidden: ({parent}) => parent?.type !== 'select_one',
    }),
    defineField({
      name: 'options',
      title: 'Answer Options',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            {
              name: 'value',
              title: 'Value (Code)',
              type: 'string',
              validation: (Rule) => [
                Rule.required().error('Option value is required.'),
                Rule.regex(SNAKE_CASE, {name: 'snake_case'}).error('Must be snake_case (e.g. "with_partner").'),
              ],
            },
            {
              name: 'label',
              title: 'Label (Display Text)',
              type: 'string',
              validation: (Rule) => Rule.required().error('Option label is required.'),
            },
            {name: 'score', title: 'Score (10/35/62/90)', type: 'number'},
            {
              name: 'mapsToDimension',
              title: 'Maps To Dimension',
              type: 'string',
              options: {
                list: dimensionList,
              },
            },
          ],
        },
      ],
      hidden: ({parent}) => parent?.type === 'text',
      validation: (Rule) =>
        Rule.custom((options, context) => {
          const parent = context.parent as {type?: string} | undefined
          if (parent?.type !== 'select_one') return true
          if (!options || (options as unknown[]).length < 2) {
            return 'Select questions require at least 2 options.'
          }
          return true
        }),
    }),
  ],
})
