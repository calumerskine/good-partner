import {defineField, defineType} from 'sanity'

export const onboardingFlow = defineType({
  name: 'onboardingFlow',
  title: 'Onboarding Flow',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Flow Title',
      type: 'string',
      initialValue: 'Main Onboarding Flow',
    }),
    defineField({
      name: 'steps',
      title: 'Onboarding Steps',
      type: 'array',
      of: [
        {type: 'welcomeStep'},
        {type: 'quizStep'},
        {type: 'resultsStep'},
        {type: 'programOverviewStep'},
        {type: 'accountCreationStep'},
        {type: 'paywallStep'},
        {type: 'bridgeStep'},
      ],
    }),
    defineField({
      name: 'quizMessages',
      title: 'Quiz Messages',
      description:
        "Shown on every quiz step. A question's own placeholder wins over numberPlaceholder.",
      type: 'object',
      options: {collapsible: true, collapsed: true},
      fields: [
        defineField({
          name: 'selectOneError',
          title: 'Select-One Error',
          type: 'string',
          initialValue: 'Please select an option.',
        }),
        defineField({
          name: 'selectManyError',
          title: 'Select-Many Error',
          type: 'string',
          initialValue: 'Please select at least one option.',
        }),
        defineField({
          name: 'numberError',
          title: 'Number Error',
          type: 'string',
          initialValue: 'Please enter a number.',
        }),
        defineField({
          name: 'textError',
          title: 'Text Error',
          type: 'string',
          initialValue: 'Please enter a response.',
        }),
        defineField({
          name: 'numberPlaceholder',
          title: 'Number Placeholder',
          type: 'string',
          initialValue: 'Enter a number',
        }),
        defineField({
          name: 'preambleTimeLabel',
          title: 'Preamble Time Chip',
          description: "Variable: {time} — the quiz step's Estimated Time.",
          type: 'string',
          initialValue: '{time} minutes',
        }),
        defineField({
          name: 'preambleNote',
          title: 'Preamble Second Chip',
          type: 'string',
          initialValue: 'No wrong answers',
        }),
      ],
    }),
  ],
})
