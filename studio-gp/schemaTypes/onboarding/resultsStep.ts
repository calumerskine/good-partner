import {defineField, defineType} from 'sanity'

export const resultsStep = defineType({
  name: 'resultsStep',
  title: 'Results Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
    defineField({name: 'aiAnalysisEnabled', title: 'AI Analysis Enabled', type: 'boolean'}),
    defineField({
      name: 'programCards',
      title: 'Program Cards',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [defineField({name: 'ctaLabel', title: 'CTA Label', type: 'string'})],
          preview: {
            select: {title: 'ctaLabel'},
          },
        },
      ],
    }),
    defineField({
      name: 'loadingLabel',
      title: 'Loading',
      type: 'string',
      initialValue: 'Loading your results…',
    }),
    defineField({
      name: 'scoresLabel',
      title: 'Scores Section',
      type: 'string',
      initialValue: 'Your scores',
    }),
    defineField({
      name: 'scoreA11yLabel',
      title: 'Score Screen-Reader Label',
      description: 'Read aloud per score bar. Variables: {label}, {score}, {max}',
      type: 'string',
      initialValue: '{label}: {score} out of {max}.',
    }),
    defineField({
      name: 'whereToStartLabel',
      title: 'Where-To-Start Eyebrow',
      type: 'string',
      initialValue: 'Where to start',
    }),
    defineField({
      name: 'scoreSentence',
      title: 'Lowest-Score Sentence',
      description:
        "Under the where-to-start note. Variables: {dimension} (lower-cased), {copy} — the score band's fragment from App Config.",
      type: 'string',
      initialValue: 'Your {dimension} score {copy}',
    }),
    defineField({
      name: 'whereToStartBody',
      title: 'Where-To-Start Sentence',
      type: 'text',
      rows: 3,
      description:
        'Variables: {first}, {firstScore}, {second}, {secondScore}, {program} — {program} is set in bold.',
      initialValue:
        '{first} ({firstScore}) and {second} ({secondScore}) are your lowest scores. {program} is the program built around them.',
    }),
    defineField({
      name: 'programsLabel',
      title: 'Programs Section',
      type: 'string',
      initialValue: 'Your program',
    }),
    defineField({
      name: 'bestMatchLabel',
      title: 'Best Match Tag',
      type: 'string',
      initialValue: 'Best match',
    }),
    defineField({
      name: 'alternativeLabel',
      title: 'Alternative Tag',
      type: 'string',
      initialValue: 'Alternative',
    }),
    defineField({
      name: 'chooseCta',
      title: 'Choose CTA',
      type: 'string',
      description: 'Best-match card, when Program Cards sets no label.',
      initialValue: 'Choose this program',
    }),
    defineField({
      name: 'previewCta',
      title: 'Preview CTA',
      type: 'string',
      description: 'Alternative cards, when Program Cards sets no label.',
      initialValue: 'Preview',
    }),
    defineField({
      name: 'matchReasonWeakest',
      title: 'Match Reason (hits lowest score)',
      type: 'string',
      description: 'Variables: {primary}, {supporting}',
      initialValue: 'Works {primary}, your lowest score, with {supporting}.',
    }),
    defineField({
      name: 'matchReasonDefault',
      title: 'Match Reason (default)',
      type: 'string',
      description: 'Variables: {primary}, {supporting}',
      initialValue: 'Built around {primary} and {supporting}.',
    }),
    defineField({
      name: 'programTitle',
      title: 'Program Screen Title',
      description: 'The second results screen. Variables: {first}, {second} — the two lowest dimensions.',
      type: 'string',
      initialValue: 'Your program',
    }),
    defineField({
      name: 'programSubtitle',
      title: 'Program Screen Subtitle',
      description: 'Variables: {first}, {second}.',
      type: 'string',
      initialValue: 'Built around {first} and {second}, your two lowest.',
    }),
    defineField({
      name: 'alternativesLabel',
      title: 'Alternatives Label',
      description: 'Over the other programs, under the best match.',
      type: 'string',
      initialValue: 'Or start with',
    }),
    defineField({
      name: 'seeProgramCta',
      title: 'See Program CTA',
      description: 'The scores screen\'s button, which opens the program screen.',
      type: 'string',
      initialValue: 'See your program',
    }),
    defineField({
      name: 'controlsConfig',
      title: 'Controls',
      type: 'controlsConfig',
    }),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Results: ${title ?? 'Untitled'}`}),
  },
})
