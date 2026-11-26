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
      name: 'scoreSentence',
      title: 'Lowest-Score Sentence',
      description:
        "Under the scores. Variables: {dimension} (lower-cased, set in bold), {copy} — the score band's fragment from App Config.",
      type: 'string',
      initialValue: 'Your {dimension} score {copy}',
    }),
    defineField({
      name: 'startHereLabel',
      title: 'Start-Here Legend',
      description:
        'Beside "Your scores", with a star; also read aloud after each of the two lowest scores.',
      type: 'string',
      initialValue: 'Start here',
    }),
    defineField({
      name: 'bestMatchLabel',
      title: 'Best Match Tag',
      type: 'string',
      initialValue: 'Best match',
    }),
    defineField({
      name: 'chooseCta',
      title: 'Choose CTA',
      type: 'string',
      description: 'The program card\'s button, when Program Cards sets no label.',
      initialValue: 'Choose this program',
    }),
    defineField({
      name: 'previewCta',
      title: 'Preview CTA',
      type: 'string',
      description: 'The text button under Choose on the program card.',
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
      name: 'programSubtitleOne',
      title: 'Program Screen Subtitle (one lowest)',
      description:
        'In place of the subtitle when the best match works only one of the two lowest dimensions. Variables: {dimension} — that one.',
      type: 'string',
      initialValue: 'Built around {dimension}, one of your two lowest.',
    }),
    defineField({
      name: 'programSubtitleNone',
      title: 'Program Screen Subtitle (neither lowest)',
      description:
        'In place of the subtitle when the best match works neither of the two lowest dimensions.',
      type: 'string',
      initialValue: 'Matched to your relationship now, not your two lowest.',
    }),
    defineField({
      name: 'alternativesLabel',
      title: 'Alternatives Label',
      description: 'Over the other program, under the program card.',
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
