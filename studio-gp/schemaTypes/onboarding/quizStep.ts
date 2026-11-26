import {defineField, defineType} from 'sanity'

export const quizStep = defineType({
  name: 'quizStep',
  title: 'Quiz Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
    defineField({
      name: 'preamble',
      title: 'Preamble',
      type: 'object',
      description: 'Sub-screen shown before first question',
      fields: [
        defineField({name: 'title', title: 'Title', type: 'string'}),
        defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
        defineField({name: 'estimatedTime', title: 'Estimated Time', type: 'string'}),
        defineField({name: 'ctaText', title: 'CTA Text', type: 'string'}),
      ],
    }),
    defineField({name: 'showPreamble', title: 'Show Preamble', type: 'boolean', description: 'Toggle to show/hide the preamble sub-screen. Defaults to shown when a preamble is configured.'}),
    defineField({
      name: 'showProgressBar',
      title: 'Show Progress Bar',
      type: 'boolean',
      description:
        'No longer read by the app: the quiz shows the round tray instead of a progress bar. Kept so existing content still validates.',
    }),
    defineField({
      name: 'layout',
      title: 'Layout',
      type: 'string',
      description:
        'Cards is a plain run of question cards. Round is one dimension\'s two scored questions, dealt together with a token.',
      options: {
        list: [
          {title: 'Cards', value: 'cards'},
          {title: 'Round', value: 'round'},
        ],
        layout: 'radio',
      },
      initialValue: 'cards',
    }),
    defineField({
      name: 'dimension',
      title: 'Dimension',
      type: 'string',
      description: 'The dimension this round scores. Both questions must score it.',
      options: {
        list: ['presence', 'expression', 'initiative', 'resilience', 'curiosity', 'reliability'],
      },
      hidden: ({parent}) => parent?.layout !== 'round',
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const layout = (context.parent as {layout?: string} | undefined)?.layout
          return layout === 'round' && !value ? 'A round needs a dimension' : true
        }),
    }),
    defineField({
      name: 'questions',
      title: 'Questions',
      type: 'array',
      of: [{type: 'onboardingQuestion'}],
    }),
    defineField({
      name: 'controlsConfig',
      title: 'Controls',
      type: 'controlsConfig',
    }),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Quiz: ${title ?? 'Untitled'}`}),
  },
})
