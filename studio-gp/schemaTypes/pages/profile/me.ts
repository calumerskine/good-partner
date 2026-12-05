import {defineField} from 'sanity'
import {copy, section} from '../../shared/copy'

/** The v1 revision's Me tab (design §13): scores read as progress, the weekly count replaces the
 *  streak, one reminder becomes three settings. Lines marked DRAFT have no source line yet. */
const G = 'me'

export const profileMeGroup = {name: G, title: 'v1: Me Tab'}

export const profileMeFields = [
  section('progress', 'Scores And Stats', G, [
    copy('gain', '+{n}', 'Beside a score that has grown since the start, in green. Hidden at zero. Variable: {n}'),
    copy('statThisWeekLabel', 'This week', 'The stat tile that replaces Day streak.'),
    copy('statThisWeekValue', '{n} of {target}', 'Variables: {n}, {target}'),
    copy('baselineLegend', 'Where you started', 'DRAFT. Legend for the ghost outline on the spider graph.'),
    copy('insightLine', '{dimension} {band}.', 'DRAFT. How Strongest and Where to grow read: the dimension, then the line of its score band (Config, Dimensions). Variables: {dimension}, {band}'),
    copy('chartValueGainA11y', '{name} {score} out of 100, up {n}', 'One value in the chart\'s spoken line (From The 26 November Build, chartA11y), when it has grown since the start. Variables: {name}, {score}, {n}'),
  ]),
  section('identity', 'Identity Line', G, [
    copy('monthsTogether', '{n} months', 'Under a year. Variable: {n}'),
    copy('monthTogether', '{n} month', 'Exactly one month.'),
    copy('confirmEmail', 'Confirm your email to keep your progress safe', 'A quiet row while the account is unconfirmed.'),
    copy('confirmResend', 'Send the link again', 'DRAFT. On that row, for a user who lost the first email.'),
    copy('confirmSent', 'Sent to {email}', 'DRAFT. The line that answers it. Variable: {email}'),
    copy('signOutTitle', 'Sign out?', "The build's line. Title of the sheet before signing out."),
    copy('signOutBody', 'Your progress stays saved to your account.', "The build's line. Under the title, for a confirmed account."),
    copy('signOutUnconfirmed', 'This account only lives on this phone until you confirm your email. Sign out and it is gone.', 'DRAFT. The warning before an unconfirmed account signs out.'),
    copy('identityLine', '{living} · {together}', 'Under the name: where they live and the time together, joined. Variables: {living}, {together}'),
    copy('resendFailed', 'Couldn\'t send the link. Try again.', 'Under the confirm row when sending the link again failed.'),
    copy('signOutFailed', 'Couldn\'t sign out. Try again.', 'The notice in the sign-out sheet when signing out failed.'),
  ]),
  section('settings', 'Settings', G, [
    copy('title', 'Notifications', 'DRAFT. Heads the three settings.'),
    copy('morningTime', 'Morning time', 'DRAFT. When the next action opens, and the morning notification.'),
    copy('morningSub', 'When your next action opens', 'DRAFT. Under Morning time.'),
    copy('morningFromTomorrow', 'From tomorrow morning', 'DRAFT. Under Morning time on the day it was changed: a new time never moves a day already started.'),
    copy('eveningTime', 'Evening time', 'DRAFT. The evening check, only on a day you started something.'),
    copy('eveningSub', 'Only on a day you started something', 'DRAFT. Under Evening time.'),
    copy('eveningTitle', 'When should we check in the evening?', 'DRAFT. Title of the sheet that sets the evening time.'),
    copy('offers', 'Tell me about offers', 'The switch that mirrors the tick at the notification ask.'),
    copy('turnOn', 'Turn on notifications', 'DRAFT. Under the settings while the user has not been asked, or said Not now twice. Raises the system prompt.'),
    copy('saveFailed', 'Couldn\'t save the time. Try again.', 'The notice in the time sheet when the new time did not save.'),
  ]),
  section('account', 'Account', G, [
    copy('signedInWith', 'Signed in with {provider}', 'DRAFT. Heads the card in place of the address when Apple hides the email behind a relay address. Variable: {provider}'),
    copy('letterLabel', 'Your letter', 'DRAFT. A row under the three lines, once the sealed letter has been opened at action 20. It opens the letter to read again.'),
    copy('deleteLink', 'Delete account', 'DRAFT. A quiet link under Sign out. Both stores require a way to delete the account from inside the app.'),
    copy('deleteTitle', 'Delete your account?', 'DRAFT. Title of the sheet that confirms it.'),
    copy('deleteBody', 'Your account, your answers, your scores, your notes and your letter are erased for good. This cannot be undone.', 'DRAFT. Under the title: what is erased.'),
    copy('deleteSubscription', 'This does not cancel your subscription. Cancel it in your App Store or Google Play account first.', 'DRAFT. Shown under it to a subscriber only: the store keeps billing a deleted account.'),
    copy('deleteCta', 'Delete my account', 'DRAFT. The quiet, red way on. Cancel is the main button.'),
    copy('deleteFailed', 'Couldn\'t delete your account. Try again.', 'The notice in the delete sheet when deleting failed.'),
    copy('providerApple', 'Apple', 'The {provider} in Signed in with, when Apple hides the address.'),
    copy('providerGoogle', 'Google', 'The {provider} in Signed in with, for a Google account with no address.'),
  ], 'The foot of the Me tab: how the account is named, the opened letter, and deleting the account.'),
  section('kept', 'From The 26 November Build', G, [
    defineField({
      name: 'living',
      type: 'object',
      description: 'How the identity line names where they live. Labels only: the values are the profile\'s.',
      fields: [copy('cohabitants', 'Living together'), copy('separated', 'Living apart'), copy('ldr', 'Long distance')],
    }),
    copy('yearsTogether', '{n} years', 'Variable: {n}'),
    copy('yearTogether', '{n} year', 'Exactly one year.'),
    copy('blindSpotDiffer', 'You named {picked}. Your lowest score is {lowest}.', 'Variables: {picked}, {lowest}'),
    copy('blindSpotMatch', 'You named {picked}, and it\'s your lowest score too.', 'Variable: {picked}'),
    copy('chartTitle', 'Your six dimensions'),
    copy('pro', 'Pro', 'Beside the name while the subscription is active.'),
    copy('statActions', 'Actions done'),
    copy('statFocus', 'Focus'),
    copy('empty', '–', 'An empty stat. A placeholder, not a sentence.'),
    copy('strongest', 'Strongest'),
    copy('grow', 'Where to grow'),
    copy('blindSpot', 'Your blind spot'),
    copy('manage', 'Manage subscription'),
    copy('signOut', 'Sign out'),
    copy('cancel', 'Cancel', 'Closes the sign-out sheet.'),
    copy('chartA11y', 'Your six dimensions: {values}', 'What a screen reader says for the chart. Variable: {values}'),
    copy('chartValueA11y', '{name} {score} out of 100', 'One value in that line. Variables: {name}, {score}'),
    copy('notificationsOff', 'Notifications are turned off for this app.', 'Under the settings when the system has refused notifications.'),
    copy('openSettings', 'Open settings', 'Opens the system settings.'),
    copy('noScores', 'Your six dimensions', 'Heads the tab before any score exists.'),
  ], 'Lines of the 26 November build that the Me tab keeps as they were.'),
]
