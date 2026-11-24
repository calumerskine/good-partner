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
      description: 'Beside the lowest dimension\'s colour, above the title. Variable: {dimension}',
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
      name: 'ctaLabel',
      title: 'CTA Label',
      description: 'Completes onboarding and enrolls the user. No tokens.',
      type: 'string',
      initialValue: 'Commit to day 1',
    }),
    defineField({
      name: 'insightLabel',
      title: 'Insight Heading',
      type: 'string',
      initialValue: 'Why this one',
    }),
    defineField({
      name: 'weekCaption',
      title: 'Week Caption',
      description: 'Under the week track. Variables: {week}, {weeks}',
      type: 'string',
      initialValue: 'Week {week} of {weeks}',
    }),
    defineField({
      name: 'tileLabel',
      title: 'Day Tile (spoken)',
      description: 'Read aloud for a day still to come. Variable: {day}',
      type: 'string',
      initialValue: 'Day {day}',
    }),
    defineField({
      name: 'todayTileLabel',
      title: 'Today Tile (spoken)',
      description: 'Read aloud for day 1. Variable: {day}',
      type: 'string',
      initialValue: 'Day {day}, today',
    }),
    defineField({
      name: 'cardFlipHint',
      title: 'Card Flip Hint',
      description: 'On the dealt card\'s front; also heads its back.',
      type: 'string',
      initialValue: 'Why this works',
    }),
    defineField({
      name: 'cardBackHint',
      title: 'Card Back Hint',
      description: 'On the dealt card\'s back: turns it over again.',
      type: 'string',
      initialValue: 'Back to the action',
    }),
    defineField({
      name: 'minutesUnit',
      title: 'Minutes Unit',
      description: 'After the action\'s minutes on the card.',
      type: 'string',
      initialValue: 'min',
    }),
    defineField({
      name: 'deckLabel',
      title: 'Deck Count',
      description: 'Under the program\'s deck. Variable: {count} (set in bold)',
      type: 'string',
      initialValue: '{count} left',
    }),
    defineField({
      name: 'deckA11yLabel',
      title: 'Deck Count (spoken)',
      description: 'Variable: {count}',
      type: 'string',
      initialValue: '{count} cards left in the deck',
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
