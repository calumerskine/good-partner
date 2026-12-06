// The owner's content files, parsed into the shape the CMS stores. Pure: text in, data out, so
// `revision-sources.check.mjs` can run it offline and `import-revision.ts` can trust what it gets.
//
// Sources (docs/product/content): the action library v4 CSV, the swaps CSV (every program x profile
// x slot, already resolved: action, backup, alternate) and the stage header rows of the sequences doc.
// Vocabulary is translated here and nowhere else (data-model §2.1).

/** RFC 4180: quoted fields, doubled quotes, commas and newlines inside quotes. */
export function parseCsv(text) {
  const rows = []
  let row = [], field = '', quoted = false
  const src = text.replace(/^﻿/, '')
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++
      row.push(field); field = ''
      if (row.some((f) => f !== '')) rows.push(row)
      row = []
    } else field += c
  }
  row.push(field)
  if (row.some((f) => f !== '')) rows.push(row)
  const [head, ...body] = rows
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])))
}

export const DIMENSIONS = ['presence', 'expression', 'initiative', 'resilience', 'curiosity', 'reliability']
/** `config.dimensions` in the design's order (`DIMENSIONS`, the lab's `DIMS`): the app draws the spider in the
 *  config's order and breaks Strongest / Where to grow ties by it. A move of the members as they are (`_key` and every
 *  field kept); an id outside the six keeps its relative place after them. Idempotent. */
export function orderDimensions(dims) {
  const rank = (d) => {
    const i = DIMENSIONS.indexOf(d?.id?.current)
    return i < 0 ? DIMENSIONS.length : i
  }
  return dims.map((d, i) => [d, i]).sort(([a, i], [b, j]) => rank(a) - rank(b) || i - j).map(([d]) => d)
}
export const PROFILES = ['canonical', 'ldr', 'drifting', 'ldr-drifting', 'separated', 'separated-drifting']
/** New title -> the title the CMS holds today. The actionId does not change (data-model §2.1). */
export const RENAMES = {
  'Plan the Weekend Early': 'Weekend Plan by Wednesday',
  'Plan the Next Visit Now': 'Plan the Next Visit Before This One Ends',
}

const LIVING = {all: 'all', cohabitants: 'cohabitants', separated: 'separated', ldr: 'ldr'}
const STATE = {all: 'all', healthy: 'thriving', tension: 'drifting', crisis: 'strained'}
const PROFILE = {
  'canonical': 'canonical', 'ldr': 'ldr', 'drifting': 'drifting', 'ldr + drifting': 'ldr-drifting',
  'separated': 'separated', 'separated + drifting': 'separated-drifting',
}

/** Titles are the join key between the three files; typography must not break it. */
export const titleKey = (t) => t.toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim()

const tags = (raw, map, what, errors, where) => {
  const out = raw.split('|').map((v) => v.trim().toLowerCase()).filter(Boolean).map((v) => {
    if (!(v in map)) errors.push(`${where}: ${what} "${v}"`)
    return map[v]
  })
  if (!out.length) errors.push(`${where}: no ${what}`)
  if (out.includes('all') && out.length > 1) errors.push(`${where}: ${what} mixes "all"`)
  return out
}
const one = (raw, list, what, errors, where) => {
  const v = raw.trim().toLowerCase()
  if (!list.includes(v)) errors.push(`${where}: ${what} "${raw}"`)
  return v
}

/** The library: one entry per action, in CMS field names and vocabulary. */
export function parseLibrary(csvText) {
  const errors = []
  const seen = new Set()
  const actions = parseCsv(csvText).map((r) => {
    const title = r['Action Title']
    const where = `library "${title}"`
    if (!title) errors.push('library: a row has no title')
    if (seen.has(titleKey(title))) errors.push(`${where}: listed twice`)
    seen.add(titleKey(title))
    for (const f of ['Description', 'Why it matters']) if (!r[f]) errors.push(`${where}: empty ${f}`)
    return {
      title,
      description: r['Description'],
      rationale: r['Why it matters'],
      sources: r['Sources'],
      primaryDimensionTag: one(r['Dimension'], DIMENSIONS, 'dimension', errors, where),
      livingSituationTags: tags(r['Living Sit.'], LIVING, 'living situation', errors, where),
      relationshipStateTags: tags(r['Rel. State'], STATE, 'state', errors, where),
      momentTag: one(r['Moment'], ['solo', 'presence', 'conversation', 'all'], 'moment', errors, where),
      intensityLevel: one(r['Intensity'], ['easy', 'moderate', 'vulnerable'], 'intensity', errors, where),
      feedbackType: one(r['Feedback'], ['reaction', 'feeling'], 'feedback', errors, where),
      // The library has no duration column; every action is written as about five minutes.
      estimatedMinutes: 5,
    }
  })
  return {actions, errors}
}

/** The swaps sheet: 45 sequences of 20 slots, each with its action, backup and alternate (titles). */
export function parseSequences(csvText, libraryTitles) {
  const errors = []
  const known = new Set(libraryTitles.map(titleKey))
  const byKey = new Map()
  for (const r of parseCsv(csvText)) {
    const programId = Number.parseInt(r['Program'], 10)
    const profile = PROFILE[r['Profile'].toLowerCase()]
    const slot = Number(r['Slot'])
    const where = `swaps P${programId} ${r['Profile']} slot ${r['Slot']}`
    if (!(programId >= 1 && programId <= 8)) errors.push(`${where}: program "${r['Program']}"`)
    if (!profile) errors.push(`${where}: profile "${r['Profile']}"`)
    if (Number(r['Stage']) !== Math.ceil(slot / 5)) errors.push(`${where}: stage ${r['Stage']}`)
    for (const f of ['Action', 'Backup', 'Alternate'])
      if (!known.has(titleKey(r[f]))) errors.push(`${where}: ${f} "${r[f]}" is not in the library`)
    if (titleKey(r['Backup']) === titleKey(r['Alternate'])) errors.push(`${where}: backup equals alternate`)
    if (titleKey(r['Backup']) === titleKey(r['Action'])) errors.push(`${where}: backup equals the action`)
    const id = `${programId}-${profile}`
    if (!byKey.has(id)) byKey.set(id, {programId, profile, slots: []})
    byKey.get(id).slots.push({
      slot, action: r['Action'], backup: r['Backup'], alternate: r['Alternate'],
      borrowed: r['Borrowed'].toLowerCase() === 'yes',
    })
  }
  const sequences = [...byKey.values()]
  for (const s of sequences) {
    const where = `swaps P${s.programId} ${s.profile}`
    s.slots.sort((a, b) => a.slot - b.slot)
    if (s.slots.length !== 20 || s.slots.some((x, i) => x.slot !== i + 1)) errors.push(`${where}: not slots 1 to 20`)
    const titles = s.slots.map((x) => titleKey(x.action))
    if (new Set(titles).size !== titles.length) errors.push(`${where}: an action repeats`)
  }
  for (let p = 1; p <= 8; p++) {
    const want = p === 8 ? ['canonical', 'ldr', 'separated'] : PROFILES
    const have = sequences.filter((s) => s.programId === p).map((s) => s.profile).sort()
    if (have.join() !== [...want].sort().join()) errors.push(`swaps P${p}: profiles ${have.join(', ') || 'none'}`)
  }
  return {sequences, errors}
}

/** Stage themes from the sequences doc: the bold "Stage N Theme" header row of each canonical table. */
export function parseStageThemes(mdText) {
  const errors = []
  const themes = {}
  let program = 0
  for (const line of mdText.split('\n')) {
    const p = line.match(/^# Program (\d): /)
    if (p) { program = Number(p[1]); themes[program] = []; continue }
    const s = line.match(/^\|\s*\*\*Stage (\d) ([^*]+)\*\*\s*([^|]*)\|/)
    if (s && program) {
      if (Number(s[1]) !== themes[program].length + 1) errors.push(`sequences P${program}: stage ${s[1]} out of order`)
      themes[program].push({theme: s[2].trim(), note: s[3].trim()})
    }
  }
  for (let p = 1; p <= 8; p++) if (themes[p]?.length !== 4) errors.push(`sequences P${p}: ${themes[p]?.length ?? 0} stages`)
  return {themes, errors}
}

/** UI copy carries no em dash (FB 8). Punctuation only: the words are the owner's. Each line was
 *  rewritten by hand and is listed in the import's report for review; an em dash this table does
 *  not cover fails the import instead of being guessed at. */
export const EM_DASH_FIXES = {
  "When you're with your partner, how often are you truly present \u2014 phone away, distractions aside?":
    "When you're with your partner, how often are you truly present, phone away, distractions aside?",
  "I'm very open \u2014 it comes naturally": "I'm very open, it comes naturally",
  'Rarely \u2014 I hope they figure it out': 'Rarely, I hope they figure it out',
  'All the time \u2014 I love it': 'All the time, I love it',
  'How often do you plan something special for your partner \u2014 a date night, surprise, or kind gesture?':
    'How often do you plan something special for your partner: a date night, surprise, or kind gesture?',
  'Rarely \u2014 we mostly cover logistics': 'Rarely, we mostly cover logistics',
  'Often \u2014 I enjoy it': 'Often, I enjoy it',
  "Regularly \u2014 it's part of how we connect": "Regularly, it's part of how we connect",
  'How often do you ask your partner meaningful questions \u2014 about their dreams, fears, or day?':
    'How often do you ask your partner meaningful questions about their dreams, fears, or day?',
  'Very well \u2014 I stay up to date': 'Very well, I stay up to date',
  "How well do you know your partner's current inner world \u2014 what excites, worries, or energises them?":
    "How well do you know your partner's current inner world: what excites, worries, or energises them?",
  'Inconsistent \u2014 it depends on my mood': 'Inconsistent, it depends on my mood',
  'How consistent is your emotional availability \u2014 being there for your partner when they need you?':
    'How consistent is your emotional availability, being there for your partner when they need you?',
  'Check your connection and try again \u2014 you can keep going in the meantime.':
    'Check your connection and try again. You can keep going in the meantime.',
  'Be the one who starts things \u2014 plans, conversations, contact \u2014 without waiting to be asked.':
    'Be the one who starts things (plans, conversations, contact) without waiting to be asked.',
  'Own your part out loud \u2014 apology, honesty, and staying in the room while it lands.':
    'Own your part out loud: apology, honesty, and staying in the room while it lands.',
  // An empty stat's placeholder, not a sentence.
  '\u2014': '\u2013',
}

/** Every string in a document, with the patch path that reaches it. */
export function stringsOf(value, path = '') {
  if (typeof value === 'string') return [[path, value]]
  if (Array.isArray(value))
    return value.flatMap((v, i) => stringsOf(v, `${path}[${v && typeof v === 'object' && v._key ? `_key=="${v._key}"` : i}]`))
  if (value && typeof value === 'object')
    return Object.entries(value).filter(([k]) => !k.startsWith('_')).flatMap(([k, v]) => stringsOf(v, path ? `${path}.${k}` : k))
  return []
}

/** Program eligibility after the import (data-model §2.2). */
export const ELIGIBILITY = {
  1: [['thriving', 'drifting'], 0], 3: [['thriving', 'drifting'], 0], 4: [['thriving', 'drifting'], 0],
  5: [['thriving', 'drifting'], 0], 6: [['thriving', 'drifting'], 0],
  2: [['strained', 'drifting'], 0], 7: [['strained', 'drifting'], 0],
  8: [['thriving'], 2],
}

/** The state reason for a strained user (FB 2). Program 7 has no line of its own yet and borrows
 *  program 2's (traceability §6.2, item 14). Only filled where the CMS has none. */
/** What each dimension is, in one line: the owner's definitions from the core loop doc ("What it measures"), with
 *  "Love Maps" cut from Curiosity. He said to use them for now (lab feedback round 2, Q4). They fill
 *  `config.dimensions[].description` where it is empty, so an editor's rewording is kept. */
export const DIMENSION_DESCRIPTIONS = {
  presence: 'Being truly there, physically and mentally. Turning toward rather than away.',
  expression: 'Saying it: love, gratitude and admiration made explicit.',
  initiative: 'Taking ownership without being asked: anticipating, deciding, carrying the mental load.',
  resilience: 'Navigating conflict and staying emotionally accessible under pressure.',
  curiosity: 'Continuing to know a partner who keeps changing.',
  reliability: 'Consistency between what is said and what is done.',
}

/** Wording the owner has since replaced. A field that still holds one of these lines is moved to the schema's new
 *  one; anything else there is an editor's change and is kept. Keyed by document id and path. */
export const SUPERSEDED = {
  'onboardingFlow.welcome.title': ['Welcome to The Good Partner'],
  'onboardingFlow.intro.body': ['These questions will help shape your relationship profile and what areas to work on'],
  'onboardingFlow.results.analysisFallback': ['Your strongest area is {top}. {program} starts with {dimension}, where you have the most room to grow.'],
  'onboardingFlow.results.analysisFallbackInDifficulty': ['{reason} Your strongest area is {top}.'],
  // The final lab build (2026-12-04): Return's line names the stage that is locked, not always stage 2.
  'paywallPage.variants.return.line': ['Your program is still here. Stage 2 is waiting.'],
  // Lab feedback round 4: the owner's own line for the free block.
  'todayPage.programScreen.freeBlock': ['Stage 1 is free: your first 5 actions. You decide after that. No card needed today.'],
  // Ledger ruling 30: an email claim is confirmed by its code; the mail no longer carries a link.
  'onboardingFlow.account.body': ["We'll email you a sign-in link. No password to remember."],
}

export const REASON_IN_DIFFICULTY = {
  2: 'Things are hard right now, so we start by steadying you.',
  // DRAFT (final lab build, 2026-12-04). Program 7 borrowed program 2's line, which reads wrongly on the
  // next-program screen: someone who has just finished Getting through this is not starting to be steadied.
  7: 'Things are hard right now, so we keep the warmth going while you work through it.',
}
/** A program's reason that has since been replaced: moved to the new line only where the dataset still holds this. */
export const REASON_SUPERSEDED = {
  7: ['Things are hard right now, so we start by steadying you.'],
}

// --- the v1 shape (F3: the Studio and `revision` brought to what the app reads) ---------------------------

/** The setup screen's three answers, stored under the keys the old quiz used. Not quiz questions any more. */
export const SETUP_KEYS = ['living_situation', 'relationship_state', 'relationship_age_months']

/** Lines of the 26 November build that a v1 screen still shows, moved into named v1 sections. By document id:
 *  target path (new) to source path (old). The import copies an editor's value from source to target where the
 *  target is still empty, before seeding, so a rewording survives the move; the source then leaves with the
 *  schema. `todayPage.nextProgram` keeps its own path and only loses `emptyState._type`. */
export const MOVES = {
  todayPage: {
    'card.flipHint': 'cardFlipHint',
    'card.backHint': 'cardBackHint',
    'card.sourcesMore': 'sourcesMore',
    'status.noProgramTitle': 'noProgramState.heading',
    'status.noProgramCta': 'noProgramState.cta',
    'status.saveFailed': 'writeFailedNotice',
  },
  paywallPage: {
    'legal.restore': 'restoreLabel',
    'legal.terms': 'termsLabel',
    'legal.privacy': 'privacyLabel',
    'legal.termsUrl': 'termsUrl',
    'legal.privacyUrl': 'privacyUrl',
    'store.loading': 'loadingPlansLabel',
    'store.noOfferingTitle': 'noOfferingState.heading',
    'store.noOfferingBody': 'noOfferingState.body',
    'store.noOfferingCta': 'noOfferingState.cta',
    'store.purchaseError': 'purchaseErrorMessage',
    'store.restoreError': 'restoreErrorMessage',
  },
  profilePage: {
    'kept.living.cohabitants': 'livingSituationLabels.cohabitants',
    'kept.living.separated': 'livingSituationLabels.separated',
    'kept.living.ldr': 'livingSituationLabels.ldr',
    'kept.yearsTogether': 'yearsTogether',
    'kept.yearTogether': 'yearTogether',
    'kept.blindSpotDiffer': 'blindSpotDiffer',
    'kept.blindSpotMatch': 'blindSpotMatch',
    'kept.chartTitle': 'chartTitle',
    'kept.pro': 'proLabel',
    'kept.statActions': 'statActionsLabel',
    'kept.statFocus': 'statFocusLabel',
    'kept.empty': 'statEmptyValue',
    'kept.strongest': 'strengthLabel',
    'kept.grow': 'focusLabel',
    'kept.blindSpot': 'blindSpotLabel',
    'kept.manage': 'manageSubscriptionLabel',
    'kept.signOut': 'signOutLabel',
    'kept.cancel': 'signOutCancelLabel',
    'kept.chartA11y': 'chartLabel',
    'kept.chartValueA11y': 'chartValueLabel',
    'kept.notificationsOff': 'reminderDeniedState.heading',
    'kept.openSettings': 'reminderDeniedState.cta',
    'kept.noScores': 'noScoresState.heading',
  },
}

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
const at = (o, path) => path.split('.').reduce((v, k) => (isObj(v) ? v[k] : undefined), o)
const blank = (v) => v === undefined || v === null || (typeof v === 'string' && !v.trim())

/** The document with each move applied where the target is blank and the source is not. Never mutates. */
export function applyMoves(doc, moves = {}) {
  const out = structuredClone(doc)
  const moved = []
  for (const [target, source] of Object.entries(moves)) {
    const value = at(doc, source)
    if (blank(value) || !blank(at(doc, target))) continue
    const keys = target.split('.'), last = keys.pop()
    let parent = out
    for (const k of keys) parent = isObj(parent[k]) ? parent[k] : (parent[k] = {})
    parent[last] = structuredClone(value)
    moved.push(`${target} <- ${source}`)
  }
  return {doc: out, moved}
}

/** The value with every key its definition lacks removed, recursively through object fields. `_type` goes too:
 *  an inline object stores none (it was `screenState` on three of them). Arrays are left as they are.
 *  defs: the field definitions of the level, as defineField returns them. */
export function pruneToFields(value, defs, where) {
  const removed = []
  const walk = (v, fields, path, top) => {
    if (!isObj(v)) return v
    const byName = new Map(fields.map((f) => [f.name, f]))
    const out = {}
    for (const [k, x] of Object.entries(v)) {
      const keepUnderscore = k.startsWith('_') && (top || k !== '_type')
      if (keepUnderscore) { out[k] = x; continue }
      const def = byName.get(k)
      if (!def) { removed.push(`${path}.${k}`); continue }
      out[k] = def.type === 'object' && Array.isArray(def.fields) ? walk(x, def.fields, `${path}.${k}`, false) : x
    }
    return out
  }
  return {value: walk(value, defs, where, true), removed}
}

/** An answer keeps only what the schema defines (and its array key and type); a retired key goes. */
const OPTION_KEYS = ['_key', '_type', 'value', 'label', 'score', 'mapsToDimension']
const keepOption = (o) => Object.fromEntries(OPTION_KEYS.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]))

const STEP_KINDS = ['welcome', 'setup', 'results', 'program', 'account']
/** `onboardingFlow.steps` in the v1 shape: welcome, setup, one quiz step (13 cards, then the free text), results,
 *  program, account. Questions are gathered from every quiz step in order; the setup's three leave; each keeps
 *  only the fields the schema defines. The free text takes `freeTextTitle`, so the two titles never disagree.
 *  Given its own output it returns it unchanged. */
export function restructureSteps(steps, freeTextTitle) {
  const errors = []
  const asked = (steps ?? []).filter((s) => s?._type === 'quizStep').flatMap((s) => s.questions ?? [])
    .filter((q) => !SETUP_KEYS.includes(q.key))
  const keep = (q) => {
    const out = {}
    for (const k of ['_key', '_type', 'key', 'title', 'type', 'dimension', 'isBlindSpot', 'isOpenText', 'options'])
      if (q[k] !== undefined) out[k] = k === 'options' ? q.options.map(keepOption) : q[k]
    return out
  }
  const cards = asked.filter((q) => q.type === 'select_one' && !q.isOpenText).map(keep)
  const texts = asked.filter((q) => q.isOpenText).map(keep)
  if (cards.length !== 13) errors.push(`the quiz has ${cards.length} cards, expected 13`)
  if (cards.filter((q) => q.isBlindSpot).length !== 1) errors.push('expected exactly one blind-spot card')
  if (texts.length !== 1) errors.push(`expected exactly one free-text question, found ${texts.length}`)
  const stray = asked.filter((q) => !(q.type === 'select_one' && !q.isOpenText) && !q.isOpenText)
  for (const q of stray) errors.push(`question "${q.key}" (${q.type}) is neither a card nor the free text`)
  const free = texts[0] ? {...texts[0], title: freeTextTitle} : undefined
  const marker = (kind) => ({_key: kind, _type: 'flowStep', kind})
  return {
    steps: [
      marker('welcome'),
      marker('setup'),
      {_key: 'quiz', _type: 'quizStep', questions: free ? [...cards, free] : cards},
      ...STEP_KINDS.slice(2).map(marker),
    ],
    errors,
  }
}
