import {defineField, defineType} from 'sanity'

/**
 * Per-item visual overrides.
 *
 * Deliberately a fixed vocabulary rather than colour pickers: a hand-typed hex
 * has no dark-mode counterpart and nothing stops it landing at 1.8:1 on the
 * canvas. Every option below has a checked light/dark pair in the app's theme.
 * Adding one means adding it to `src/utils/theme/visual-style.ts` too — an
 * option the app does not know falls back to the default and logs nothing.
 */
export const visualStyle = defineType({
  name: 'visualStyle',
  title: 'Visual Style',
  type: 'object',
  options: {collapsible: true, collapsed: true},
  fields: [
    defineField({
      name: 'accent',
      title: 'Accent',
      description: 'Colours the rule beside "why this matters", tags and the day numeral.',
      type: 'string',
      options: {
        list: [
          {title: 'Indigo (default)', value: 'indigo'},
          {title: 'Ink', value: 'ink'},
          {title: 'Emerald', value: 'emerald'},
          {title: 'Muted', value: 'muted'},
        ],
        layout: 'radio',
      },
      initialValue: 'indigo',
    }),
    defineField({
      name: 'surfaceTint',
      title: 'Card Tint',
      description:
        'Leave as None and the item sits on the page with no box — that is the house ' +
        'style. A tint boxes it, which marks it out from every other day.',
      type: 'string',
      options: {
        list: [
          {title: 'None — sits on the page (default)', value: 'none'},
          {title: 'Indigo wash', value: 'indigo'},
          {title: 'Warm wash', value: 'warm'},
        ],
        layout: 'radio',
      },
      initialValue: 'none',
    }),
    defineField({
      name: 'headingFont',
      title: 'Heading Face',
      description:
        'Serif is the emotional voice. Switch to sans for a title that is an instruction ' +
        'rather than a phrase, or one long enough that the serif runs to four lines.',
      type: 'string',
      options: {
        list: [
          {title: 'Editorial serif (default)', value: 'serif'},
          {title: 'Sans', value: 'sans'},
        ],
        layout: 'radio',
      },
      initialValue: 'serif',
    }),
  ],
})
