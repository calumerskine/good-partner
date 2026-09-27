import {defineField, defineType} from 'sanity'

export const welcomeStep = defineType({
  name: 'welcomeStep',
  title: 'Welcome Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
    defineField({name: 'ctaText', title: 'CTA Text', type: 'string'}),
    defineField({
      name: 'signInPrompt',
      title: 'Sign-In Link',
      type: 'string',
      initialValue: 'Already have an account? Sign in',
    }),
    defineField({
      name: 'controlsConfig',
      title: 'Controls',
      type: 'controlsConfig',
    }),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Welcome: ${title ?? 'Untitled'}`}),
  },
})
