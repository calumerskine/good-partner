import {defineField, defineType} from 'sanity'

export const profilePage = defineType({
  name: 'profilePage',
  title: 'Profile Page',
  type: 'document',
  groups: [
    {name: 'header', title: 'Header', default: true},
    {name: 'stats', title: 'Stats Row'},
    {name: 'chart', title: 'Dimension Chart'},
    {name: 'insight', title: 'Strength & Focus'},
    {name: 'account', title: 'Account'},
  ],
  fields: [
    // ── Header ──────────────────────────────────────────────────────
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      group: 'header',
    }),
    defineField({
      name: 'proLabel',
      title: 'Premium Pill',
      description: 'Shown next to the title when the subscription entitlement is active.',
      type: 'string',
      initialValue: 'Pro',
      group: 'header',
    }),
    defineField({
      name: 'livingSituationLabels',
      title: 'Living Situation Labels',
      description:
        'Keys match the Supabase enum — the three field names are fixed, the labels are free text.',
      type: 'object',
      options: {collapsible: true, collapsed: true},
      fields: [
        defineField({
          name: 'cohabitants',
          title: 'Living together',
          type: 'string',
          initialValue: 'Living together',
        }),
        defineField({
          name: 'separated',
          title: 'Living apart',
          type: 'string',
          initialValue: 'Living apart',
        }),
        defineField({
          name: 'ldr',
          title: 'Long distance',
          type: 'string',
          initialValue: 'Long distance',
        }),
      ],
      group: 'header',
    }),

    // ── Stats row ───────────────────────────────────────────────────
    defineField({
      name: 'statActionsLabel',
      title: 'Actions Stat',
      type: 'string',
      initialValue: 'Actions done',
      group: 'stats',
    }),
    defineField({
      name: 'statStreakLabel',
      title: 'Streak Stat',
      type: 'string',
      initialValue: 'Day streak',
      group: 'stats',
    }),
    defineField({
      name: 'statFocusLabel',
      title: 'Focus Stat',
      description: 'Distinct from "Focus Label" under Strength & Focus.',
      type: 'string',
      initialValue: 'Focus',
      group: 'stats',
    }),
    defineField({
      name: 'statEmptyValue',
      title: 'Stat Placeholder',
      description: 'Shown in place of a value that does not exist yet.',
      type: 'string',
      initialValue: '—',
      group: 'stats',
    }),

    // ── Chart ───────────────────────────────────────────────────────
    defineField({
      name: 'chartTitle',
      title: 'Chart Section Title',
      description: 'Heading on the identity chart card, e.g. "Your six dimensions"',
      type: 'string',
      initialValue: 'Your six dimensions',
      group: 'chart',
    }),
    defineField({
      name: 'subtitle',
      title: 'Chart Subtitle',
      description: 'Shown under the chart heading — how to read the shape',
      type: 'text',
      rows: 2,
      group: 'chart',
    }),
    defineField({
      name: 'noScoresState',
      title: 'No Scores Yet',
      description: 'Replaces the chart before the quiz is finished.',
      type: 'screenState',
      group: 'chart',
    }),
    defineField({
      name: 'errorState',
      title: 'Load Failed',
      type: 'screenState',
      group: 'chart',
    }),

    // ── Insight ─────────────────────────────────────────────────────
    defineField({
      name: 'strengthLabel',
      title: 'Strength Label',
      description: 'Label above the highest-scoring dimension, e.g. "Strongest"',
      type: 'string',
      initialValue: 'Strongest',
      group: 'insight',
    }),
    defineField({
      name: 'focusLabel',
      title: 'Focus Label',
      description: 'Label above the lowest-scoring dimension, e.g. "Where to grow"',
      type: 'string',
      initialValue: 'Where to grow',
      group: 'insight',
    }),

    // ── Account ─────────────────────────────────────────────────────
    defineField({
      name: 'manageSubscriptionLabel',
      title: 'Manage Subscription Label',
      description:
        'Opens the RevenueCat Customer Center. Hidden when the app has no RevenueCat key.',
      type: 'string',
      initialValue: 'Manage subscription',
      group: 'account',
    }),
  ],
  preview: {prepare: () => ({title: 'Profile Page'})},
})
