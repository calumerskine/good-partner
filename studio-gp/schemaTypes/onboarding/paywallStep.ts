import {defineField, defineType} from 'sanity'

/**
 * The trial promise, not the sale.
 *
 * The first week is free for everyone, so this step asks for nothing: it says
 * what the free week covers and when billing would start. The purchase screen
 * lives on the `paywallPage` singleton and is shown after the first week's
 * actions are done. The type name stays `paywallStep` so existing flow
 * documents keep working.
 */
export const paywallStep = defineType({
  name: 'paywallStep',
  title: 'Trial Step',
  type: 'object',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      initialValue: 'Your first week is on us',
    }),
    defineField({
      name: 'subtitle',
      title: 'Subtitle',
      description: 'Variables: {days}',
      type: 'text',
      rows: 2,
      initialValue: 'Start your {days}-day free trial. Cancel anytime.',
    }),
    defineField({
      name: 'trialDays',
      title: 'Trial length (days)',
      description:
        'Must match TRIAL_DAYS in the app — this field is copy, not the rule. Changing it ' +
        'here changes what the screen says, not when the paywall appears.',
      type: 'number',
      initialValue: 7,
      validation: (rule) => rule.min(1).max(90).integer(),
    }),
    defineField({
      name: 'timeline',
      title: 'Timeline',
      description: 'Today → billing day. The one thing that stops the free week reading as a trap.',
      type: 'array',
      of: [{type: 'paywallTimelineEntry'}],
    }),
    defineField({
      name: 'features',
      title: 'Features',
      description: 'What the free week opens up.',
      type: 'array',
      of: [{type: 'string'}],
    }),
    defineField({
      name: 'ctaLabel',
      title: 'CTA Label',
      type: 'string',
      initialValue: 'Start my free week',
    }),
    defineField({
      name: 'footnote',
      title: 'Footnote',
      description: 'Small print under the CTA. e.g. No card needed today.',
      type: 'string',
    }),
    defineField({
      name: 'controlsConfig',
      title: 'Controls',
      type: 'controlsConfig',
    }),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Trial: ${title ?? 'Untitled'}`}),
  },
})
