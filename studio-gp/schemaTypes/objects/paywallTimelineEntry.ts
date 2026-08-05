import {defineField, defineType} from 'sanity'

/**
 * One row of the trial timeline — "Today / Day 5 / Day 7".
 *
 * Shared by the onboarding trial step and the paywall page so the two cannot
 * describe the same seven days differently. Nothing here is computed: if you
 * change the trial length, change these rows too.
 */
export const paywallTimelineEntry = defineType({
  name: 'paywallTimelineEntry',
  title: 'Timeline Entry',
  type: 'object',
  fields: [
    defineField({
      name: 'label',
      title: 'When',
      description: 'Short — it is set in mono, in a narrow column. e.g. Today, Day 5, Day 7',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'title',
      title: 'What happens',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'body', title: 'Detail', type: 'text', rows: 2}),
  ],
  preview: {
    select: {title: 'title', subtitle: 'label'},
    prepare: ({title, subtitle}) => ({title: title ?? 'Untitled', subtitle}),
  },
})
