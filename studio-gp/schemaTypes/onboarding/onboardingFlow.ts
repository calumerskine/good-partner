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
  ],
})
