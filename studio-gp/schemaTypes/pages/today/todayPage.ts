import {defineField, defineType} from 'sanity'

export const todayPage = defineType({
  name: 'todayPage',
  title: 'Today Page',
  type: 'document',
  groups: [
    {name: 'header', title: 'Header', default: true},
    {name: 'action', title: 'Daily Action'},
    {name: 'firstRun', title: 'First Run'},
    {name: 'progress', title: 'Progress & History'},
    {name: 'celebration', title: 'Celebration Screens'},
    {name: 'states', title: 'Empty & Error States'},
  ],
  fields: [
    // ── Header ──────────────────────────────────────────────────────
    // title/subtitle were already selected by the app's GROQ query but had no
    // schema fields, so they always came back null.
    defineField({
      name: 'title',
      title: 'Eyebrow',
      type: 'string',
      group: 'header',
    }),
    defineField({
      name: 'subtitle',
      title: 'Subtitle',
      type: 'string',
      group: 'header',
    }),
    defineField({
      name: 'dayCounterLabel',
      title: 'Day Counter',
      description: 'Variables: {day}, {total}',
      type: 'string',
      initialValue: 'Day {day} of {total}',
      group: 'header',
    }),
    defineField({
      name: 'streakLabel',
      title: 'Streak Pill',
      description: 'Variable: {days}. Hidden when the streak is 0.',
      type: 'string',
      initialValue: '{days} day streak',
      group: 'header',
    }),
    defineField({
      name: 'progressStyle',
      title: 'Progress Display',
      description:
        'The ruler marks one tick per day, taller on week ends. Dots and the bar drop ' +
        'the week structure — reach for them only if the ruler crowds on a long program.',
      type: 'string',
      options: {
        list: [
          {title: 'Ruler — a tick per day (default)', value: 'ruler'},
          {title: 'Dots', value: 'dots'},
          {title: 'Minimal bar', value: 'minimalBar'},
        ],
        layout: 'radio',
      },
      initialValue: 'ruler',
      group: 'header',
    }),
    defineField({
      name: 'stepCaption',
      title: 'Step Caption',
      description:
        'Mono caption beside the day numeral. Variables: {day}, {total}, {minutes}. ' +
        'e.g. "of {total} · {minutes} min"',
      type: 'string',
      initialValue: 'of {total} · {minutes} min',
      group: 'header',
    }),

    // ── Daily action ────────────────────────────────────────────────
    defineField({
      name: 'actionTitle',
      title: 'Action Eyebrow',
      description: 'Label above the daily action, e.g. "Today\'s action"',
      type: 'string',
      group: 'action',
    }),
    defineField({
      name: 'completeCta',
      title: 'Complete Button',
      description: 'Primary button on the action card, e.g. "Mark as done"',
      type: 'string',
      initialValue: 'Mark as done',
      group: 'action',
    }),
    defineField({
      name: 'rationaleLabel',
      title: 'Rationale Eyebrow',
      description: 'Above the action\'s "why", e.g. "Why this matters"',
      type: 'string',
      initialValue: 'Why this matters',
      group: 'action',
    }),
    defineField({
      name: 'durationLabel',
      title: 'Duration Pill',
      description: 'Variable: {minutes}',
      type: 'string',
      initialValue: '{minutes} mins',
      group: 'action',
    }),

    // ── First run (day one only) ──────────────────────────────────────
    defineField({
      name: 'focusLabel',
      title: 'Focus Label',
      description: 'Action eyebrow on day one only. Variable: {dimension}',
      type: 'string',
      initialValue: 'Primary focus · {dimension}',
      group: 'firstRun',
    }),
    defineField({
      name: 'firstRunCta',
      title: 'First Run CTA',
      description: "Replaces the complete button's label on day one only",
      type: 'string',
      initialValue: 'Begin day 1',
      group: 'firstRun',
    }),
    defineField({
      name: 'firstRunCaption',
      title: 'First Run Caption',
      description: 'One line under the button on day one only',
      type: 'string',
      initialValue: 'Your first mark lands when you complete this.',
      group: 'firstRun',
    }),

    // ── Progress & history ──────────────────────────────────────────
    defineField({
      name: 'doneTodayHeading',
      title: 'Done-For-Today Heading',
      description: 'Variable: {day}',
      type: 'string',
      initialValue: 'Day {day} complete',
      group: 'progress',
    }),
    defineField({
      name: 'doneTodayBody',
      title: 'Done-For-Today Body',
      description: 'Variable: {day} — the day that unlocks next',
      type: 'string',
      initialValue: 'Day {day} unlocks tomorrow',
      group: 'progress',
    }),
    defineField({
      name: 'historyLabel',
      title: 'Completed List Label',
      description: 'Variable: {count}',
      type: 'string',
      initialValue: 'Completed ({count})',
      group: 'progress',
    }),
    defineField({
      name: 'historyRowLabel',
      title: 'Completed Row Label',
      description: 'Variable: {day}',
      type: 'string',
      initialValue: 'Day {day}',
      group: 'progress',
    }),
    defineField({
      name: 'programCompleteState',
      title: 'Program Finished Card',
      description: 'Card on Today once every day is done. Variables in body: {total}, {program}',
      type: 'screenState',
      group: 'progress',
    }),

    // ── Celebrations (rendered as an overlay over Today) ─────────────
    defineField({
      name: 'reflectionPrompt',
      title: 'Reflection Prompt',
      description: 'Question asked on the celebration screen, e.g. "How did that feel?"',
      type: 'string',
      group: 'celebration',
    }),
    defineField({
      name: 'reflectionOptions',
      title: 'Reflection Options',
      description:
        'The one-tap answers. Values are stored in Supabase, so only the labels are free text.',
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
      group: 'celebration',
    }),
    defineField({
      name: 'actionCompleteState',
      title: 'Action Complete Screen',
      description: 'Variable in heading and body: {day}',
      type: 'screenState',
      group: 'celebration',
    }),
    defineField({
      name: 'weekCompleteState',
      title: 'Week Complete Screen',
      description: 'Variables: {week}, {program}, {days} — use {days}, do not write "five"',
      type: 'screenState',
      group: 'celebration',
    }),
    defineField({
      name: 'programCompleteEventState',
      title: 'Program Complete Screen',
      description: 'Variable: {program}',
      type: 'screenState',
      group: 'celebration',
    }),
    defineField({
      name: 'celebrationContinueCta',
      title: 'Celebration "Continue"',
      description: 'Shown when more celebrations follow.',
      type: 'string',
      initialValue: 'Continue',
      group: 'celebration',
    }),
    defineField({
      name: 'celebrationFinalCta',
      title: 'Celebration "Done"',
      description: 'Shown on the last celebration in the queue.',
      type: 'string',
      initialValue: 'Done',
      group: 'celebration',
    }),
    defineField({
      name: 'celebrationErrorState',
      title: 'Celebration Error',
      description: 'The button is the only way out of the overlay — always give it a label.',
      type: 'screenState',
      group: 'celebration',
    }),

    // ── States ──────────────────────────────────────────────────────
    defineField({
      name: 'errorState',
      title: 'Load Failed',
      description: 'Network or server error. The button retries.',
      type: 'screenState',
      group: 'states',
    }),
    defineField({
      name: 'noProgramState',
      title: 'No Active Program',
      type: 'screenState',
      group: 'states',
    }),
    defineField({
      name: 'noActionState',
      title: 'Missing Action',
      description:
        'Shown when the day maps to an action that does not exist in Sanity. Write this for users.',
      type: 'screenState',
      group: 'states',
    }),
  ],
  preview: {prepare: () => ({title: 'Today Page'})},
})
