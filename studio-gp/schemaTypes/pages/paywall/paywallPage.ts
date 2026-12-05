import {defineType} from 'sanity'
import {paywallOfferFields, paywallOfferGroup} from './offer'

/** The paywall: one shared body, five variants, the sealed letter, the reminders, and the build's
 *  legal and store lines (`./offer.ts`). Prices are never stored here. */
export const paywallPage = defineType({
  name: 'paywallPage',
  title: 'Paywall Page',
  type: 'document',
  groups: [{...paywallOfferGroup, default: true}],
  fields: [...paywallOfferFields],
  preview: {prepare: () => ({title: 'Paywall Page'})},
})
