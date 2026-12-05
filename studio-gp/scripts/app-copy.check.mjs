// node --test scripts/app-copy.check.mjs   (from studio-gp/)
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {appCopy} from './app-copy.mjs'

// Plain definitions, shaped as defineField returns them.
const str = (name, initialValue, type = 'string') => ({name, type, initialValue})
const DEFS = [
  str('title', 'Hello {n}'),
  str('at', '18:30'),
  {name: 'limit', type: 'number', initialValue: 4, validation: (rule) => rule.required().integer().min(1).max(30)},
  {name: 'pool', type: 'array', of: [{type: 'string'}], initialValue: ['a', 'b']},
  {
    name: 'reasons',
    type: 'array',
    of: [{type: 'object', fields: [{name: 'value', type: 'string'}, {name: 'label', type: 'string'}]}],
    initialValue: [{_key: 'x', value: 'x', label: 'Ex'}, {_key: 'y', value: 'y', label: 'Why'}],
  },
  {
    name: 'quotes',
    type: 'array',
    of: [{type: 'object', fields: [{name: 'quote', type: 'text'}, {name: 'attribution', type: 'string'}]}],
    initialValue: [],
  },
  {name: 'nested', type: 'object', fields: [str('one', 'One'), str('link', 'https://a.b', 'url')]},
]
const SECTIONS = {
  page: {doc: 'pageDoc', defs: DEFS},
  chrome: {doc: 'config', path: 'chrome', defs: [str('close', 'Close')]},
}

test('the fallback is each initialValue, choices without _key, quotes empty, sections nested', () => {
  const {fallback, errors} = appCopy(SECTIONS)
  assert.deepEqual(errors, [])
  assert.deepEqual(fallback, {
    page: {
      title: 'Hello {n}',
      at: '18:30',
      limit: 4,
      pool: ['a', 'b'],
      reasons: [{value: 'x', label: 'Ex'}, {value: 'y', label: 'Why'}],
      quotes: [],
      nested: {one: 'One', link: 'https://a.b'},
    },
    chrome: {close: 'Close'},
  })
})

test('the type text carries a union of the choice values and the list member fields', () => {
  const {type} = appCopy(SECTIONS)
  assert.match(type, /title: string/)
  assert.match(type, /limit: number/)
  assert.match(type, /pool: string\[\]/)
  assert.match(type, /reasons: \{ value: 'x' \| 'y'; label: string \}\[\]/)
  assert.match(type, /quotes: \{ quote: string; attribution: string \}\[\]/)
  assert.match(type, /nested: \{\n\s+one: string\n\s+link: string\n\s+\}/)
  assert.match(type, /chrome: \{\n\s+close: string\n\s+\}/)
})

test('the GROQ for the fixture is exactly this', () => {
  assert.equal(
    appCopy(SECTIONS).groq,
    '{\n' +
      '  "page": *[_id == "pageDoc"][0]{ title, at, limit, pool, reasons[]{ value, label }, quotes[]{ quote, attribution }, nested{ one, link } },\n' +
      '  "chrome": *[_id == "config"][0].chrome{ close }\n' +
      '}',
  )
})

test('a leaf without initialValue is an error', () => {
  const {errors} = appCopy({page: {doc: 'p', defs: [{name: 'bare', type: 'string'}, {name: 'n', type: 'number'}]}})
  assert.equal(errors.length, 2)
  assert.match(errors[0], /p\.bare: no initialValue/)
})

test('an empty pool, a non-empty list default and an unknown type are errors', () => {
  const {errors} = appCopy({
    page: {
      doc: 'p',
      defs: [
        {name: 'pool', type: 'array', of: [{type: 'string'}], initialValue: []},
        {name: 'quotes', type: 'array', of: [{type: 'object', fields: [{name: 'q', type: 'string'}]}], initialValue: [{q: 'x'}]},
        {name: 'img', type: 'image', initialValue: 'x'},
      ],
    },
  })
  assert.equal(errors.length, 3)
})

test('keys lists each singleton\'s top-level field names', () => {
  const {keys} = appCopy(SECTIONS, {config: [{name: 'title'}, {name: 'chrome'}], pageDoc: DEFS})
  assert.deepEqual(keys, {config: ['title', 'chrome'], pageDoc: ['title', 'at', 'limit', 'pool', 'reasons', 'quotes', 'nested']})
})

test('bounds are read off each number field\'s validation; lists name their member fields', () => {
  const {bounds, lists} = appCopy(SECTIONS)
  assert.deepEqual(bounds, {'page.limit': {integer: true, min: 1, max: 30}})
  assert.deepEqual(lists, {'page.quotes': ['quote', 'attribution']})
})
