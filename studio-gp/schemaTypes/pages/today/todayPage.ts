import {defineField, defineType} from 'sanity'

export const todayPage = defineType({
  name: 'todayPage',
  title: 'Today Page',
  type: 'document',
  fields: [
    // title/subtitle were already selected by the app's GROQ query but had no
    // schema fields, so they always came back null.
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
    }),
    defineField({
      name: 'subtitle',
      title: 'Subtitle',
      type: 'string',
    }),
    defineField({
      name: 'actionTitle',
      title: 'Action Eyebrow',
      description: 'Label above the daily action, e.g. "Today\'s action"',
      type: 'string',
    }),
    defineField({
      name: 'completeCta',
      title: 'Complete Button',
      description: 'Primary button on the action card, e.g. "Mark as done"',
      type: 'string',
    }),
    defineField({
      name: 'reflectionPrompt',
      title: 'Reflection Prompt',
      description: 'Question asked on the celebration screen, e.g. "How did that feel?"',
      type: 'string',
    }),
    defineField({
      name: 'reflectionOptions',
      title: 'Reflection Options',
      description: 'The one-tap answers. Values are stored in Supabase, so only the labels are free text.',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({
              name: 'value',
              title: 'Value',
              type: 'string',
              // Must stay in sync with the `reflection` check constraint on
              // public.user_action_completions.
              options: {list: ['easy', 'insightful', 'challenging']},
              validation: (Rule) => Rule.required(),
            }),
            defineField({name: 'label', title: 'Label', type: 'string'}),
          ],
          preview: {select: {title: 'label', subtitle: 'value'}},
        },
      ],
      validation: (Rule) => Rule.max(3),
    }),
    // TODO: Could add content blocks, ie "spider-graph", "switch-program", etc.
  ],
})
