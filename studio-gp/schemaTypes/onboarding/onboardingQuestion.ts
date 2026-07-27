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
        'The exact key sent to the backend (e.g., "living_situation", "relationship_state")',
      validation: (Rule) => [
        Rule.required().error('Data Key is required.'),
        Rule.regex(SNAKE_CASE, {name: 'snake_case'}).error('Must be snake_case (e.g. "living_situation").'),
      ],
    }),
    defineField({
      name: 'title',
      title: 'Screen Title',
      type: 'string',
      description: 'The text displayed to the user (e.g., "What is your living situation?")',
      validation: (Rule) => Rule.required().error('Title is required.'),
    }),
    defineField({
      name: 'subtext',
      title: 'Subtext',
      type: 'string',
      description: 'Secondary text shown below the title',
    }),
    defineField({
      name: 'type',
      title: 'Input Type',
      type: 'string',
      options: {
        list: [
          {title: 'Multiple Choice (Select One)', value: 'select_one'},
          {title: 'Multiple Choice (Select Many)', value: 'select_many'},
          {title: 'Number Input', value: 'number'},
          {title: 'Free Text Input', value: 'text'},
        ],
      },
      validation: (Rule) => Rule.required().error('Input type is required.'),
    }),
    defineField({
      name: 'placeholder',
      title: 'Placeholder Text',
      type: 'string',
      description: 'Placeholder for text input',
      hidden: ({parent}) => parent?.type !== 'text',
    }),
    defineField({
      name: 'isOpenText',
      title: 'Is Open Text',
      type: 'boolean',
      description: 'Q13-style narrative question',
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
      hidden: ({parent}) => parent?.type === 'number' || parent?.type === 'text',
      validation: (Rule) =>
        Rule.custom((options, context) => {
          const parent = context.parent as {type?: string} | undefined
          if (parent?.type !== 'select_one' && parent?.type !== 'select_many') return true
          if (!options || (options as unknown[]).length < 2) {
            return 'Select questions require at least 2 options.'
          }
          return true
        }),
    }),
  ],
})
