import {defineField, defineType} from 'sanity'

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
    }),
    defineField({
      name: 'title',
      title: 'Screen Title',
      type: 'string',
      description: 'The text displayed to the user (e.g., "What is your living situation?")',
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
        ],
      },
    }),
    defineField({
      name: 'options',
      title: 'Answer Options',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            {name: 'value', title: 'Value (Code)', type: 'string'},
            {name: 'label', title: 'Label (Display Text)', type: 'string'},
          ],
        },
      ],
      hidden: ({parent}) => parent?.type === 'number',
    }),
  ],
})
