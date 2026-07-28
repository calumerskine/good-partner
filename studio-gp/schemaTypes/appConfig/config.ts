import {defineField, defineType} from 'sanity'

export const configSchemaTypes = [
  defineType({
    name: 'config',
    title: 'Config',
    type: 'document',
    fields: [
      defineField({
        name: 'title',
        title: 'Title',
        type: 'string',
        initialValue: 'App Config',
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
                name: 'color',
                title: 'Chart Color',
                type: 'string',
                description: 'Hex code for the dimension color',
              },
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
      }),
      defineField({
        name: 'chrome',
        title: 'Navigation & Global Copy',
        type: 'object',
        description:
          'Loaded at app start, so these are free of an extra fetch. Tab icons are bundled ' +
          'assets resolved at build time and are not editable here.',
        options: {collapsible: true, collapsed: true},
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
        ],
      }),
    ],
  }),
]
