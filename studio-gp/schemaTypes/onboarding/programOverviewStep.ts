import {defineField, defineType} from 'sanity'

export const programOverviewStep = defineType({
  name: 'programOverviewStep',
  title: 'Program Overview Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'tagline', title: 'Tagline', type: 'string'}),
    defineField({
      name: 'freeWeekCta',
      title: 'Free Week CTA',
      type: 'string',
      description: 'e.g. "Create account & start Week 1"',
    }),
    defineField({
      name: 'backCtaLabel',
      title: 'Back CTA Label',
      type: 'string',
      description:
        'e.g. "Browse all programs" — shown as back button. Superseded by controlsConfig.backLabel.',
    }),
    defineField({name: 'firstActionPreview', title: 'First Action Preview', type: 'string'}),
    defineField({
      name: 'firstActionLabel',
      title: 'First Action Label',
      type: 'string',
      initialValue: 'Your first action',
    }),
    defineField({
      name: 'controlsConfig',
      title: 'Controls',
      type: 'controlsConfig',
    }),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Program Overview: ${title ?? 'Untitled'}`}),
  },
})
