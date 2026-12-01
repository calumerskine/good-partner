import {defineArrayMember, defineField, defineType} from 'sanity'
import {profileMeFields, profileMeGroup} from './me'

export const profilePage = defineType({
  name: 'profilePage',
  title: 'Profile Page',
  type: 'document',
  groups: [
    {name: 'header', title: 'Header', default: true},
    {name: 'stats', title: 'Stats Row'},
    {name: 'chart', title: 'Dimension Chart'},
    {name: 'insight', title: 'Strength & Focus'},
    {name: 'felt', title: "How It's Felt"},
    {name: 'blindSpot', title: 'Blind Spot'},
    {name: 'account', title: 'Account'},
    {name: 'reminders', title: 'Daily Reminder'},
    profileMeGroup,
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

    defineField({
      name: 'yearsTogether',
      title: 'Years Together',
      description:
        'After the living situation on the identity card, e.g. "Living together · 3 years". {n} is the number of years. Hidden under a year or when unknown.',
      type: 'string',
      initialValue: '{n} years',
      group: 'header',
    }),
    defineField({
      name: 'yearTogether',
      title: 'Years Together (exactly one)',
      description: 'The same, for one year. {n} is the number.',
      type: 'string',
      initialValue: '{n} year',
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
      name: 'chartLabel',
      title: 'Chart Screen-Reader Label',
      description:
        'What VoiceOver / TalkBack says for the whole chart. {values} becomes the six dimension values.',
      type: 'string',
      initialValue: 'Your six dimensions: {values}',
      group: 'chart',
    }),
    defineField({
      name: 'chartValueLabel',
      title: 'Chart Value Label',
      description: 'One dimension inside the label above. {name} and {score} (0-100) are filled in.',
      type: 'string',
      initialValue: '{name} {score} out of 100',
      group: 'chart',
    }),
    defineField({
      name: 'legendNow',
      title: 'Legend: Now',
      description: 'The solid line, once a check-in exists: the shape as it is now.',
      type: 'string',
      initialValue: 'Now',
      group: 'chart',
    }),
    defineField({
      name: 'legendDay1',
      title: 'Legend: Day 1',
      description: 'The dashed line: the shape from the first day.',
      type: 'string',
      initialValue: 'Day 1',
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

    // ── How it's felt ───────────────────────────────────────────────
    defineField({
      name: 'feltLabel',
      title: 'Section Label',
      description:
        'Over the three counts (Insightful, Easy, Challenging; their words come from the Today page). The section appears from five reflections.',
      type: 'string',
      initialValue: "How it's felt",
      group: 'felt',
    }),
    defineField({
      name: 'feltPattern',
      title: 'Pattern Line',
      description:
        'Shown only when on one dimension one word leads the next by two or more. {word} is the reflection word, lower-cased; {dimension} is the dimension name.',
      type: 'string',
      initialValue: 'Mostly {word} on {dimension} days.',
      group: 'felt',
    }),
    defineField({
      name: 'linesWritten',
      title: 'Lines Written',
      description: 'A count under the section when any line is written. Never their text. {n} is the count.',
      type: 'string',
      initialValue: '{n} lines written',
      group: 'felt',
    }),
    defineField({
      name: 'lineWritten',
      title: 'Lines Written (exactly one)',
      description: 'The same, for one line. {n} is the count.',
      type: 'string',
      initialValue: '{n} line written',
      group: 'felt',
    }),

    // ── Blind spot ──────────────────────────────────────────────────
    defineField({
      name: 'blindSpotLabel',
      title: 'Section Label',
      description: 'Heads the blind-spot section, shown once the player has named one.',
      type: 'string',
      initialValue: 'Your blind spot',
      group: 'blindSpot',
    }),
    defineField({
      name: 'blindSpotDiffer',
      title: 'Named, Not Lowest',
      description:
        'The dimension they named is not their lowest score. Factual on purpose: the scores include the blind-spot penalty. {picked} and {lowest} are dimension names.',
      type: 'string',
      initialValue: 'You named {picked}. Your lowest score is {lowest}.',
      group: 'blindSpot',
    }),
    defineField({
      name: 'blindSpotMatch',
      title: 'Named, Also Lowest',
      description: 'The dimension they named is also their lowest score. {picked} is the dimension name.',
      type: 'string',
      initialValue: "You named {picked}, and it's your lowest score too.",
      group: 'blindSpot',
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
    defineField({
      name: 'signOutLabel',
      title: 'Sign Out Label',
      description: 'The button at the foot of Profile.',
      type: 'string',
      initialValue: 'Sign out',
      group: 'account',
    }),
    defineField({
      name: 'signOutConfirm',
      title: 'Sign Out Confirmation',
      description: 'The dialog before signing out. The button label confirms.',
      type: 'screenState',
      group: 'account',
    }),
    defineField({
      name: 'signOutCancelLabel',
      title: 'Sign Out Cancel Label',
      description: 'Dismisses the sign-out dialog.',
      type: 'string',
      initialValue: 'Cancel',
      group: 'account',
    }),

    // ── Daily reminder ──────────────────────────────────────────────
    defineField({
      name: 'reminderTitle',
      title: 'Reminder Card Title',
      type: 'string',
      initialValue: 'Daily reminder',
      group: 'reminders',
    }),
    defineField({
      name: 'reminderSubtitle',
      title: 'Reminder Card Subtitle',
      description: 'Explains what the reminder does. Shown under the title.',
      type: 'text',
      rows: 2,
      initialValue: "A nudge when the day's action is still waiting.",
      group: 'reminders',
    }),
    defineField({
      name: 'reminderPresets',
      title: 'Reminder Times',
      description:
        'The times a user can pick from. 24-hour "HH:MM" in the user\'s own timezone. Three works well; more than four will wrap badly on a small screen.',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'time',
              title: 'Time',
              type: 'string',
              description: '24-hour, e.g. "09:00" or "19:00".',
              validation: (rule) =>
                rule
                  .required()
                  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, {name: 'HH:MM'}),
            }),
            defineField({
              name: 'label',
              title: 'Label',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
          ],
          preview: {
            select: {title: 'label', subtitle: 'time'},
          },
        }),
      ],
      group: 'reminders',
    }),
    defineField({
      name: 'reminderNotificationTitle',
      title: 'Notification Title',
      description: 'The bold line in the notification itself.',
      type: 'string',
      initialValue: "Today's action is waiting",
      group: 'reminders',
    }),
    defineField({
      name: 'reminderNotificationBody',
      title: 'Notification Body',
      description:
        "Cannot name the day's action — reminders are scheduled up to two weeks ahead, and which action falls on which date depends on when the user completes them.",
      type: 'text',
      rows: 2,
      initialValue: 'A few minutes is all it takes. Keep your streak going.',
      group: 'reminders',
    }),
    defineField({
      name: 'reminderDeniedState',
      title: 'Notifications Blocked',
      description: 'Shown when the OS has denied notification permission. The CTA opens system settings.',
      type: 'screenState',
      group: 'reminders',
    }),
    ...profileMeFields,
  ],
  preview: {prepare: () => ({title: 'Profile Page'})},
})
