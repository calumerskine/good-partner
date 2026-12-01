import {defineField, defineType} from 'sanity'
import {paywallOfferFields, paywallOfferGroup} from './offer'

/**
 * The real paywall — the screen shown *after* the free week, not during
 * onboarding. Onboarding's `paywallStep` only promises the trial; this is where
 * money is asked for.
 *
 * It renders in two situations, with the same copy: the week-one prompt (the
 * user finished the first week's actions and can dismiss it), and the hard gate
 * (the free week has run out, and there is no way past it but subscribing).
 */
export const paywallPage = defineType({
  name: 'paywallPage',
  title: 'Paywall Page',
  type: 'document',
  groups: [
    {name: 'copy', title: 'Copy', default: true},
    {name: 'plans', title: 'Plans'},
    {name: 'footer', title: 'Footer & Legal'},
    paywallOfferGroup,
  ],
  fields: [
    // ── Copy ────────────────────────────────────────────────────────
    defineField({
      name: 'title',
      title: 'Headline',
      type: 'string',
      initialValue: 'Invest in your relationship',
      group: 'copy',
    }),
    defineField({
      name: 'subtitle',
      title: 'Subtitle',
      type: 'text',
      rows: 2,
      group: 'copy',
    }),
    defineField({
      name: 'timeline',
      title: 'Timeline',
      description:
        'What happens and when. Leave empty to hide — a plan with no introductory offer ' +
        'should not show a trial timeline.',
      type: 'array',
      of: [{type: 'paywallTimelineEntry'}],
      group: 'copy',
    }),
    defineField({
      name: 'pitchLabel',
      title: 'Pitch label',
      description: 'The small line above the feature list in the navy pitch card.',
      type: 'string',
      initialValue: 'With Pro',
      group: 'copy',
    }),
    defineField({
      name: 'features',
      title: 'Features',
      description: 'Ticked in the navy pitch card.',
      type: 'array',
      of: [{type: 'string'}],
      group: 'copy',
    }),

    // ── Plans ───────────────────────────────────────────────────────
    defineField({
      name: 'useRevenueCatPaywall',
      title: 'Use the RevenueCat paywall',
      description:
        'Present the paywall designed in the RevenueCat dashboard instead of the layout ' +
        'authored here. The fields below are the fallback, used when the app has no ' +
        'RevenueCat key (web, or an env without it set up).',
      type: 'boolean',
      initialValue: false,
      group: 'plans',
    }),
    defineField({
      name: 'offeringId',
      title: 'RevenueCat offering ID',
      description: 'Leave empty to use the current offering.',
      type: 'string',
      group: 'plans',
    }),
    defineField({
      name: 'packages',
      title: 'Packages',
      description:
        'Copy for each purchasable package, matched to RevenueCat by identifier and ordered ' +
        'as listed here. A package RevenueCat is not offering is not shown; one with no entry ' +
        'here falls back to the store product title. Prices always come from the store.',
      type: 'array',
      of: [{type: 'paywallPackage'}],
      hidden: ({parent}) => !!parent?.useRevenueCatPaywall,
      group: 'plans',
    }),
    defineField({
      name: 'ctaLabel',
      title: 'CTA Label',
      type: 'string',
      initialValue: 'Continue',
      group: 'plans',
    }),
    defineField({
      name: 'noOfferingState',
      title: 'Nothing to sell',
      description:
        'Shown when the store returns no packages (offline, or a misconfigured offering). ' +
        'The app lets the user past the paywall in this state rather than trapping them.',
      type: 'screenState',
      group: 'plans',
    }),
    defineField({
      name: 'loadingPlansLabel',
      title: 'Loading Plans',
      description: 'While the store fetches prices.',
      type: 'string',
      initialValue: 'Loading plans…',
      group: 'plans',
    }),
    defineField({
      name: 'purchaseErrorMessage',
      title: 'Purchase Failed',
      description: "Shown when the store gives no message of its own.",
      type: 'string',
      initialValue: 'Purchase failed. Please try again.',
      group: 'plans',
    }),
    defineField({
      name: 'restoreErrorMessage',
      title: 'Nothing To Restore',
      type: 'string',
      initialValue: 'No previous purchase found.',
      group: 'plans',
    }),

    // ── Footer ──────────────────────────────────────────────────────
    defineField({
      name: 'footnote',
      title: 'Footnote',
      description: 'The small print under the CTA on iOS. e.g. Billed through the App Store. Cancel anytime in Settings.',
      type: 'text',
      rows: 2,
      group: 'footer',
    }),
    defineField({
      name: 'footnoteAndroid',
      title: 'Footnote (Android)',
      description:
        'The small print under the CTA on Android. Leave empty for the app default, which names Google Play.',
      type: 'text',
      rows: 2,
      group: 'footer',
    }),
    defineField({
      name: 'restoreLabel',
      title: 'Restore Label',
      type: 'string',
      initialValue: 'Restore purchase',
      group: 'footer',
    }),
    defineField({
      name: 'dismissLabel',
      title: 'Dismiss Label',
      description:
        'Shown only on the week-one prompt, and when there is nothing to sell. The hard ' +
        'gate has no dismiss.',
      type: 'string',
      initialValue: 'Not now',
      group: 'footer',
    }),
    defineField({
      name: 'termsLabel',
      title: 'Terms Label',
      type: 'string',
      initialValue: 'Terms of Service',
      group: 'footer',
    }),
    defineField({
      name: 'termsUrl',
      title: 'Terms URL',
      description: 'Leave empty to hide the link.',
      type: 'url',
      group: 'footer',
    }),
    defineField({
      name: 'privacyLabel',
      title: 'Privacy Label',
      type: 'string',
      initialValue: 'Privacy Policy',
      group: 'footer',
    }),
    defineField({
      name: 'privacyUrl',
      title: 'Privacy URL',
      description: 'Leave empty to hide the link.',
      type: 'url',
      group: 'footer',
    }),
    ...paywallOfferFields,
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: 'Paywall Page', subtitle: title}),
  },
})
