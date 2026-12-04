import {defineArrayMember, defineField} from 'sanity'

/** One line of UI copy. The initial value is the owner's wording from docs/product/specs; the
 *  import seeds it into the dataset, so the Studio, the app's fallback and the spec agree. */
export const copy = (name: string, initialValue: string, description?: string) =>
  defineField({
    name,
    type: 'string',
    initialValue,
    description,
    validation: (rule) => rule.required(),
  })

/** A pool of lines the app picks from. A list, so it can grow and be translated (FB 14). */
export const lines = (name: string, initialValue: string[], description?: string) =>
  defineField({
    name,
    type: 'array',
    of: [defineArrayMember({type: 'string'})],
    initialValue,
    description,
    validation: (rule) => rule.required().min(1).unique(),
  })

/** Answers the app stores by `value` and shows by `label`: the value is fixed, the label is copy. */
export const choices = (name: string, initialValue: [value: string, label: string][], description?: string) =>
  defineField({
    name,
    type: 'array',
    description,
    of: [
      defineArrayMember({
        type: 'object',
        fields: [
          defineField({
            name: 'value',
            type: 'string',
            description: 'Stored with the answer. Do not change once users have answered.',
            validation: (rule) => rule.required(),
          }),
          defineField({name: 'label', type: 'string', validation: (rule) => rule.required()}),
        ],
        preview: {select: {title: 'label', subtitle: 'value'}},
      }),
    ],
    initialValue: initialValue.map(([value, label]) => ({_key: value, value, label})),
    validation: (rule) => rule.required().min(1),
  })

/** A clock time the owner can change without a build, e.g. "18:30". */
export const clock = (name: string, initialValue: string, description?: string) =>
  defineField({
    name,
    type: 'string',
    initialValue,
    description,
    validation: (rule) =>
      rule.required().regex(/^([01]\d|2[0-3]):[0-5]\d$/, {name: 'HH:MM', invert: false}),
  })

/** A group of copy that belongs together, folded by default so a long page stays readable. */
export const section = (
  name: string,
  title: string,
  group: string,
  fields: ReturnType<typeof defineField>[],
  description?: string,
) =>
  defineField({
    name,
    title,
    type: 'object',
    group,
    description,
    options: {collapsible: true, collapsed: true},
    fields,
  })
