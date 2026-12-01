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
  ]),
  section('identity', 'Identity Line', G, [
    copy('monthsTogether', '{n} months', 'Under a year. Variable: {n}'),
    copy('monthTogether', '{n} month', 'Exactly one month.'),
    copy('confirmEmail', 'Confirm your email to keep your progress safe', 'A quiet row while the account is unconfirmed.'),
    copy('signOutUnconfirmed', 'This account only lives on this phone until you confirm your email. Sign out and it is gone.', 'DRAFT. The warning before an unconfirmed account signs out.'),
  ]),
  section('settings', 'Settings', G, [
    copy('morningTime', 'Morning time', 'DRAFT. When the next action opens, and the morning notification.'),
    copy('eveningTime', 'Evening time', 'DRAFT. The evening check, only on a day you started something.'),
    copy('offers', 'Tell me about offers', 'The switch that mirrors the tick at the notification ask.'),
  ]),
]
