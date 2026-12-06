import {defineField} from 'sanity'
import {copy, section} from '../shared/copy'

/** The v1 revision's onboarding: the copy bank of docs/product/specs/onboarding-spec.md, one object
 *  per step. `steps[]` beside it holds only the order and the questions; every word a step shows
 *  lives here. Every initial value is the owner's wording. Lines marked DRAFT have no source line
 *  yet and are listed for the owner in the lab. */
const G = 'v1'

/** "First, the two of you" (onboarding spec, step 2): living situation, state and time together on one screen.
 *  The answers are stored as `living_situation`, `relationship_state` and `relationship_age_months`
 *  (`SETUP_KEYS` in the app), the keys and values the old quiz used. */
const setupStepFields = [
  copy('title', 'First, the two of you'),
  copy('subtitle', 'Three quick things, one screen.'),
  copy('livingLabel', 'You live'),
  defineField({
    name: 'livingOptions',
    type: 'object',
    description: 'Labels only. The values are the profile\'s enum and cannot change here.',
    fields: [copy('cohabitants', 'Together'), copy('separated', 'Apart'), copy('ldr', 'Long distance')],
  }),
  copy('stateLabel', 'Right now it feels'),
  defineField({
    name: 'stateOptions',
    type: 'object',
    description: 'Labels only. "Strained" is the UI label for the state the docs call In difficulty.',
    fields: [copy('thriving', 'Thriving'), copy('drifting', 'Drifting'), copy('strained', 'Strained')],
  }),
  copy('timeLabel', 'Together for'),
  copy('yearsUnit', 'years'),
  copy('monthsUnit', 'months'),
  defineField({
    name: 'maxYears',
    type: 'number',
    initialValue: 70,
    description: 'The years stepper stops here. Months run 0 to 11.',
    validation: (rule) => rule.required().integer().min(1).max(100),
  }),
  copy('remaining', '{n} left', 'Top right on every screen from here to the free text. Variable: {n}'),
  copy('ctaText', 'Continue'),
  copy('fewerA11y', 'Fewer {unit}', 'Spoken by the screen reader on a stepper\'s minus. Variable: {unit}, the years or months word above'),
  copy('moreA11y', 'More {unit}', 'Spoken by the screen reader on a stepper\'s plus. Variable: {unit}'),
]

export const onboardingV1Group = {name: G, title: 'v1: Onboarding'}

export const onboardingV1Fields = [
  section('welcome', 'Welcome', G, [
    defineField({
      name: 'title',
      type: 'text',
      rows: 2,
      initialValue: 'Welcome to\nThe Good Partner',
      description: 'Two lines, centred, with the tagline as the third (lab feedback round 2). The line break is kept as typed.',
      validation: (rule) => rule.required(),
    }),
    copy('tagline', 'Your daily guide to being a better partner', 'Replaces "Your secret weapon" (FB 27).'),
    copy('cta', 'Get started'),
    copy('signInLink', 'Already have an account? Sign in'),
  ]),

  section('setup', 'First, The Two Of You', G, setupStepFields, 'Step 2. Three inputs on one screen.'),

  section('intro', 'Intro', G, [
    copy('title', 'Let\'s get to know you better'),
    copy(
      'body',
      'These questions shape your relationship profile across six dimensions and highlight the areas to work on.',
      'The owner\'s line, tightened and approved (lab feedback round 2). Under it the six dimensions can be picked, each showing its description from Config, Dimensions.',
    ),
    copy('timeChip', '4-6 minutes', 'Open: to time again on the shorter flow.'),
    copy('noteChip', 'No wrong answers'),
    copy('cta', 'Continue'),
    copy('dimensionsA11y', 'The six dimensions', 'Spoken by the screen reader for the group of six dimensions.'),
  ]),

  section('quiz', 'The 13 Questions', G, [
    copy('cta', 'Continue', 'Live once an answer is picked. There is no auto-advance.'),
  ], 'The questions and their answers are the quiz steps\' own. The count top right is the setup\'s "{n} left".'),

  section('freeText', 'Free Text', G, [
    copy('title', 'What would a better relationship look like for you?'),
    copy('subtext', 'There are no wrong answers. This helps us personalise your program.'),
    copy('placeholder', 'A sentence or two…'),
    copy('cta', 'Continue', 'Live once something is typed.'),
    copy('skip', 'Skip', 'Shown while the field is empty.'),
    defineField({
      name: 'limit',
      type: 'number',
      initialValue: 500,
      description: 'Characters. The same limit as a note on an action.',
      validation: (rule) => rule.required().integer().min(60).max(2000),
    }),
  ]),

  section('results', 'Results', G, [
    copy('title', 'Here\'s what we found'),
    copy('startHere', 'Start here', 'One marker, on the recommended program\'s primary dimension.'),
    copy('cta', 'See your program'),
    copy(
      'analysisFallback',
      'Your strongest area is {top}. {dimension} is where you have the most room to grow.',
      'Shown when the analysis fails or is slow. Like the analysis, it never names the program (lab feedback round 2). Variables: {top}, {dimension}',
    ),
    copy(
      'analysisFallbackInDifficulty',
      'Things are hard right now. Your strongest area is {top}.',
      'DRAFT. The fallback for a strained user: it opens by saying things are hard, and leaves the program\'s reason to the next screen. Variable: {top}',
    ),
    defineField({
      name: 'analysisTimeout',
      type: 'number',
      initialValue: 4,
      description: 'Seconds to wait for the analysis before the fallback takes its place. Open with the owner.',
      validation: (rule) => rule.required().min(1).max(20),
    }),
    copy('graphA11y', 'Your six dimensions: {scores}. {startHere}: {dimension}.', 'Spoken by the screen reader for the graph, once. Variables: {scores} (the six lines below, in config order), {startHere}, {dimension}'),
    copy('graphScore', '{name} {score}', 'One dimension in that line. Variables: {name}, {score}'),
    copy('analysisLoadingA11y', 'Writing your analysis', 'Spoken by the screen reader while the analysis is written.'),
  ]),

  section('account', 'Account', G, [
    copy('title', 'Create your account'),
    copy('body', 'We\'ll email you a 6-digit code. No password to remember.', 'DRAFT. Under the title. An email address is confirmed by the code in that email, typed in the app.'),
    copy('appleCta', 'Continue with Apple', 'DRAFT.'),
    copy('googleCta', 'Continue with Google', 'DRAFT.'),
    copy('divider', 'or'),
    copy('emailPlaceholder', 'Email'),
    copy('emailCta', 'Continue with email', 'Main button. Creates the account and goes straight to Today.'),
    copy('emailError', 'Enter a valid email address.'),
    copy('signInLink', 'Already have an account? Sign in'),
    copy('failed', 'That didn\'t go through. Check your connection and try again.', 'Under the form: no network, or a failure the app cannot name. Also on Sign In.'),
    copy('rateLimited', 'Too many emails just now. Wait a minute and try again.', 'Under the form when the mail limit is reached. Also on Sign In.'),
    copy('saveFailed', 'You\'re signed in, but your answers didn\'t save. Try again.', 'Signed in, but the profile or the program did not save. The retry sits under it.'),
  ]),

  section('signIn', 'Sign In', G, [
    copy('title', 'Sign in', 'DRAFT.'),
    copy('appleCta', 'Sign in with Apple'),
    copy('googleCta', 'Sign in with Google'),
    copy('emailCta', 'Email me a sign-in link', 'DRAFT. Main button.'),
    copy('codeTitle', 'Check your email'),
    copy(
      'codeBody',
      'We sent a sign-in link and a 6-digit code to {email}. Open the link on this phone, or enter the code here.',
      'DRAFT. The waiting screen. Variable: {email}',
    ),
    copy(
      'codeExisting',
      '{email} already has an account. We sent it a sign-in link and a 6-digit code.',
      'DRAFT. The same screen, reached from Create your account with an email that is taken. Variable: {email}',
    ),
    copy('codeCta', 'Sign in', 'DRAFT. Live once six digits are in.'),
    copy('codeError', 'That code didn\'t match. Check it and try again.', 'DRAFT.'),
    copy('resend', 'Send it again', 'DRAFT.'),
    copy('resent', 'Sent. Check your email.', 'The notice once the mail went again.'),
    copy('noAccount', 'There\'s no account for that email yet.', 'Under the form: a sign-in mail to an address with no account.'),
    copy('expired', 'That link has expired. Enter the code, or send it again.', 'When the link in the mail was spent or too old.'),
    copy('codeLabel', '6-digit code', 'Spoken by the screen reader on the code field.'),
    copy('codePlaceholder', '000000', 'Inside the code field.'),
  ], '"Already have an account? Sign in", from Welcome and from Create your account.'),
]
