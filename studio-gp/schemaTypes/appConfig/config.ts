import {defineField, defineType} from 'sanity'
import {copy} from '../shared/copy'
import {configRuleFields, configRulesGroup} from './rules'

/** Lines every screen may need, loaded with the config before any screen renders. Each one is a
 *  `copy()`: required, with the owner's wording as its initial value, which is also the app's
 *  fallback (`studio-gp/scripts/export-app-copy.ts`). */
export const configChromeField = defineField({
  name: 'chrome',
  title: 'Navigation & Global Copy',
  type: 'object',
  description: 'Tab icons are bundled assets and are not editable here.',
  options: {collapsible: true, collapsed: true},
  group: 'copy',
  fields: [
    copy('todayTabLabel', 'Today', 'The Today tab.'),
    copy('profileTabLabel', 'Me', 'The Me tab. The field keeps its old name.'),
    copy('retryCta', 'Try again', 'Used by any error state that has no button label of its own.'),
    copy('loadingLabel', 'Loading…', 'Spoken by the screen reader on a busy button.'),
    defineField({
      name: 'genericErrorState',
      title: 'Generic Error',
      description: 'Any failure with no copy of its own: sign-in, starting the program.',
      type: 'object',
      options: {collapsible: true, collapsed: true},
      fields: [
        copy('heading', 'Something went wrong'),
        copy('body', 'Please try again.'),
        copy('cta', 'Try again'),
      ],
    }),
    defineField({
      name: 'effortLabels',
      title: 'Effort Words',
      description: 'The word beside the effort meter, by intensity.',
      type: 'object',
      options: {collapsible: true, collapsed: true},
      fields: [copy('easy', 'Easy'), copy('moderate', 'Moderate'), copy('vulnerable', 'Vulnerable')],
    }),
    copy('continueCta', 'Continue', 'Onboarding "Continue".'),
    copy('backCta', 'Back', 'Onboarding "Back".'),
    copy('closeCta', 'Close', "Spoken by the screen reader on a sheet's close button."),
    copy('clockEarlier', 'Earlier', "Spoken by the screen reader on the clock stepper's minus: the Custom time, the Me tab's time sheet, the notification ask."),
    copy('clockLater', 'Later', "Spoken by the screen reader on the clock stepper's plus, in the same places."),
    copy('clockField', 'Time, on the 24-hour clock', "Spoken by the screen reader on the clock stepper's typed field, in the same places."),
    copy('keypadDone', 'Done', 'The bar over the number pad that commits a typed time or number: the Custom time, the Me tab\'s time sheet, the setup\'s years and months.'),
  ],
})

export const configSchemaTypes = [
  defineType({
    name: 'config',
    title: 'Config',
    type: 'document',
    groups: [
      {name: 'content', title: 'Dimensions', default: true},
      {name: 'copy', title: 'Global Copy'},
      configRulesGroup,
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
      ...configRuleFields,
      configChromeField,
    ],
  }),
]
