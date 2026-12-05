// The app's copy, read off the Studio schema's own field definitions: the `Copy` type, its fallback, the GROQ that
// reads it, and each singleton's field names. Four views of one definition, so the schema's initialValue, the
// app's fallback and the query cannot drift apart. Pure: plain definitions in, text and data out, so
// `app-copy.check.mjs` runs it offline. `export-app-copy.ts` feeds it the real schema and writes the files.

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
const memberOf = (def) => (Array.isArray(def.of) && def.of.length === 1 ? def.of[0] : undefined)
const isStringish = (type) => type === 'string' || type === 'text' || type === 'url'
const pad = (depth) => '  '.repeat(depth)
const quote = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`

/** A number field's bounds, read by running its validation against a recorder: `rule.min(0).max(5).integer()`
 *  records { min: 0, max: 5, integer: true }. Unbounded sides are left out. */
export function boundsOf(def) {
  const found = {}
  if (typeof def.validation !== 'function') return found
  const rule = new Proxy({}, {
    get: (_, name) => (...args) => {
      if (name === 'min' && typeof args[0] === 'number') found.min = args[0]
      if (name === 'max' && typeof args[0] === 'number') found.max = args[0]
      if (name === 'integer') found.integer = true
      if (name === 'positive') found.min = Math.max(found.min ?? 0, Number.MIN_VALUE)
      return rule
    },
  })
  try {
    def.validation(rule)
  } catch {
    // A validation that needs more than the recorder gives no bounds.
  }
  return found
}

/** What kind of Copy leaf (or branch) a field definition is. */
function kindOf(def) {
  if (def.type === 'object' && Array.isArray(def.fields)) return 'object'
  if (isStringish(def.type)) return 'string'
  if (def.type === 'number') return 'number'
  if (def.type === 'array') {
    const m = memberOf(def)
    if (m && isStringish(m.type)) return 'pool'
    if (m && m.type === 'object' && Array.isArray(m.fields)) {
      const names = m.fields.map((f) => f.name).sort().join()
      if (names === 'label,value') return 'choices'
      return 'list'
    }
  }
  return 'unknown'
}

/** One field: its type text, its fallback value and its GROQ projection, or errors. */
function field(def, path, depth, errors, bounds, cp, lists) {
  const kind = kindOf(def)
  const at = `${path}.${def.name}`
  const here = `${cp}.${def.name}`
  if (kind === 'object') {
    const inner = def.fields.map((f) => field(f, at, depth + 1, errors, bounds, here, lists))
    return {
      type: `{\n${inner.map((x, i) => `${pad(depth + 1)}${def.fields[i].name}: ${x.type}`).join('\n')}\n${pad(depth)}}`,
      fallback: Object.fromEntries(inner.map((x, i) => [def.fields[i].name, x.fallback])),
      groq: `${def.name}{ ${inner.map((x) => x.groq).join(', ')} }`,
    }
  }
  if (kind === 'unknown') {
    errors.push(`${at}: type "${def.type}" is not a Copy leaf`)
    return {type: 'never', fallback: null, groq: def.name}
  }
  if (kind === 'list') {
    const m = memberOf(def)
    if (!Array.isArray(def.initialValue) || def.initialValue.length)
      errors.push(`${at}: a list of objects needs an empty initialValue ([])`)
    const names = m.fields.map((f) => f.name)
    for (const f of m.fields) if (!isStringish(f.type)) errors.push(`${at}[].${f.name}: only text fields in a list`)
    lists[here] = names
    return {
      type: `{ ${names.map((n) => `${n}: string`).join('; ')} }[]`,
      fallback: [],
      groq: `${def.name}[]{ ${names.join(', ')} }`,
    }
  }
  if (def.initialValue === undefined || def.initialValue === null) {
    errors.push(`${at}: no initialValue (every Copy leaf needs one)`)
    return {type: kind === 'number' ? 'number' : 'string', fallback: null, groq: def.name}
  }
  if (kind === 'string') {
    if (typeof def.initialValue !== 'string') errors.push(`${at}: initialValue is not a string`)
    return {type: 'string', fallback: def.initialValue, groq: def.name}
  }
  if (kind === 'number') {
    if (!Number.isFinite(def.initialValue)) errors.push(`${at}: initialValue is not a number`)
    const b = boundsOf(def)
    if (Object.keys(b).length) bounds[here] = b
    return {type: 'number', fallback: def.initialValue, groq: def.name}
  }
  if (kind === 'pool') {
    const ok = Array.isArray(def.initialValue) && def.initialValue.length > 0 && def.initialValue.every((s) => typeof s === 'string' && s.trim())
    if (!ok) errors.push(`${at}: a pool needs at least one non-empty line`)
    return {type: 'string[]', fallback: [...def.initialValue], groq: def.name}
  }
  // choices
  const entries = Array.isArray(def.initialValue) ? def.initialValue : []
  if (!entries.length) errors.push(`${at}: choices need at least one entry`)
  const values = entries.map((e) => e.value)
  return {
    type: `{ value: ${values.map(quote).join(' | ') || 'never'}; label: string }[]`,
    fallback: entries.map((e) => ({value: e.value, label: e.label})),
    groq: `${def.name}[]{ value, label }`,
  }
}

/**
 * sections: { [copyKey]: { doc: string, path?: string, defs: FieldDef[] } }, in the order the type lists them.
 *   `path` set: the section is one object field of the document (`config.chrome`), read as `*[...][0].path{ … }`.
 *   `path` unset: the section is a list of the document's own top-level fields, read as `*[...][0]{ … }`.
 * singletons: { [docId]: FieldDef[] }, each singleton's top-level fields, for `keys`.
 */
export function appCopy(sections, singletons = {}) {
  const errors = []
  const bounds = {}
  const lists = {}
  const typeLines = []
  const fallback = {}
  const groqLines = []
  for (const [key, {doc, path, defs}] of Object.entries(sections)) {
    const inner = defs.map((d) => field(d, path ? `${doc}.${path}` : doc, 1, errors, bounds, key, lists))
    typeLines.push(`  ${key}: {\n${inner.map((x, i) => `${pad(2)}${defs[i].name}: ${x.type.replace(/\n/g, '\n  ')}`).join('\n')}\n  }`)
    fallback[key] = Object.fromEntries(inner.map((x, i) => [defs[i].name, x.fallback]))
    groqLines.push(`  "${key}": *[_id == "${doc}"][0]${path ? `.${path}` : ''}{ ${inner.map((x) => x.groq).join(', ')} }`)
  }
  const keys = Object.fromEntries(Object.entries(singletons).map(([doc, defs]) => [doc, defs.map((d) => d.name)]))
  return {
    type: `{\n${typeLines.join('\n')}\n}`,
    fallback,
    groq: `{\n${groqLines.join(',\n')}\n}`,
    keys,
    bounds,
    lists,
    errors,
  }
}
