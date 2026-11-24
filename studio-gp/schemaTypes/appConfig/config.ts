import {defineField, defineType} from 'sanity'

export const configSchemaTypes = [
  defineType({
    name: 'config',
    title: 'Config',
    type: 'document',
    groups: [
      {name: 'content', title: 'Dimensions', default: true},
      {name: 'copy', title: 'Global Copy'},
    ],
    fields: [
      defineField({
        name: 'title',
        title: 'Title',
        type: 'string',
        initialValue: 'App Config',
        group: 'content',
      }),
      defineField({
        name: 'dimensions',
        title: 'Dimensions',
        type: 'array',
        of: [
          {
            type: 'object',
            fields: [
              {
                name: 'id',
                title: 'Unique ID/Key',
                type: 'slug',
                description: 'Used by the app to map scores (e.g., focus)',
              },
              {name: 'name', title: 'Display Name', type: 'string'},
              {name: 'description', title: 'Description', type: 'text'},
              {
                name: 'scoreBands',
                title: 'Score Bands',
                type: 'array',
                description: 'Copy shown under the score bar based on the user\'s score',
                of: [
                  {
                    type: 'object',
                    fields: [
                      {name: 'min', title: 'Min Score', type: 'number'},
                      {name: 'max', title: 'Max Score', type: 'number'},
                      {name: 'label', title: 'Label', type: 'string', description: 'e.g. "< 40", "40–60", "> 60"'},
                      {name: 'copy', title: 'Copy', type: 'text'},
                    ],
                    preview: {
                      select: {title: 'label', subtitle: 'copy'},
                    },
                  },
                ],
              },
            ],
          },
        ],
        validation: (Rule) => Rule.max(6).min(6),
        group: 'content',
      }),
      defineField({
        name: 'chrome',
        title: 'Navigation & Global Copy',
        type: 'object',
        description:
          'Loaded before any screen renders, so every field here is free of an extra fetch ' +
          'and of a loading flash. Tab icons are bundled assets and are not editable here.',
        options: {collapsible: true, collapsed: true},
        group: 'copy',
        fields: [
          defineField({
            name: 'todayTabLabel',
            title: 'Today Tab',
            type: 'string',
            initialValue: 'Today',
          }),
          defineField({
            name: 'profileTabLabel',
            title: 'Profile Tab',
            type: 'string',
            initialValue: 'Profile',
          }),
          defineField({
            name: 'retryCta',
            title: 'Retry Button',
            description: 'Used by any error state that has no button label of its own.',
            type: 'string',
            initialValue: 'Try again',
          }),
          defineField({name: 'loadingLabel', title: 'Loading', type: 'string', initialValue: 'Loading…'}),
          defineField({
            name: 'genericErrorState',
            title: 'Generic Error',
            description: 'Any failure with no copy of its own — sign-in, starting the program.',
            type: 'screenState',
          }),
          defineField({
            name: 'programLengthLabel',
            title: 'Program Length',
            description: 'Variables: {weeks}, {actions}. On the results and first-run screens.',
            type: 'string',
            initialValue: '{weeks} weeks · {actions} daily actions',
          }),
          defineField({name: 'continueCta', title: 'Onboarding "Continue"', type: 'string', initialValue: 'Continue'}),
          defineField({
            name: 'finishCta',
            title: 'Onboarding Last-Step CTA',
            description: 'Used when a step sets no CTA of its own.',
            type: 'string',
            initialValue: 'Get started',
          }),
          defineField({name: 'backCta', title: 'Onboarding "Back"', type: 'string', initialValue: 'Back'}),
          defineField({
            name: 'closeCta',
            title: 'Sheet "Close"',
            description: 'Spoken by the screen reader on a sheet\'s close button.',
            type: 'string',
            initialValue: 'Close',
          }),
        ],
      }),
    ],
  }),
]
