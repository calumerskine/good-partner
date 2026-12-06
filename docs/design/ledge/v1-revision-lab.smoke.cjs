// node docs/design/ledge/v1-revision-lab.smoke.cjs
// Runs the lab's scripts against a stub DOM: it catches a runtime error or an "undefined" on screen. It walks
// onboarding by hand from Welcome to an Active first action, then again for a thriving, a drifting and a strained
// user, signs in to an existing account, and drives Today through a first day, a swap, Not today, the next morning,
// the program screen, every preset and action 20. Then the paywall: the soft offer, the gate on One more today, away
// and back to Return, a purchase, the sealed letter and action 6; the blocks that wait on a decision; the upgrade;
// and the users who must never meet one. Then the end of a program: action 20 through the moment and the opened letter
// to the next-program screen and a second program's first action; the one-shot holder through Upgrade, by either
// purchase; a lapsed subscriber; the store still loading. Then the Me tab: a new account made with an email, there and
// back from Today in every preset, the three settings and what they change on the lock screen, both ways of signing
// out. Then notifications: two weeks set ahead, thinning out to one last line, and what running them dry looks like; a free user who finishes
// stage 1 and is walked through days 1, 3, 7 and 30 by the clock, what a tap on each opens, the price notice with
// its tick, its date and its switch, and what a purchase or a refusal stops. It does not look at anything: layout
// still needs a browser.
const fs = require('fs'), vm = require('vm'), dir = process.argv[2] ?? __dirname;
const els = {}; const el = (id) => (els[id] ??= { id, innerHTML: '', textContent: '', value: 'A note from the smoke run.', classList: { toggle() {} } });
let click;
const document = { body: { dataset: { theme: 'light', dir: 'v2', type: 'r1' } }, head: { appendChild: (x) => x }, createElement: () => ({}), getElementById: el, querySelector: () => null, querySelectorAll: () => [], addEventListener: (t, f) => { if (t === 'click') click = f; } };
const ctx = { document, location: { hash: '' }, console, setTimeout: (f) => { ctx.__t = f; return 1; }, clearTimeout: () => {}, setInterval: () => 1, clearInterval: () => {}, Object, Math, Date, JSON, String, Number, Array };
ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['tokens.js', 'parts.js', 'v1-revision-lab-data.js', 'v1-revision-loop.js', 'v1-revision-onboarding.js', 'v1-revision-offer.js', 'v1-revision-ending.js', 'v1-revision-me.js', 'v1-revision-notifications.js', 'v1-revision-lab.js']) vm.runInContext(fs.readFileSync(dir + '/' + f, 'utf8'), ctx, { filename: f });
const page = el('page').innerHTML, live = () => el('live').innerHTML;
console.log('page', page.length, 'chars; shots', (page.match(/class="shot"/g) || []).length, '; undefined/NaN in page:', (page.match(/undefined|NaN|\[object/g) || []).length);
const press = (act, arg) => { const a = { dataset: { act, arg }, disabled: false, closest: (sel) => (sel.includes('#live') ? a : null) }; click({ target: { closest: (sel) => (sel === '[data-act]' ? a : null) } }); const bad = (live() + el('panel').innerHTML).match(/undefined|NaN|\[object/g); if (bad) throw new Error(act + ' rendered ' + bad[0]); };
const has = (t) => { if (!live().includes(t)) throw new Error('expected on screen: ' + t); };
const hasNot = (t) => { if (live().includes(t)) throw new Error('not expected on screen: ' + t); };
const type = (id, v) => { el(id).value = v; };
const panel = (t) => { if (!el('panel').innerHTML.includes(t)) throw new Error('expected beside the phone: ' + t); };
const wait = () => { const f = ctx.__t; if (!f) throw new Error('nothing was scheduled'); ctx.__t = null; f(); };
const firstAction = () => { has("Action 1 of 20, today's"); press('imOnIt'); press('when', 'now'); press('askNo'); has("You're on it"); };
const D = vm.runInContext('R1_DATA', ctx), Q = D.onboarding.questions;

// Onboarding by hand: a strained user, living apart, who picks the other program they are offered.
has('Welcome to<br>The Good Partner'); has('Your daily guide to being a better partner'); hasNot(' left</span>');
press('obNext'); has('First, the two of you'); has('15 left'); press('obNext'); has('First, the two of you'); // Continue waits for all three
press('obLiving', 'separated'); press('obRel', 'strained'); press('obNext'); has('First, the two of you');
for (let i = 0; i < 75; i++) press('obStep', 'years:1'); has('value="70"'); for (let i = 0; i < 14; i++) press('obStep', 'months:1'); has('value="11"');
// The same two numbers, typed (feedback round 2): held to the same bounds, and left empty they stay as they were.
has('inputmode="numeric"'); press('obType', 'years|12'); has('value="12"'); press('obType', 'years|99'); has('value="70"'); press('obType', 'years|'); has('value="70"');
press('obType', 'months|40'); has('value="11"'); press('obType', 'months|4'); has('value="4"'); press('obType', 'months|11');
press('obNext'); has('get to know you better'); has('six dimensions and highlight the areas to work on'); has('14 left');
// The intro's six pieces select, Presence first, and one line describes the one picked. It asks nothing.
const about = (id) => D.dimensions.find((d) => d.id === id).description;
has('role="radiogroup"'); has(about('presence')); hasNot(about('curiosity')); press('obDim', 'curiosity'); has(about('curiosity')); hasNot(about('presence')); has('14 left'); press('obNext');
Q.forEach((q, i) => { has(q.title.slice(0, 30).replace(/'/g, "'")); has(`${13 - i} left`); press('obNext'); has(`${13 - i} left`); // no answer, no move
  // One tap moves on (round 3): the pick goes on by itself after 350 ms. Continue inside those 350 ms moves once,
  // and Back inside them cancels the move: the timer that was set finds the step gone and does nothing.
  const v = q.isBlindSpot ? 'initiative' : q.options[i % 2].value, next = i < 12 ? `${12 - i} left` : 'What would a better relationship';
  press('obAnswer', v); has(`${13 - i} left`);
  if (i % 3 === 0) { wait(); has(next); }
  else if (i % 3 === 1) { press('obNext'); has(next); wait(); has(next); }
  else { press('obBack'); const stale = ctx.__t; press('obNext'); has(`${13 - i} left`); stale(); has(`${13 - i} left`); press('obNext'); has(next); } });
has('What would a better relationship look like for you?'); hasNot(' left</span>'); has('Skip');
type('onbtext', '   '); press('obNext'); has('What would a better relationship'); type('onbtext', 'Talking without it turning into a fight.'); press('obNext');
has("Here's what we found".replace("'", '&#39;').replace('&#39;', "'")); has('Start here'); has('aria-busy'); wait(); hasNot('aria-busy');
// Results is about the person (feedback round 2): a strained user's still opens by saying things are hard, and
// nothing on the screen names a program or gives its reason. That is the next screen's, in a card of its own.
has('Things are hard right now'); hasNot('so we start by steadying you'); for (const p of D.programs) hasNot(p.name);
press('obNext'); has('Your program'); has('Complete 5 actions to get through Stage 1, one a day, at your own pace.'); hasNot('No card needed today'); has('class="card-flat reasoncard"'); has('Things are hard right now, so we start by steadying you.'); has('Vulnerable'); hasNot('Built around');
const first = /class="t-display">([^<]+)</.exec(live())[1], other = first === 'Getting through this' ? 'Warmth under pressure' : 'Getting through this';
press('obOthers'); has('Other programs'); has(other); has('progrow dimrow dim-'); press('obPick', D.programs.find((p) => p.name === other).id); has(`class="t-display">${other}<`); has('class="card-flat reasoncard"');
press('obBack'); has('Start here'); hasNot('aria-busy'); press('obNext'); has(other); // back to Results does not ask for the analysis again
press('obNext'); has('Create your account'); type('onbemail', 'sam@'); press('obEmail'); has('Enter a valid email address.');
press('obTaken', 'yes'); type('onbemail', 'sam@example.com'); press('obEmail'); has('already has an account'); type('onbcode', '000000'); press('obCode'); has("didn't match".replace("'", '&#39;').replace('&#39;', "'"));
press('obBack'); has('Create your account'); press('obTaken', 'no'); press('obEmail'); has(other); firstAction();
if (!el('panel').innerHTML.includes('profile <code>separated</code>')) throw new Error('the run did not follow the answers: expected the separated profile');

// The three people of "Answer for me", each from Welcome to an Active first action.
for (const [who, program, profile, reason, analysis] of [['thriving', 'Staying curious', 'canonical', 'Built around Curiosity, where you have the most room to grow.', 'You follow through, and it shows'],
  ['drifting', 'Saying it out loud', 'ldr-drifting', 'Built around Expression, where you have the most room to grow.', 'You are still curious about them'], ['strained', 'Getting through this', 'separated', 'Things are hard right now, so we start by steadying you.', 'Things are hard right now, and your answers say']]) {
  press('preset', 0); has('Welcome to<br>The Good Partner'); press('obPersona', who); has('Start here'); wait(); has(analysis); hasNot(program); hasNot(reason);
  press('obMode', 'slow'); has('aria-busy'); wait(); has('Your strongest area is'); press('obMode', 'ok');
  press('obNext'); has(`class="t-display">${program}<`); has(reason); press('obNext'); press('obWith'); has(program); firstAction();
  if (!el('panel').innerHTML.includes(`profile <code>${profile}</code>`)) throw new Error(`${who}: expected profile ${profile}`);
}
// Signing in from Welcome opens the account that exists.
press('preset', 0); press('obSignIn'); has('Sign in with Apple'); type('onbemail', 'sam@example.com'); press('obSendLink'); has('Check your email'); type('onbcode', '407 112'); press('obCode'); has("Action 4 of 20, today's");

press('preset', 1); has("Action 1 of 20, today's"); hasNot('One action a day, 5 days a week'); hasNot('class="aboveline"'); // round 4: no intro line
press('imOnIt'); has('When will you do it?'); press('when', 'now'); has('When should tomorrow'); press('askYes'); has('Would Like to Send'); press('sys', 'allow'); has("You're on it".replace("'", '&#39;').replace('&#39;', "'"));
press('didIt'); has('How do you feel now?'); press('fb', 'lighter'); has('First one, done.'); has('Done for today'); has('One more today');
const where = () => vm.runInContext('LAB_CONTEXT()', ctx).label, isAt = (t) => { if (where() !== t) throw new Error(`LAB_CONTEXT: expected "${t}", got "${where()}"`); };
// The soft offer rises on its own, once: screen 1 at the action 6 price, with its own way out.
wait(); has("That's one. Want the whole program?"); has('Not now, keep going for free'); has('Early access pricing'); has('<b>$34.99</b> / year'); hasNot('{'); isAt('today · done · action 1 · paywall (soft)');
press('closeOffer'); has('First one, done.');
press('oneMore'); has("Action 2 of 20, today's"); press('imOnIt'); press('when', 'later'); has('Tonight at 9pm');
// Later today's own time, typed on the 24-hour clock: a time that does not exist puts the old one back.
press('later', 'custom'); has('data-typed="typeLater"'); press('typeLater', '2130'); has('value="21:30"'); has('Remind me at 21:30'); press('typeLater', '2575'); has('value="21:30"'); press('step', -15); has('value="21:15"'); press('close');
press('swap'); press('reason', 'not_for_us'); press('swapGo'); has('1 swap left in this program.');
press('notToday'); has("That's what days off are for."); has('Back tomorrow'); press('didIt'); press('fbSkip');
press('clockTo', String(Date.UTC(2026, 11, 2, 9, 5))); has("Action 3 of 20, today's"); press('program'); has('Your program'); press('tile', 1); has('Why this works'); press('close'); press('back');
// The header as the owner drew it (round 2): the stage as the title and its five tiles; no action number, no weekly
// count; tomorrow's card in Done and in no other state; a done tile opens its action, and a note from there returns.
press('preset', 2); has('class="t-today"'); has("Action 2 of 20, today's"); has('Action 1 of 20, done'); hasNot('</b> of 20'); hasNot('this week'); hasNot('class="nextline');
press('tile', 1); isAt('today · waiting · action 2 · sheet action'); press('note', 1); press('saveNote', 1); isAt('today · waiting · action 2 · sheet action'); press('close');
press('imOnIt'); press('when', 'now'); hasNot('class="nextline'); press('didIt');
// Did it plays its beat (round 3): the card stamps with its ring and burst, and the Feedback waits for it.
has('donecard fx-stamp'); has('class="stampwave"'); has('class="r1burst"'); has('r1sheet rise beat full'); has('r1head beat');
press('fbSkip'); hasNot('fx-stamp'); has('class="nextline'); has('Next · tomorrow at <u>9:00</u>'); has("Tomorrow's action arrives at 9:00. Change the time."); has('Action 2 of 20, done'); hasNot('aria-current="step"');
// Done only: nothing is pinned. Round 4: tomorrow's line sits under the score and the note, and the button section
// closes the page. The line opens the morning time.
hasNot('class="foot"'); has('class="r1tail"'); if (live().indexOf('class="nextline') > live().indexOf('class="r1tail"')) throw new Error("Done: tomorrow's line comes before the buttons");
press('time'); has('When should tomorrow'); press('close');
press('note'); press('saveNote', 2); has('notecardlet');
{ const h = live(), at = ['class="scorestrip', 'notecardlet', 'class="nextline', 'class="r1tail"'].map((k) => h.indexOf(k));
  if (at.some((i, n) => i < 0 || (n && i < at[n - 1]))) throw new Error(`Done with a note: expected score, note, line, buttons; got ${at}`); }
press('oneMore'); has("Action 3 of 20, today's"); hasNot('class="nextline'); has('class="foot"');
// The day's second completion plays the short form: the slam and the check, no ring, no burst, the sheet sooner.
press('imOnIt'); press('when', 'now'); press('didIt'); has('donecard fx-stamp short'); hasNot('class="stampwave"'); hasNot('class="r1burst"'); has('r1sheet rise beat short'); press('fbSkip');
press('preset', 2); press('imOnIt'); press('when', 'now'); press('didIt'); press('fbSkip'); press('oneMore'); press('notToday'); has("Action 3 of 20, today's"); hasNot('class="nextline'); // a day off leaves no mark
press('preset', 7); has('Action 5 of 20, done'); hasNot('aria-current="step"'); has('Continue my program'); // locked: the finished stage, five mint tiles
for (let i = 1; i < 16; i++) { press('preset', i); press('program'); press('back'); }

// A free user: the stage moment, the paywall on One more today, away, back the next day to Return, a purchase, the
// letter, action 6.
press('preset', 6); press('didIt'); press('fbSkip'); has('Stage 1, done. 5 actions in.'); has('One more today');
press('oneMore'); has("You've already started becoming a better partner."); has('Keep going.'); has('Early access pricing'); has('Increases to $49.99 after launch. Lock it in now.');
has('Stage 2 of 4 is ready for you'); has('Or just finish this program: $14.99'); has('Stages 2–4 only. One program at a time.'); has('$34.99 / year · Cancel anytime'); has('Restore purchase');
for (const absent of ['See other options', 'Not now, keep going for free', 'class="quote"', "You've already put", 'Your baseline is saved', '7-day', '{']) hasNot(absent);
isAt('today · done · action 5 · paywall (launch)');
press('launch', 'no'); has('Less than a coffee a month.'); has('Most popular'); has('<b>$49.99</b> / year'); hasNot('Early access pricing'); press('launch', 'yes');
press('offerHas', 'quotes'); has('class="quote"'); press('offerHas', 'monthly'); has('See other options'); press('otherOptions'); has('not decided'); press('close'); press('offerHas', 'quotes'); press('offerHas', 'monthly'); hasNot('class="quote"');
press('closeOffer'); has('Stage 1, done.'); press('oneMore'); has('Early access pricing'); has('Keep going.'); press('closeOffer'); // the same day: the same screen
press('clockTo', String(Date.UTC(2026, 11, 6, 9, 5))); has('Continue my program'); hasNot('Not today'); isAt('today · locked · action 6');
press('paywall'); has('You came back.'); has('That says something.'); has('Your program is still here. Stage 2 is waiting.'); has('Your baseline is saved'); has('<b>$34.99</b> / year'); isAt('today · locked · action 6 · paywall (return)');
press('buy', 'premium'); has('What keeps you going?'); has('Only you can see this.'); has('Seal it'); has('Skip'); isAt('today · waiting · action 6 · sealed letter');
type('letterfield', '   '); press('seal'); has('What keeps you going?'); // nothing written, nothing sealed
type('letterfield', 'Because the good days are worth it.'); press('seal'); has('Opens at action 20'); hasNot('Seal it'); isAt('today · waiting · action 6 · sealed letter · sealed');
wait(); has("Action 6 of 20, today's"); has("I'm on it".replace("'", '&#39;').replace('&#39;', "'")); hasNot('Opens at action 20');
if (!el('panel').innerHTML.includes('The sealed letter: sealed')) throw new Error('the letter was not kept');
// Bought on One more today: the letter can be skipped, and the action the tap asked for is dealt.
press('preset', 6); press('didIt'); press('fbSkip'); press('oneMore'); press('buy', 'oneshot'); has('What keeps you going?'); press('skipLetter'); has("Action 6 of 20, today's"); has("I'm on it".replace("'", '&#39;').replace('&#39;', "'"));
// Bought at the soft offer: back on action 1's Done card, and no paywall at action 6.
press('preset', 10); wait(); has("That's one. Want the whole program?"); press('buy', 'premium'); press('skipLetter'); has('First one, done.'); has('One more today');
// The soft offer (round 3, §5). It waits for stillness on action 1's Done card and counts as shown only when it rises:
// leaving Today drops the wait and coming back starts it again; it rises over Today, which stays under it with its
// tab bar, and slides back down onto it. One action into stage 1 its chip does not say stage 2 is ready.
press('preset', 10); panel('it rises after 4 seconds of stillness'); let soft = ctx.__t; press('tab', 'me'); soft(); isAt('me'); panel('has not been shown');
press('tab', 'today'); panel('it rises after 4 seconds of stillness'); wait(); has("That's one. Want the whole program?"); has('class="r1over fx-up"'); has('class="r1dim fx-up"'); has('class="tabbar"'); has('First one, done.');
has('All 4 stages are ready for you'); hasNot('Stage 2 of 4 is ready for you'); panel('has had its one turn'); isAt('today · done · action 1 · paywall (soft)');
press('closeOffer'); has('class="r1over fx-down"'); has('inert'); isAt('today · done · action 1'); press('tile', 1); hasNot('class="r1over'); press('close'); ctx.__t = null; press('tab', 'me'); press('tab', 'today'); if (ctx.__t) throw new Error('the soft offer has had its turn: it must not be set again');
// One more today ends its window for good: the wait that was running finds nothing to do, and action 2's Done sets none.
press('preset', 10); soft = ctx.__t; press('oneMore'); soft(); has("Action 2 of 20, today's"); hasNot("That's one."); press('imOnIt'); press('when', 'now'); ctx.__t = null; press('didIt'); press('fbSkip'); has('Action 2 of 20, done'); if (ctx.__t) throw new Error('action 2 done: no soft offer');
// A lapsed subscriber who comes back another day: Return names the stage that is locked, not always stage 2.
press('preset', 8); press('ent', 'free'); press('paywall'); press('closeOffer'); press('clock', 1440); press('paywall'); has('You came back.'); has('Your program is still here. Stage 3 is waiting.'); press('closeOffer');
// Someone who has paid never meets a paywall they should not: no soft offer after action 1, no gate at action 6.
for (const ent of ['oneshot', 'premium']) {
  press('preset', 1); press('ent', ent); press('imOnIt'); press('when', 'now'); press('askNo'); ctx.__t = null; press('didIt'); press('fbSkip'); if (ctx.__t) throw new Error(`${ent}: a soft offer was scheduled`);
  press('preset', 6); press('ent', ent); press('didIt'); press('fbSkip'); press('oneMore'); has("Action 6 of 20, today's"); hasNot('Continue my program');
}
// The upgrade: a finished program bought on its own. The sum shows only once the store has the credit package.
press('preset', 12); has('Choose your next program'); press('next'); has('You finished. And it showed.'); has('Your next program is ready.'); has('This program, unlocked immediately'); has('Or continue one program at a time: $14.99');
hasNot("You've already put"); hasNot('See other options'); hasNot('Stages 2–4 only'); isAt('today · complete · action 20 · paywall (upgrade)');
press('offerHas', 'upgrade'); has("You've already put $14.99 in. Upgrade to full access for $35 more"); has('<b>$35</b> today'); has('Then $49.99/year from next renewal.'); has('Upgrade for $35 today');
press('buy', 'premium'); hasNot('What keeps you going?'); // asked when the one program was bought: never again
has('Your next program'); has('After Getting through this'); isAt('today · complete · action 20 · next program (strained)'); // the subscription opens the next-program screen
press('closeNext'); has('Choose your next program'); press('next'); hasNot('You finished.'); has('Your next program'); // a subscriber is not sent to a paywall again
press('preset', 7); has('Continue my program'); press('paywall'); has('Keep going.'); press('buy', 'premium'); press('skipLetter'); has("Action 6 of 20, today's");

// The end of a program, for a subscriber who sealed a letter: the moment, the letter, the next program, a second run.
press('preset', 9); press('didIt'); has('class="sheet r1sheet'); press('fbSkip'); has('20 of 20. You showed up the whole way.'); has('20 actions in 20 days');
for (const stage of ['Stabilise', 'Stay open', 'Repair', 'Rebuild']) has(stage); has('class="sp-moved"'); has('Resilience'); has('Continue'); hasNot('Choose your next program'); hasNot('class="tabbar"');
isAt('today · done · action 20 · program moment');
press('endNext'); has('Opens at action 20'); has('Open your letter'); hasNot('Because when it is good'); isAt('today · done · action 20 · sealed letter · back at action 20');
press('openLetter'); has('You wrote this on 6 December'); has('What keeps you going?'); has('Because when it is good between us'); has('Only you can see this.'); isAt('today · done · action 20 · sealed letter · opened');
press('endNext'); has('After Getting through this'); has('Your next program'); has('Your relationship now'); has('Warmth under pressure'); has('Things are hard right now, so we keep the warmth going while you work through it.'); hasNot('so we start by steadying you'); has('Start this program'); // program 7 has its own reason
hasNot('See other programs'); hasNot('Built around'); isAt('today · done · action 20 · next program (strained)'); // strained: one program left, and its reason is the state
panel('What comes next'); panel('12 of 20'); // the repeats are counted for the owner
press('nextRel', 'drifting'); has('where you have the most room to grow.'); has('See other programs'); hasNot('Things are hard right now'); isAt('today · done · action 20 · next program (drifting)');
const recommended = /class="t-subhead">([^<]+)</.exec(live())[1];
press('nextOthers'); has('Other programs'); has('Warmth under pressure'); hasNot('Unlocks after'); isAt('today · done · action 20 · next program (drifting) · sheet others');
has('progrow dimrow dim-'); press('nextPick', 7); has('Warmth under pressure'); has('Built around Resilience.'); press('nextOthers'); has(recommended); press('close');
press('closeNext'); has('Choose your next program'); has('20 actions in 20 days'); has('class="tabbar"'); // Today rests on the finished program
press('next'); has('Your next program'); hasNot('Open your letter'); hasNot('Stabilise'); // the moment and the letter are behind them
press('nextRel', 'drifting'); press('startNext'); has("Action 1 of 20, today's"); hasNot('One action a day, 5 days a week'); has(recommended); hasNot('this week'); press('tab', 'me'); has('<b>7</b> of 5'); press('tab', 'today'); // Sunday: the seven actions since Monday still count, across programs and uncapped
panel('Programs finished before this one: Getting through this (20 days)'); panel('profile <code>drifting</code>'); panel('<b>2</b>swaps left'); isAt('today · waiting · action 1');
press('imOnIt'); press('when', 'now'); has("You're on it"); press('didIt'); press('fbSkip'); has('First one, done.'); press('tab', 'me'); has('<b>8</b> of 5'); press('tab', 'today'); hasNot('What keeps you going?'); ctx.__t = null; // no letter, no soft offer, no ask the second time
// Someone who bought the program on its own and skipped the letter: the moment, then Upgrade, with no letter between.
press('preset', 13); press('didIt'); press('fbSkip'); has('20 of 20. You showed up the whole way.'); has('Expression'); press('endNext'); has('You finished. And it showed.'); hasNot('Opens at action 20');
has('Or continue one program at a time: $14.99'); isAt('today · done · action 20 · paywall (upgrade)');
press('closeOffer'); has('Choose your next program'); press('next'); has('You finished. And it showed.'); // the button reopens the same place
press('buy', 'premium'); hasNot('What keeps you going?'); has('After Saying it out loud'); has('Your next program'); press('startNext'); has("Action 1 of 20, today's"); has("I'm on it"); panel('Programs finished before this one: Saying it out loud');
// The one-shot line buys the recommended program, which starts at once. Its stage 2 is open; nothing else is.
press('preset', 12); press('next'); press('buy', 'oneshot'); hasNot('Your next program'); hasNot('What keeps you going?'); has("Action 1 of 20, today's"); has('Warmth under pressure'); panel('Programs finished before this one: Getting through this');
if (vm.runInContext('LAB_CONTEXT().state.access', ctx) !== 'oneshot') throw new Error('one program bought: expected the one-shot access');
// A subscriber whose subscription has lapsed meets Upgrade, without the sum. While the store is unknown, nothing opens.
press('preset', 12); press('ent', 'free'); press('offerHas', 'upgrade'); press('next'); has('You finished. And it showed.'); hasNot("You've already put");
press('preset', 14); has('Choose your next program'); press('ent', 'loading'); has('aria-disabled="true"'); press('next'); has('Choose your next program'); hasNot('Your next program</h3>');
press('ent', 'premium'); press('next'); has('After Showing up fully'); press('nextOthers'); has('Unlocks after 1 more program'); press('close'); press('closeNext');
press('showEnd', 'moment'); has('Daily anchors'); press('showEnd', 'next'); has('Your relationship now');
press('preset', 15); has("Action 3 of 20, today's");
// What lab-feedback.js records with a note pinned to the live phone: the state in words.
press('preset', 0); isAt('onboarding · welcome'); press('obNext'); isAt('onboarding · setup'); press('obPersona', 'thriving'); isAt('onboarding · results');
press('preset', 1); isAt('today · waiting · action 1'); press('imOnIt'); isAt('today · waiting · action 1 · sheet when'); press('when', 'now'); press('askNo'); isAt('today · active · action 1');
press('preset', 7); isAt('today · locked · action 6'); press('program'); isAt('today · locked · action 6 · program screen'); press('paywall'); isAt('today · locked · action 6 · program screen · paywall (launch)');
// The Me tab (design §13). A new account made with an email: the row to confirm it, nothing gained, the ask not made.
press('preset', 16); isAt('me'); has('Confirm your email to keep your progress safe'); has('Living together · 6 years'); has('Your six dimensions'); hasNot('Where you started'); hasNot('sp-gain'); hasNot('Manage subscription'); hasNot('Take the quiz'); hasNot('streak');
press('meResend'); has('Sent to sam@example.com'); press('meOffers'); has('aria-checked="false"'); // offers rest until notifications are allowed
press('meTurnOn'); has('Would Like to Send'); press('sys', 'allow'); isAt('me'); hasNot('Turn on notifications'); press('meOffers'); has('aria-checked="true"');
press('tab', 'today'); has("Action 1 of 20, today's"); has('data-act="imOnIt"'); // the prompt raised from Me turned no card Active
press('tab', 'me'); press('meSignOut'); isAt('me · sheet signout'); has('only lives on this phone'); press('close'); press('account', 'email'); hasNot('Confirm your email');
press('meSignOut'); has('Your progress stays saved to your account.'); press('meSignOutGo'); has('Welcome to<br>The Good Partner');
// There and back from every preset, whatever the day state. A full screen has no tab bar, so the press does nothing.
for (let i = 1; i < 19; i++) { press('preset', i); press('tab', 'me'); press('tab', 'today'); press('tab', 'me'); }
press('preset', 12); press('next'); has('You finished. And it showed.'); press('tab', 'me'); has('You finished. And it showed.');
// The settings: each changes what is planned, and a new morning time says when it takes over.
press('preset', 2); has("Action 2 of 20, today's"); press('tab', 'me'); isAt('me'); has('<b>1</b>'); has('Actions done'); has('This week'); has('sp-gain'); has('Where you started');
press('tab', 'today'); has("Action 2 of 20, today's"); press('imOnIt'); press('when', 'now'); has('Did it'); press('tab', 'me');
press('meTime', 'evening'); isAt('me · sheet evening'); has('When should we check in the evening?');
press('typeEvening', '2130'); has('value="21:30"'); press('typeEvening', '2575'); has('value="21:30"'); press('typeEvening', '900'); has('value="21:30"'); press('typeEvening', '20'); has('value="20:00"'); // never on the morning time
press('stepEvening', 15); press('stepEvening', 15); press('saveEvening'); has('20:30'); panel('20:30 · Evening');
press('meTime', 'morning'); has('When should tomorrow'); press('typeMorning', '645'); has('value="6:45"'); press('typeMorning', '2030'); has('value="6:45"'); press('typeMorning', '9'); has('value="9:00"'); for (let i = 0; i < 6; i++) press('stepMorning', -15); press('saveMorning'); has('7:30'); has('From tomorrow morning'); panel('at 7:30'); panel('7:30 · Morning');
press('tab', 'today'); has('Did it'); press('tab', 'me'); press('clock', 60); isAt('me'); // the clock moves under the tab
press('notif', 'refused'); has('Notifications are turned off for this app.'); has('aria-disabled="true"'); press('meOpenSettings'); hasNot('Notifications are turned off for this app.');
// A subscriber mid program, and someone in a second program.
press('preset', 17); has('Long distance · 2 years'); has('Manage subscription'); has('You named Presence. Your lowest score is Expression.'); press('meManage'); isAt('me · sheet manage'); press('close');
press('preset', 18); has('Living apart · 11 years'); has('<b>22</b>'); has('sp-gain'); hasNot('Manage subscription</button><div class="r1links"></div>');
if (vm.runInContext('LAB_CONTEXT().state.togetherMonths', ctx) !== 132) throw new Error('the second program: expected the time together to carry over');
// The foot of the Me tab (the final build). The opened letter is kept to read again, and only once it has been opened.
has('data-act="meLetter"'); has('Your letter'); press('meLetter'); isAt('me · sheet letter'); has('What keeps you going?'); has('Because when it is good between us'); has('Only you can see this.'); press('close');
press('preset', 17); hasNot('data-act="meLetter"'); // sealed and not yet opened: no way to read it early
// An address Apple has hidden says how they signed in, in place of a relay nobody recognises.
press('account', 'relay'); has('Signed in with Apple'); hasNot('privaterelay'); press('account', 'apple'); has('sam@icloud.com');
// Deleting the account: beside Sign out, confirmed in a sheet whose main button is the way back. A subscriber is told
// that the store goes on billing; someone who never paid is not.
has('Delete account'); press('meDelete'); isAt('me · sheet delete'); has('Delete your account?'); has('This cannot be undone.'); has('This does not cancel your subscription.'); has('Delete my account'); press('close'); isAt('me');
press('preset', 16); press('meDelete'); hasNot('This does not cancel your subscription.'); press('meDeleteGo'); has('Welcome to<br>The Good Partner');
// The evening check keeps an hour's distance from "I'm on it": said at 19:30 with the check at 20:00, none is sent.
press('preset', 2); press('clockTo', String(Date.UTC(2026, 11, 2, 19, 30))); press('imOnIt'); press('when', 'now'); has('Did it'); if (el('panel').innerHTML.includes('20:00 · Evening')) throw new Error('an evening check half an hour after “I’m on it”');
press('preset', 2); press('clockTo', String(Date.UTC(2026, 11, 2, 18, 30))); press('imOnIt'); press('when', 'now'); panel('Wed 2 Dec 20:00 · Evening');
// Notifications. Two weeks are set ahead: five mornings, four more every other day, then one last line (the Today
// spec's own proposal for a long absence). The clock alone never plans again, a press on the phone does.
const panelNot = (t) => { if (el('panel').innerHTML.includes(t)) throw new Error('not expected beside the phone: ' + t); };
const count = (t) => el('panel').innerHTML.split(t).length - 1;
const UTC = (d, h, mi, mo = 11, y = 2026) => String(Date.UTC(y, mo, d, h, mi));
press('preset', 2); panel('Scheduled · Thu 3 Dec 9:00 · Morning · opens Today'); panel('And 5 more mornings, further apart, then the last line on Thu 17 Dec.');
press('preset', 21); isAt('today · waiting · action 4'); panel('Delivered · Thu 17 Dec 9:00 · Morning'); panel('Delivered · Sat 19 Dec 9:00 · The last line · opens Today'); panel('Your program is still here.'); panel('Nothing left on the device.'); panelNot('Scheduled ·');
press('tapNote', 'stillHere'); isAt('today · waiting · action 4'); panel('Scheduled · Mon 21 Dec 9:00 · Morning'); panelNot('Nothing left on the device.');
// Someone who finishes stage 1 and does not pay: the daily three stop the same day, and four mornings stand in.
press('preset', 19); isAt('today · done · action 5'); panel('The daily three stopped on Sat 5 Dec'); panelNot('· Morning ·'); panel('No price notice: offers are not ticked.');
for (const [day, date] of [['Day 1', 'Sun 6 Dec'], ['Day 3', 'Tue 8 Dec'], ['Day 7', 'Sat 12 Dec'], ['Day 30, the last', 'Mon 4 Jan']]) panel(`Scheduled · ${date} 9:00 · ${day}`);
if (count('Scheduled ·') !== 4) throw new Error('the purchase sequence is four reminders, found ' + count('Scheduled ·'));
// Day 1 arrives where the morning one would have; its tap is a first sight of the paywall, so Launch.
press('clockTo', UTC(6, 9, 5)); panel('Delivered · Sun 6 Dec 9:00 · Day 1 · opens the paywall'); panel('Stage 2 is ready when you are.'); isAt('today · locked · action 6');
press('tapNote', 'day1'); isAt('today · locked · action 6 · paywall (launch)'); press('closeOffer');
// Day 3 opens Return, and the two do not come again.
press('clockTo', UTC(8, 9, 5)); panel('Delivered · Tue 8 Dec 9:00 · Day 3 · opens Return'); panel('Your progress is saved. Nothing resets.'); if (count('Scheduled ·') !== 2) throw new Error('two reminders should be left after day 3');
press('tapNote', 'day3'); isAt('today · locked · action 6 · paywall (return)'); has('You came back.'); press('closeOffer');
// Ticked, on launch pricing, with a date: the price notice, three mornings before the end. Any of the three missing, and it goes.
press('offersTo', 'yes'); panel('No price notice: the store holds no end date'); press('launchEnds', 12); panel('Ends on 20 December.'); panel('Scheduled · Thu 17 Dec 9:00 · Price notice · opens the paywall'); panel('Early access pricing ends on 20 December.');
press('meOffers'); panelNot('Price notice ·'); press('meOffers'); panel('Price notice ·'); press('launch', 'no'); panelNot('Price notice ·'); press('launch', 'yes'); panel('Price notice ·');
// One a day: an end on the 15th would put it on day 7's morning, so it takes the next.
press('launchEnds', 7); panel('Ends on 15 December.'); panel('Scheduled · Sat 12 Dec 9:00 · Day 7'); panel('Scheduled · Sun 13 Dec 9:00 · Price notice'); press('launchEnds', 12);
// Refused: nothing. Allowed again: what is left, not what has gone.
press('notif', 'refused'); panelNot('Scheduled ·'); press('notif', 'allowed'); panel('Scheduled · Sat 12 Dec 9:00 · Day 7'); panelNot('Scheduled · Sun 6 Dec');
// Day 7's tap, then a purchase: the sequence ends for good, the letter is asked, and the mornings are back.
press('clockTo', UTC(12, 9, 5)); press('tapNote', 'day7'); isAt('today · locked · action 6 · paywall (return)'); has('You came back.'); press('buy', 'premium'); has('What keeps you going?'); press('skipLetter');
isAt('today · waiting · action 6'); panelNot('Day 30'); panelNot('Price notice ·'); panel('Scheduled · Sun 13 Dec 9:00 · Morning'); panel('1 of at most 2 delivered for this day.');
// The reminder that brought them back was the day's first: a reminder for action 6 makes two, and a pulled card gets none.
press('imOnIt'); press('when', 'later'); press('later', UTC(12, 18, 30)); has('Reminder at 18:30'); panel('Scheduled · Sat 12 Dec 18:30 · Remind me');
press('clockTo', UTC(12, 18, 35)); panel('2 of at most 2 delivered for this day.'); press('didIt'); press('fbSkip'); press('oneMore'); press('imOnIt'); has("You're on it"); hasNot('Later today');
// Day 30 is the last, for someone who never comes back; after it the device holds nothing.
press('preset', 19); press('clockTo', UTC(4, 9, 5, 0, 2027)); panel('Delivered · Mon 4 Jan 9:00 · Day 30, the last · opens Return'); panel('Still thinking about it?'); panelNot('Scheduled ·');
// With offers ticked from the start, the notice is the fourth of five; and a lapsed subscriber gets none of it.
press('preset', 20); if (count('Scheduled ·') !== 4) throw new Error('four are shown, the fifth is counted'); panel('Scheduled · Thu 17 Dec 9:00 · Price notice') ; panel('And 1 more after these, the last on Mon 4 Jan.');
press('preset', 8); press('ent', 'free'); isAt('today · locked · action 12'); panel('Locked out after having paid once: nothing is sent.'); panelNot('Scheduled ·');
if (!page.includes('id="s-notification-day-30"') || !page.includes('id="s-notification-evening-held-down"') || (page.match(/class="shot lockshot"/g) || []).length !== 10 || !page.includes('id="s-notification-the-last-line"')) throw new Error('the ten lock screens are not all on the page');
if ((page.match(/class="cal-strip"/g) || []).length !== 5) throw new Error('the five strips are not all on the page');
console.log('smoke: onboarding by hand and for three people, sign-in, a full first day, a swap, Not today, the next morning, the program screen, all presets, action 20, and the paywall (soft and how it waits, launch, standard, return, upgrade, the waiting blocks, the sealed letter, the users who never meet one), and the end of a program (the moment, the letter opened, the next program, the upgrade, a second run), and the Me tab (a new account, every preset, the settings, signing out, the kept letter, deleting the account), and notifications (two weeks thinning to one last line and running dry, the purchase sequence by the clock, each tap, the price notice, a purchase, a refusal, a lapsed subscriber) ran clean');
