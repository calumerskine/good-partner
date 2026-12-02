// node docs/design/ledge/v1-revision-lab.smoke.cjs
// Runs the lab's scripts against a stub DOM: it catches a runtime error or an "undefined" on screen. It walks
// onboarding by hand from Welcome to an Active first action, then again for a thriving, a drifting and a strained
// user, signs in to an existing account, and drives Today through a first day, a swap, Not today, the next morning,
// the program screen, every preset, the paywall stub and action 20. It does not look at anything: layout still
// needs a browser.
const fs = require('fs'), vm = require('vm'), dir = process.argv[2] ?? __dirname;
const els = {}; const el = (id) => (els[id] ??= { id, innerHTML: '', textContent: '', value: 'A note from the smoke run.', classList: { toggle() {} } });
let click;
const document = { body: { dataset: { theme: 'light', dir: 'v2', type: 'r1' } }, head: { appendChild: (x) => x }, createElement: () => ({}), getElementById: el, querySelector: () => null, querySelectorAll: () => [], addEventListener: (t, f) => { if (t === 'click') click = f; } };
const ctx = { document, location: { hash: '' }, console, setTimeout: (f) => { ctx.__t = f; return 1; }, clearTimeout: () => {}, setInterval: () => 1, clearInterval: () => {}, Object, Math, Date, JSON, String, Number, Array };
ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['tokens.js', 'parts.js', 'v1-revision-lab-data.js', 'v1-revision-loop.js', 'v1-revision-onboarding.js', 'v1-revision-lab.js']) vm.runInContext(fs.readFileSync(dir + '/' + f, 'utf8'), ctx, { filename: f });
const page = el('page').innerHTML, live = () => el('live').innerHTML;
console.log('page', page.length, 'chars; shots', (page.match(/class="shot"/g) || []).length, '; undefined/NaN in page:', (page.match(/undefined|NaN|\[object/g) || []).length);
const press = (act, arg) => { const a = { dataset: { act, arg }, disabled: false, closest: (sel) => (sel.includes('#live') ? a : null) }; click({ target: { closest: (sel) => (sel === '[data-act]' ? a : null) } }); const bad = (live() + el('panel').innerHTML).match(/undefined|NaN|\[object/g); if (bad) throw new Error(act + ' rendered ' + bad[0]); };
const has = (t) => { if (!live().includes(t)) throw new Error('expected on screen: ' + t); };
const hasNot = (t) => { if (live().includes(t)) throw new Error('not expected on screen: ' + t); };
const type = (id, v) => { el(id).value = v; };
const wait = () => { const f = ctx.__t; if (!f) throw new Error('nothing was scheduled'); ctx.__t = null; f(); };
const firstAction = () => { has('1</b> of 20 actions'); press('imOnIt'); press('when', 'now'); press('askNo'); has("You're on it"); };
const D = vm.runInContext('R1_DATA', ctx), Q = D.onboarding.questions;

// Onboarding by hand: a strained user, living apart, who picks the other program they are offered.
has('Welcome to The Good Partner'); has('Your daily guide to being a better partner'); hasNot(' left</span>');
press('obNext'); has('First, the two of you'); has('15 left'); press('obNext'); has('First, the two of you'); // Continue waits for all three
press('obLiving', 'separated'); press('obRel', 'strained'); press('obNext'); has('First, the two of you');
for (let i = 0; i < 75; i++) press('obStep', 'years:1'); has('<b class="t-display">70</b>'); for (let i = 0; i < 14; i++) press('obStep', 'months:1'); has('<b class="t-display">11</b>');
press('obNext'); has('get to know you better'); has('14 left'); press('obNext');
Q.forEach((q, i) => { has(q.title.slice(0, 30).replace(/'/g, "'")); has(`${13 - i} left`); press('obNext'); has(`${13 - i} left`); // no answer, no move
  press('obAnswer', q.isBlindSpot ? 'initiative' : q.options[i % 2].value); press('obNext'); });
has('What would a better relationship look like for you?'); hasNot(' left</span>'); has('Skip');
type('onbtext', '   '); press('obNext'); has('What would a better relationship'); type('onbtext', 'Talking without it turning into a fight.'); press('obNext');
has("Here's what we found".replace("'", '&#39;').replace('&#39;', "'")); has('Start here'); has('aria-busy'); wait(); has('Things are hard right now, so we start by steadying you.'); hasNot('aria-busy');
press('obNext'); has('Your program'); has('Stage 1 is free: your first 5 actions.'); has('Things are hard right now'); has('Vulnerable'); hasNot('Built around');
const first = /class="t-display">([^<]+)</.exec(live())[1], other = first === 'Getting through this' ? 'Warmth under pressure' : 'Getting through this';
press('obOthers'); has('Other programs'); has(other); press('obPick', D.programs.find((p) => p.name === other).id); has(`class="t-display">${other}<`);
press('obBack'); has('Start here'); hasNot('aria-busy'); press('obNext'); has(other); // back to Results does not ask for the analysis again
press('obNext'); has('Create your account'); type('onbemail', 'sam@'); press('obEmail'); has('Enter a valid email address.');
press('obTaken', 'yes'); type('onbemail', 'sam@example.com'); press('obEmail'); has('already has an account'); type('onbcode', '000000'); press('obCode'); has("didn't match".replace("'", '&#39;').replace('&#39;', "'"));
press('obBack'); has('Create your account'); press('obTaken', 'no'); press('obEmail'); has(other); firstAction();
if (!el('panel').innerHTML.includes('profile <code>separated</code>')) throw new Error('the run did not follow the answers: expected the separated profile');

// The three people of "Answer for me", each from Welcome to an Active first action.
for (const [who, program, profile, reason] of [['thriving', 'Staying curious', 'canonical', 'Built around Curiosity, where you have the most room to grow.'],
  ['drifting', 'Saying it out loud', 'ldr-drifting', 'Built around Expression, where you have the most room to grow.'], ['strained', 'Getting through this', 'separated', 'Things are hard right now, so we start by steadying you.']]) {
  press('preset', 0); has('Welcome to The Good Partner'); press('obPersona', who); has('Start here'); wait(); has(program);
  press('obMode', 'slow'); has('aria-busy'); wait(); has('Your strongest area is'); press('obMode', 'ok');
  press('obNext'); has(`class="t-display">${program}<`); has(reason); press('obNext'); press('obWith'); has(program); firstAction();
  if (!el('panel').innerHTML.includes(`profile <code>${profile}</code>`)) throw new Error(`${who}: expected profile ${profile}`);
}
// Signing in from Welcome opens the account that exists.
press('preset', 0); press('obSignIn'); has('Sign in with Apple'); type('onbemail', 'sam@example.com'); press('obSendLink'); has('Check your email'); type('onbcode', '407 112'); press('obCode'); has('4</b> of 20');

press('preset', 1); has('1</b> of 20 actions'); has('One action a day, 5 days a week');
press('imOnIt'); has('When will you do it?'); press('when', 'now'); has('When should tomorrow'); press('askYes'); has('Would Like to Send'); press('sys', 'allow'); has("You're on it".replace("'", '&#39;').replace('&#39;', "'"));
press('didIt'); has('How do you feel now?'); press('fb', 'lighter'); has('First one, done.'); has('Done for today'); has('One more today');
if (!ctx.__t) throw new Error('soft offer not scheduled'); ctx.__t(); has("That's one. Want the whole program?"); press('close');
press('oneMore'); has('2</b> of 20'); press('imOnIt'); press('when', 'later'); has('Tonight at 9pm'); press('close');
press('swap'); press('reason', 'not_for_us'); press('swapGo'); has('1 swap left in this program.');
press('notToday'); has("That's what days off are for."); has('Back tomorrow'); press('didIt'); press('fbSkip');
press('clockTo', String(Date.UTC(2026, 11, 2, 9, 5))); has('3</b> of 20'); press('program'); has('Your program'); press('tile', 1); has('Why this works'); press('close'); press('back');
for (let i = 1; i < 10; i++) { press('preset', i); press('program'); press('back'); }
press('preset', 7); has('Continue my program'); press('paywall'); has('paywall'); press('buy', 'premium'); has('6</b> of 20');
press('preset', 9); press('didIt'); press('fbSkip'); has('20 of 20. You showed up the whole way.'); has('20 actions in');
// What lab-feedback.js records with a note pinned to the live phone: the state in words.
const where = () => vm.runInContext('LAB_CONTEXT()', ctx).label, isAt = (t) => { if (where() !== t) throw new Error(`LAB_CONTEXT: expected "${t}", got "${where()}"`); };
press('preset', 0); isAt('onboarding · welcome'); press('obNext'); isAt('onboarding · setup'); press('obPersona', 'thriving'); isAt('onboarding · results');
press('preset', 1); isAt('today · waiting · action 1'); press('imOnIt'); isAt('today · waiting · action 1 · sheet when'); press('when', 'now'); press('askNo'); isAt('today · active · action 1');
press('preset', 7); isAt('today · locked · action 6'); press('program'); isAt('today · locked · action 6 · program screen'); press('paywall'); isAt('today · locked · action 6 · program screen · sheet paywall (launch)');
console.log('smoke: onboarding by hand and for three people, sign-in, a full first day, a swap, Not today, the next morning, the program screen, all presets, the paywall stub and action 20 ran clean');
