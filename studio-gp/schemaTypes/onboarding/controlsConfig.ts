import {defineField, defineType} from 'sanity'

export const controlsConfig = defineType({
  name: 'controlsConfig',
  title: 'Controls Configuration',
  type: 'object',
  options: {collapsible: true, collapsed: true},
  fields: [
    defineField({
      name: 'showControls',
      title: 'Show Controls',
      type: 'boolean',
      description: 'Show the bottom controls bar (back + CTA buttons). Disable for steps with custom action buttons.',
    }),
    defineField({
      name: 'showBack',
      title: 'Show Back Button',
      type: 'boolean',
      description: 'Override back button visibility. Enable to force-show (even on first step). Disable to force-hide. Unset = default (hidden on first step).',
    }),
    defineField({
      name: 'backLabel',
      title: 'Back Button Label',
      type: 'string',
      description: 'Custom label for the back button. Defaults to "Back".',
    }),
    defineField({
      name: 'ctaLabel',
      title: 'CTA Button Label',
      type: 'string',
      description: 'Custom label for the primary CTA button. Defaults to "Continue" or "Get Started" on the last step.',
    }),
  ],
})
