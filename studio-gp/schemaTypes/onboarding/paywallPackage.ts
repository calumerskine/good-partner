import {defineField, defineType} from 'sanity'

/**
 * Presentation for one purchasable package. It never carries a price — the price
 * string comes from RevenueCat at runtime so App Store / Play localisation wins.
 * A row is only shown if RevenueCat actually offers `rcPackageId`.
 */
export const paywallPackage = defineType({
  name: 'paywallPackage',
  title: 'Paywall Package',
  type: 'object',
  fields: [
    defineField({
      name: 'rcPackageId',
      title: 'RevenueCat package identifier',
      description: 'Must match the package identifier exactly, e.g. $rc_annual or $rc_monthly.',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({
      name: 'badge',
      title: 'Badge',
      description: 'Short, uppercase. e.g. BEST VALUE',
      type: 'string',
    }),
    defineField({
      name: 'subtitle',
      title: 'Subtitle',
      description: 'Secondary line, e.g. 7-day free trial. Never a price.',
      type: 'string',
    }),
    defineField({
      name: 'features',
      title: 'Features',
      type: 'array',
      of: [{type: 'string'}],
    }),
  ],
  preview: {
    select: {title: 'title', subtitle: 'rcPackageId'},
    prepare: ({title, subtitle}) => ({title: title ?? subtitle ?? 'Untitled', subtitle}),
  },
})
