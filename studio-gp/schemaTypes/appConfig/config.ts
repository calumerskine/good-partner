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
            ],
          },
        ],
        validation: (Rule) => Rule.max(6).min(6),
      }),
    ],
  }),
]
