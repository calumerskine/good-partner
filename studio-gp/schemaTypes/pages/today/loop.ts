import {defineField} from 'sanity'
import {choices, clock, copy, lines, section} from '../../shared/copy'

/** The v1 revision's Today: the copy banks of docs/product/specs/today-spec.md and FB 14, as fields.
 *  Every initial value is the owner's wording. Lines marked DRAFT have no source line yet and are
 *  listed for the owner in docs/superpowers/specs/2026-12-01-v1-revision-traceability.md. */
const G = 'loop'

export const todayLoopGroup = {name: G, title: 'v1: Daily Loop'}

export const todayLoopFields = [
  section('position', 'Where You Are', G, [
    copy('actionNumber', '{n} of {total}', 'Under the title of a done action\'s sheet. Today shows no action number (lab feedback round 2). Variables: {n}, {total}'),
    defineField({
      name: 'weeklyTarget',
      type: 'number',
      initialValue: 5,
      description: 'The "5" in the Me tab\'s "3 of 5" this week. A target, never a limit.',
      validation: (rule) => rule.required().integer().min(1).max(7),
    }),
    copy('carriedOver', 'Still here when you\'re ready.', 'Above a card that came back from an earlier day.'),
    copy('pillHint', 'Opens your program', 'Spoken by the screen reader after Today\'s program pill.'),
    copy('tileDone', 'Action {n} of {total}, done', 'A done tile of the 20, spoken: Today\'s head and the program screen. Variables: {n}, {total}'),
    copy('tileCurrent', 'Action {n} of {total}, today\'s', 'The current tile, spoken, in the same places. Variables: {n}, {total}'),
    copy('tileLater', 'Action {n} of {total}', 'A later tile, spoken, in the same places. Variables: {n}, {total}'),
  ]),

  section('moments', 'Moment, On The Meta Row', G, [
    copy('solo', 'On your own'),
    copy('presence', 'Together'),
    copy('conversation', 'Together', 'A conversation needs the partner around, which is what the user plans by.'),
    copy('all', 'On your own or together', 'DRAFT. Actions that work either way.'),
  ], 'After the minutes: "5 min · On your own". It stays on tomorrow\'s card, because it helps the user plan.'),

  section('states', 'Day States', G, [
    copy('imOnIt', 'I\'m on it', 'Main button, Waiting.'),
    copy('didIt', 'Did it', 'Main button, Active.'),
    copy('notToday', 'Not today'),
    copy('remindMe', 'Remind me'),
    copy('didItAfterAll', 'I did it after all', 'On a Closed card.'),
    copy('oneMoreToday', 'One more today', 'Main button, Done. Once a day, never before a vulnerable action.'),
    copy('activeBadge', 'You\'re on it'),
    copy('reminderSet', 'Reminder at {time}', 'DRAFT. On an Active card with a reminder. Variable: {time}'),
    copy('closed', 'Back tomorrow. It\'ll be here in the morning.', 'On a Closed card.'),
    copy('doneStatus', 'Done for today'),
    copy('firstNotToday', 'That\'s what days off are for.', 'Toast, the first Not today ever.'),
    copy('notificationsOff', 'Notifications are off, so no reminder later. Your action stays here.', 'After Later today with notifications refused.'),
    copy('scoreA11y', '{dimension}, {from} to {to}', 'Spoken by the screen reader for the score strip on the Done card. Variables: {dimension}, {from}, {to}'),
    copy('chartA11y', 'Your scores now, with where this program started', 'Spoken by the screen reader for the chart of the stage moment and of the rest state after action 20.'),
  ]),

  section('whenSheet', '"I\'m on it" Sheet', G, [
    copy('title', 'When will you do it?'),
    copy('now', 'Now'),
    copy('laterToday', 'Later today'),
    copy('inTwoHours', 'In 2 hours'),
    copy('thisEvening', 'This evening'),
    clock('thisEveningTime', '18:30', 'When "This evening" reminds.'),
    copy('tonight', 'Tonight at 9pm'),
    clock('tonightTime', '21:00', 'When "Tonight" reminds. Keep it in step with the label above.'),
    copy('custom', 'Custom'),
    copy('customTomorrow', 'Tomorrow, before your next action opens', 'On the Custom page when the time held falls after midnight.'),
  ]),

  section('swap', 'Swaps', G, [
    copy('link', 'Swap this one ({n} left)', 'Text link under the main button. Variable: {n}. Hidden at 0 and on a swapped card.'),
    defineField({
      name: 'perProgram',
      type: 'number',
      initialValue: 2,
      description: 'Swaps allowed in one program run.',
      validation: (rule) => rule.required().integer().min(0).max(5),
    }),
    copy('title', 'Swap this one?'),
    choices('reasons', [
      ['not_for_us', 'Not for us'],
      ['too_much', 'Too much right now'],
      ['already_do', 'Already do this'],
    ], 'Optional reason chips. Logged with the swap.'),
    copy('cta', 'Swap it'),
    copy('leftOne', '1 swap left in this program.', 'Toast after the first swap.'),
    copy('leftNone', 'That was your last swap in this program.', 'DRAFT. Toast after the last swap.'),
  ]),

  section('feedback', 'The Feedback', G, [
    copy('reactionQuestion', 'How did they react?', 'For actions whose Feedback type is reaction.'),
    choices('reactionOptions', [
      ['noticed', 'They noticed'],
      ['smiled', 'They smiled'],
      ['talked', 'We talked'],
      ['nothing_yet', 'Nothing yet'],
    ]),
    copy('feelingQuestion', 'How do you feel now?', 'For actions whose Feedback type is feeling.'),
    choices('feelingOptions', [
      ['lighter', 'Lighter'],
      ['clearer', 'Clearer'],
      ['not_sure', 'Not sure yet'],
    ]),
    copy('skip', 'Skip', 'DRAFT. The Feedback is skippable; the spec names no label.'),
    copy('editNote', 'Edit', 'DRAFT. On a saved note: the Done card and a done action\'s sheet.'),
    copy('noAnswer', 'No answer', 'DRAFT. On a done action\'s sheet when the Feedback was skipped.'),
    copy('addNote', 'Add a note', 'In the Feedback sheet and on the Done card.'),
    copy('notePromptReaction', 'What did they say or do?', 'Inside the note field, reaction actions.'),
    copy('notePromptFeeling', 'What\'s going through your mind?', 'Inside the note field, feeling actions.'),
    copy('notePrivacy', 'Only you can see this.', 'Under the note field.'),
    copy('yourNote', 'Your note', 'The note\'s label on a done card.'),
    copy('noteSave', 'Save', 'DRAFT.'),
    copy('noteSaveFailed', 'Couldn\'t save your note. Try again.', 'The notice in a done action\'s sheet when the note did not save.'),
    defineField({
      name: 'noteLimit',
      type: 'number',
      initialValue: 500,
      description: 'Characters allowed in a note.',
      validation: (rule) => rule.required().integer().min(140).max(2000),
    }),
  ]),

  section('celebrationLines', 'Celebration Lines', G, [
    lines('everyDay', [
      'You showed up today.',
      'Done. One small thing, chosen on purpose.',
      'Today, you tended to it.',
      'Small, real, done.',
      'That\'s how drift gets undone.',
    ], 'Any action. Mixed with the pool that matches the action\'s Feedback type.'),
    lines('reaction', [
      'You turned toward them today.',
      'That\'s the kind of thing they remember.',
      'They may not say it. They\'ll feel it.',
    ], 'Feedback type: reaction.'),
    lines('feeling', [
      'You did the work nobody sees.',
      'Quiet work. It still counts.',
      'That one was for both of you.',
    ], 'Feedback type: feeling.'),
    lines('vulnerable', ['That took courage.', 'Not the easy one. You did it anyway.'], 'Intensity: vulnerable.'),
    lines('firstAction', ['First one, done. The hardest one is behind you.'], 'Action 1 of a program.'),
    lines('stageEnd', ['Stage {n}, done. {5n} actions in.'], 'Actions 5, 10 and 15. Variables: {n}, {5n}'),
    lines('programEnd', ['20 of 20. You showed up the whole way.'], 'Action 20.'),
    lines('backAfterGap', ['Welcome back. Coming back is the habit.'], 'The first Did it after a closed day.'),
    defineField({
      name: 'noRepeatWithin',
      type: 'number',
      initialValue: 5,
      description: 'A line is not shown again while it is among this many most recent lines.',
      validation: (rule) => rule.required().integer().min(0).max(10),
    }),
    copy('programEndStats', '{n} actions in {days} days', 'Under the program-end line. The only place days are counted.'),
  ]),

  section('nextCard', 'Tomorrow\'s Line', G, [
    copy('label', 'Next · tomorrow at {time}', 'Variable: {time}. One plain line on the page, in Done only. Pressing it opens the morning-time picker.'),
    copy('a11y', 'Tomorrow\'s action arrives at {time}. Change the time.', 'DRAFT. What a screen reader says for that line. Variable: {time}'),
  ], 'The one line under Done (lab feedback round 3). It never names the action, the stage or who it is done with.'),

  section('locked', 'Locked Stage', G, [
    copy('cta', 'Continue my program', 'Main button on the locked card, and on locked stages of the program screen.'),
    copy('nextProgramCta', 'Choose your next program', 'Today, resting on a finished program.'),
  ]),

  section('programEnd', 'The End Of A Program', G, [
    copy('continueCta', 'Continue', 'DRAFT. The one button on the program moment, and under the opened letter. It goes on to the letter, then to the next program.'),
    copy('openLetterCta', 'Open your letter', 'DRAFT. Under the envelope when it comes back at action 20. The build said "Open your note"; a note is now the private text on an action.'),
    copy('letterDate', 'You wrote this on {date}', 'Above the opened letter. Variable: {date}, the day it was sealed. The build\'s line, kept.'),
    copy('continueError', 'Couldn\'t save that. Try again.', 'The notice on the program moment and under the opened letter when Continue did not save.'),
    copy('stagesDoneA11y', '{count} stages done: {names}', 'Spoken by the screen reader for the program moment\'s four ticked stages, as one. Variables: {count}, {names}'),
    copy('graphA11y', '{dimension} went from {from} to {to}', 'Spoken by the screen reader for the program moment\'s graph. Variables: {dimension}, {from}, {to}'),
  ], 'After action 20: the program moment, the sealed letter opened, then the next program. The two lines of the moment itself are in Celebration Lines; the next-program screen keeps its own copy under Progress.'),

  section('programScreen', 'Program Screen', G, [
    copy('eyebrow', 'Your program', 'An eyebrow only, never a title.'),
    copy('meta', '{stages} stages · {actions} actions · 5 a week, days off whenever you need them', 'Onboarding form, under the reason.'),
    copy('freeBlock', 'Complete 5 actions to get through Stage 1, one a day, at your own pace.', 'Pinned with Start this program. The owner\'s line (lab feedback round 4); it also carries the rhythm the first Today no longer explains.'),
    copy('startCta', 'Start this program'),
    copy('otherProgramsCta', 'See other programs'),
    copy('scoreReason', 'Built around {dimension}, where you have the most room to grow.', 'The one reason for a thriving or drifting user. A strained user reads the program\'s own reason.'),
    copy('otherReason', 'Built around {dimension}.', 'DRAFT. The reason on a program that is not the recommended one, where "the most room to grow" would not be true.'),
    copy('otherProgramsTitle', 'Other programs', 'DRAFT. The title of the list behind "See other programs".'),
    copy('feedbackLabel', 'The Feedback', 'DRAFT. Label on a done action\'s sheet, above the answer given.'),
    copy('whyLabel', 'Why this works'),
    copy('backA11y', 'Back to Today', 'The live program screen\'s back icon, spoken only.'),
    copy('stageLocked', 'Locked', 'Spoken by the screen reader before a locked stage\'s title.'),
    copy('doneActionSub', '{number} · {stage}', 'Under the title of a done action\'s sheet. Variables: {number}, {stage}'),
    copy('whyLine', '{label} · {dimension}', 'In a done action\'s sheet: Why this works with the dimension. Variables: {label}, {dimension}'),
  ]),

  section('notifications', 'Notifications', G, [
    copy('morning', 'Your next 5 minutes are ready.', 'Never names the action, the program, the stage or the partner.'),
    copy('reminder', 'Here\'s the nudge you asked for.'),
    copy('evening', 'Did you get to it?'),
    copy('stillHere', 'Your program is still here.', 'DRAFT, from the Today spec\'s own proposal. The last line sent to someone who has not opened the app for two weeks. After it, nothing.'),
    copy('eveningDidIt', 'Did it', 'Notification action.'),
    copy('eveningNotToday', 'Not today', 'Notification action.'),
    clock('morningDefault', '09:00', 'When a day starts, until the user picks their own.'),
    clock('eveningDefault', '20:00'),
    copy('askTitle', 'When should tomorrow\'s action arrive?', 'The sheet at the first "I\'m on it".'),
    copy('askOffers', 'Also tell me about offers', 'Unticked by default (App Store guideline 4.5.4).'),
    copy('askCta', 'Remind me at {time}', 'Variable: {time}'),
    copy('askNotNow', 'Not now'),
    copy('permissionLine', 'We\'ll nudge you at that time, and in the evening only if you started something.', 'Frames the system prompt.'),
    copy('channelName', 'Reminders', 'Android only: the name of the app\'s one notification channel, in the system\'s settings.'),
  ]),

  section('card', 'Card Back', G, [
    copy('flipHint', 'Why this works', 'On the card\'s front; also heads its back.'),
    copy('backHint', 'Back to the action', 'On the back, to turn the card over again.'),
    copy('sourcesMore', '+{n}', 'Added after the first source when there are more. Variable: {n}'),
    copy('backHead', '{hint} · {dimension}', 'The first line of the card\'s back: the flip hint above and the dimension\'s name. Variables: {hint}, {dimension}'),
    copy('frontA11y', '{title}. Tap for why this works.', 'Spoken by the screen reader for the card\'s front. Variable: {title}, the action\'s'),
    copy('backA11y', 'Why this works. Tap to flip back.', 'Spoken by the screen reader for the card\'s back.'),
  ], 'The 26 November build\'s card lines that the v1 card keeps, and the card\'s spoken lines.'),

  section('nextProgram', 'Next Program Screen', G, [
    copy('title', 'Your next program'),
    copy('overline', 'After {program}', 'Above the title. Variable: {program}, the finished program.'),
    copy('stateLabel', 'Your relationship now', 'Over the three-way control for how things are between them now.'),
    copy('chooseCta', 'Start this program', 'The best match\'s button.'),
    copy('lockedLabelOne', 'Unlocks after 1 more program', 'A locked program with 1 more program to finish. A whole string, not a plural template.'),
    copy('lockedLabelOther', 'Unlocks after {count} more programs', 'A locked program with 2 or more to finish. Variable: {count}'),
    copy('startError', 'Couldn\'t start {program}. Try again.', 'Under the card when starting fails. Variable: {program}'),
    copy('backA11y', 'Back to Today', 'The back icon\'s label, spoken only.'),
    defineField({
      name: 'emptyState',
      title: 'Nothing Available',
      description: 'When every program that fits that answer is done. The state control above already shows the way to other programs.',
      type: 'object',
      fields: [copy('heading', 'Every program that fits is done'), copy('cta', 'Back to Today')],
    }),
  ], 'The screen "Choose your next program" opens, once a program is finished.'),

  section('status', 'Empty And Failed States', G, [
    copy('noProgramTitle', 'No program yet', 'Today with no program to run.'),
    copy('noProgramCta', 'Finish the quiz', 'Its button, back to the first question.'),
    copy('noProgramBody', 'Your program starts once the quiz is done.', 'Under the no-program title on Today, where the state has no button.'),
    copy('saveFailed', 'Couldn\'t save today. Try again.', 'Above the button when saving Did it fails. The button retries.'),
  ]),
]
