import {defineArrayMember, defineField} from 'sanity'
import {copy, lines, section} from '../../shared/copy'

/** The v1 revision's paywall (docs/product/specs/paywall-and-pricing.md): one shared body and five
 *  variants. Prices are never stored here. Every price in copy is a token filled from the store's
 *  localised string: {annual}, {standardAnnual}, {oneShot}, {upgradePrice}. */
const G = 'offer'

export const paywallOfferGroup = {name: G, title: 'v1: Offer'}

const variant = (
  name: string,
  title: string,
  description: string,
  fields: ReturnType<typeof defineField>[],
) => defineField({name, title, type: 'object', description, options: {collapsible: true, collapsed: true}, fields})

export const paywallOfferFields = [
  section('body', 'Shared Body', G, [
    copy('programChip', 'Stage {n} of 4 is ready for you', 'Under the program name. Variable: {n}'),
    copy('programChipSoft', 'All 4 stages are ready for you', 'DRAFT. The same line on the soft offer, one action into stage 1, where "Stage 2 is ready" is not yet true.'),
    copy('popularBadge', 'Most popular', 'On the main card, unless the variant has its own badge.'),
    copy('annualPrice', '{annual} / year', 'The main card\'s price. Token: {annual}'),
    lines('bullets', [
      'Complete this program (Stages 2–4)',
      'All 8 programs, unlocked',
      'Your spider graph evolves with every program',
      'Personalized next program after each completion',
      'New actions added every week',
    ], 'The main card, in this order. Each promises something the user can check in the app.'),
    copy('cta', 'Continue my program'),
    copy('oneShot', 'Or just finish this program: {oneShot}', 'Plain text under the main card. Token: {oneShot}'),
    copy('oneShotNote', 'Stages 2–4 only. One program at a time.'),
    lines('reassurance', ['Cancel anytime'], 'Joined with " · ". The refund and commitment phrases wait for sign-off and must not be added before it.'),
    defineField({
      name: 'quotes',
      type: 'array',
      description: 'Real beta feedback only, with consent. While this is empty the block is hidden.',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({name: 'quote', type: 'text', rows: 3, validation: (rule) => rule.required()}),
            defineField({name: 'attribution', type: 'string', validation: (rule) => rule.required()}),
          ],
          preview: {select: {title: 'quote', subtitle: 'attribution'}},
        }),
      ],
      initialValue: [],
    }),
    copy('otherOptions', 'See other options', 'Hidden while the offering has no monthly package.'),
    copy('monthlyPrice', '{monthly} / month', 'The one row of the other options sheet, like the main card\'s price. Token: {monthly}'),
  ]),

  defineField({
    name: 'variants',
    title: 'Variants',
    type: 'object',
    group: G,
    description: 'Which one shows depends on what the user has seen or bought. The body above is shared.',
    options: {collapsible: true, collapsed: true},
    fields: [
      variant('soft', 'Soft offer', 'Once, after the Done state of action 1.', [
        copy('headline', 'That\'s one. Want the whole program?'),
        copy('dismiss', 'Not now, keep going for free', 'Plainly under the main button.'),
        defineField({
          name: 'waitSeconds',
          title: 'Wait (seconds)',
          type: 'number',
          initialValue: 4,
          description: 'How long action 1\'s Done card stays still before the offer rises. Any touch starts the wait again. Tuned twice by the owner: 8, then 4 (lab feedback round 4).',
          validation: (rule) => rule.required().min(1).max(30),
        }),
      ]),
      variant('launch', '1 · Launch', 'Action 6, while launch pricing is on.', [
        copy('headline', 'You\'ve already started becoming a better partner.'),
        copy('subhead', 'Keep going.'),
        copy('badge', 'Early access pricing'),
        copy('priceNote', 'Increases to {standardAnnual} after launch. Lock it in now.', 'Token: {standardAnnual}'),
      ]),
      variant('standard', '2 · Standard', 'Action 6, after launch.', [
        copy('headline', 'You\'ve already started becoming a better partner.'),
        copy('subhead', 'Keep going.'),
        copy('priceNote', 'Less than a coffee a month.'),
      ]),
      variant('return', '3 · Return', 'From the locked card on any later day.', [
        copy('headline', 'You came back.'),
        copy('subhead', 'That says something.'),
        copy('line', 'Your program is still here. Stage {n} is waiting.', 'Variable: {n}, the stage that is locked. 2 for someone who never paid; later for a subscriber who lapsed mid-program.'),
        copy('baselineTitle', 'Your baseline is saved', 'Beside the small spider graph.'),
        copy('baselineBody', 'Nothing resets. Pick up exactly where you left off.'),
      ]),
      variant('upgrade', '4 · Upgrade', 'A finished program, for anyone without the subscription.', [
        copy('headline', 'You finished. And it showed.'),
        copy('subhead', 'Your next program is ready.'),
        copy('mathsBox', 'You\'ve already put {oneShot} in. Upgrade to full access for {upgradePrice} more: all 8 programs for the price of one year.', 'Only for a holder of that program\'s one-shot, and only when the upgrade package exists.'),
        copy('price', '{upgradePrice} today'),
        copy('priceNote', 'Then {standardAnnual}/year from next renewal.'),
        copy('firstBullet', 'This program, unlocked immediately', 'Replaces the first shared bullet.'),
        copy('cta', 'Upgrade for {upgradePrice} today'),
        copy('oneShot', 'Or continue one program at a time: {oneShot}'),
      ]),
    ],
  }),

  section('sealedLetter', 'Sealed Letter', G, [
    copy('title', 'What keeps you going?'),
    copy('body', 'Write it down. We\'ll give it back to you at action 20.'),
    copy('privacy', 'Only you can see this.'),
    copy('cta', 'Seal it'),
    copy('skip', 'Skip'),
    copy('envelope', 'Opens at action 20', 'On the sealed envelope.'),
    defineField({
      name: 'limit',
      type: 'number',
      initialValue: 160,
      description: 'Characters allowed in the letter.',
      validation: (rule) => rule.required().integer().min(40).max(500),
    }),
    copy('count', '{count} / {limit}', 'Under the note card: the characters typed and the limit above. Variables: {count}, {limit}'),
    copy('sealError', 'Couldn\'t seal your letter. Try again.', 'The notice when Seal it did not save.'),
    copy('skipError', 'Couldn\'t save that. Try again.', 'The notice when Skip did not save.'),
  ], 'Shown once, right after any purchase.'),

  section('reminders', 'Reminders For Users Who Do Not Pay', G, [
    copy('day1', 'Stage 2 is ready when you are.', 'The morning after action 5 was done without access.'),
    copy('day3', 'Your progress is saved. Nothing resets.'),
    copy('day7', 'A week since your last action. Your program is where you left it.'),
    copy('day30', 'Still thinking about it? Five minutes is enough to start again.', 'The last one.'),
    copy('launchEnding', 'Early access pricing ends on {date}.', 'Only to users who ticked offers, three days before the date. Variable: {date}'),
  ], 'Local notifications. Never the program, the stage theme or an action.'),

  section('legal', 'Legal', G, [
    copy('restore', 'Restore purchase'),
    copy('terms', 'Terms of Service'),
    copy('privacy', 'Privacy Policy'),
    defineField({
      name: 'termsUrl',
      type: 'url',
      initialValue: 'https://www.bethegoodpartner.com',
      description: 'Where Terms of Service opens.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'privacyUrl',
      type: 'url',
      initialValue: 'https://www.bethegoodpartner.com',
      description: 'Where Privacy Policy opens.',
      validation: (rule) => rule.required(),
    }),
  ], 'The foot of the paywall. Both stores require the restore link and the two documents.'),

  section('store', 'The Store', G, [
    copy('loading', 'Loading plans…', 'While the store\'s offering loads.'),
    copy('noOfferingTitle', 'Plans aren\'t available right now.', 'When the store has no offering to show.'),
    copy('noOfferingBody', 'Check your connection and try again. You can keep going in the meantime.'),
    copy('noOfferingCta', 'Continue'),
    copy('purchaseError', 'Purchase failed. Please try again.'),
    copy('restoreError', 'No previous purchase found.', 'When a restore finds nothing to restore.'),
    copy('restoreFailed', 'Couldn\'t restore right now. Try again later.', 'When the restore itself fails.'),
    copy('pending', 'Your purchase is waiting for approval. Your program opens as soon as it\'s approved.', 'When the payment waits for approval (Ask to Buy). The program opens on its own once approved.'),
  ], 'What the store itself can make the paywall say.'),
]
