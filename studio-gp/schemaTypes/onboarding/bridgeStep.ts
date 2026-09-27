import {defineField, defineType} from 'sanity'

export const bridgeStep = defineType({
  name: 'bridgeStep',
  title: 'Bridge Step',
  type: 'object',
  description:
    'This step must be last in the flow — its CTA completes onboarding by writing the ' +
    'program enrollment, so a bridgeStep in the middle drops the user into the app mid-quiz.',
  fields: [
    defineField({
      name: 'contextLabel',
      title: 'Context Label',
      description: 'Eyebrow above the title. Variable: {dimension}',
      type: 'string',
      initialValue: 'Targeting {dimension}',
    }),
    defineField({
      name: 'title',
      title: 'Title',
      description: 'No tokens filled here.',
      type: 'string',
      initialValue: 'One action a day. Starting now.',
    }),
    defineField({
      name: 'insight',
      title: 'Insight',
      description: 'Variables: {dimension}, {score}, {program}, {minutes}',
      type: 'text',
      rows: 3,
      initialValue:
        '{dimension} was your lowest score at {score}. {program} opens on it — day one is {minutes} minutes.',
    }),
    defineField({
      name: 'actionEyebrow',
      title: 'Action Eyebrow',
      description:
        'Label above the day-one action preview, shown beside {action}. No tokens in this field itself.',
      type: 'string',
      initialValue: 'Day 01',
    }),
    defineField({
      name: 'ctaLabel',
      title: 'CTA Label',
      description: 'Completes onboarding and enrolls the user. No tokens.',
      type: 'string',
      initialValue: 'Commit to day 1',
    }),
    defineField({
      name: 'insightLabel',
      title: 'Insight Eyebrow',
      type: 'string',
      initialValue: 'Why this one',
    }),
    defineField({
      name: 'controlsConfig',
      title: 'Controls',
      type: 'controlsConfig',
    }),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Bridge: ${title ?? 'Untitled'}`}),
  },
})
