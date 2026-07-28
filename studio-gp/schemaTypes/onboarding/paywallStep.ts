import {defineField, defineType} from 'sanity'

export const paywallStep = defineType({
  name: 'paywallStep',
  title: 'Paywall Step',
  type: 'object',
  fields: [
    defineField({
      name: 'useRevenueCatPaywall',
      title: 'Use the RevenueCat paywall',
      description:
        'Present the paywall designed in the RevenueCat dashboard. Enable its close button there, ' +
        'or users with no way to buy get stuck in onboarding. The fields below are the fallback, ' +
        'used when the app has no RevenueCat key (web, or an env without it set up).',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'offeringId',
      title: 'RevenueCat offering ID',
      description: 'Leave empty to use the current offering.',
      type: 'string',
      hidden: ({parent}) => !parent?.useRevenueCatPaywall,
    }),
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
    defineField({
      name: 'features',
      title: 'Features',
      type: 'array',
      of: [{type: 'string'}],
    }),
    defineField({name: 'ctaLabel', title: 'CTA Label', type: 'string'}),
    defineField({
      name: 'controlsConfig',
      title: 'Controls',
      type: 'controlsConfig',
    }),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Paywall: ${title ?? 'Untitled'}`}),
  },
})
