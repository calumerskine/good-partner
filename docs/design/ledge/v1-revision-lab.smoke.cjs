// node docs/design/ledge/v1-revision-lab.smoke.cjs
// Runs the lab's scripts against a stub DOM: it catches a runtime error or an "undefined" on screen, and drives the
// live phone through a first day, a swap, Not today, the next morning, the program screen, every preset, the
// paywall stub and action 20. It does not look at anything: layout still needs a browser.
const fs = require('fs'), vm = require('vm'), dir = process.argv[2] ?? __dirname;
const els = {}; const el = (id) => (els[id] ??= { id, innerHTML: '', textContent: '', value: 'A note from the smoke run.' });
let click;
const document = { body: { dataset: { theme: 'light', dir: 'v2', type: 'r1' } }, head: { appendChild: (x) => x }, createElement: () => ({}), getElementById: el, querySelectorAll: () => [], addEventListener: (t, f) => { if (t === 'click') click = f; } };
const ctx = { document, location: { hash: '' }, console, setTimeout: (f) => { ctx.__t = f; return 1; }, clearTimeout: () => {}, Object, Math, Date, JSON, String, Number, Array };
ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['tokens.js', 'parts.js', 'v1-revision-lab-data.js', 'v1-revision-loop.js', 'v1-revision-lab.js']) vm.runInContext(fs.readFileSync(dir + '/' + f, 'utf8'), ctx, { filename: f });
const page = el('page').innerHTML, live = () => el('live').innerHTML;
console.log('page', page.length, 'chars; shots', (page.match(/class="shot"/g) || []).length, '; undefined/NaN in page:', (page.match(/undefined|NaN|\[object/g) || []).length);
const press = (act, arg) => { const a = { dataset: { act, arg }, disabled: false, closest: (sel) => (sel.includes('#live') ? a : null) }; click({ target: { closest: (sel) => (sel === '[data-act]' ? a : null) } }); const bad = (live() + el('panel').innerHTML).match(/undefined|NaN|\[object/g); if (bad) throw new Error(act + ' rendered ' + bad[0]); };
const has = (t) => { if (!live().includes(t)) throw new Error('expected on screen: ' + t); };
has('1</b> of 20 actions'); has('One action a day, 5 days a week');
press('imOnIt'); has('When will you do it?'); press('when', 'now'); has('When should tomorrow'); press('askYes'); has('Would Like to Send'); press('sys', 'allow'); has("You're on it".replace("'", '&#39;').replace('&#39;', "'"));
press('didIt'); has('How do you feel now?'); press('fb', 'lighter'); has('First one, done.'); has('Done for today'); has('One more today');
if (!ctx.__t) throw new Error('soft offer not scheduled'); ctx.__t(); has("That's one. Want the whole program?"); press('close');
press('oneMore'); has('2</b> of 20'); press('imOnIt'); press('when', 'later'); has('Tonight at 9pm'); press('close');
press('swap'); press('reason', 'not_for_us'); press('swapGo'); has('1 swap left in this program.');
press('notToday'); has("That's what days off are for."); has('Back tomorrow'); press('didIt'); press('fbSkip');
press('clockTo', String(Date.UTC(2026, 11, 2, 9, 5))); has('3</b> of 20'); press('program'); has('Your program'); press('tile', 1); has('Why this works'); press('close'); press('back');
for (let i = 0; i < 9; i++) { press('preset', i); press('program'); press('back'); }
press('preset', 6); has('Continue my program'); press('paywall'); has('paywall'); press('buy', 'premium'); has('6</b> of 20');
press('preset', 8); press('didIt'); press('fbSkip'); has('20 of 20. You showed up the whole way.'); has('20 actions in');
console.log('smoke: a full first day, a swap, Not today, the next morning, the program screen, all presets, the paywall stub and action 20 ran clean');
