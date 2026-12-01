import {defineArrayMember, defineField, defineType} from 'sanity'
import {OlistIcon} from '@sanity/icons/Olist'

export const SEQUENCE_PROFILES = [
  {title: 'Canonical (together)', value: 'canonical'},
  {title: 'Long distance', value: 'ldr'},
  {title: 'Separated', value: 'separated'},
  {title: 'Drifting', value: 'drifting'},
  {title: 'Long distance + drifting', value: 'ldr-drifting'},
  {title: 'Separated + drifting', value: 'separated-drifting'},
] as const

const actionRef = (name: string, description: string) =>
  defineField({
    name,
    type: 'reference',
    to: [{type: 'action'}],
    description,
    validation: (rule) => rule.required(),
  })

/**
 * One program for one kind of user: the 20 actions they are dealt, in order, each with the two
 * actions a swap can put in its place. One document per program and profile (45 in all), imported
 * row for row from the owner's swaps sheet, so the app reads a sequence and resolves nothing.
 * A user's run freezes its 20 ids at enrolment; editing this changes new runs only.
 */
export const programSequence = defineType({
  name: 'programSequence',
  title: 'Program Sequence',
  type: 'document',
  icon: OlistIcon,
  fields: [
    defineField({
      name: 'program',
      type: 'reference',
      to: [{type: 'program'}],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'profile',
      type: 'string',
      description: 'Living situation, plus drifting. A thriving or strained user reads the plain profile.',
      options: {list: [...SEQUENCE_PROFILES], layout: 'radio'},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slots',
      type: 'array',
      description: 'Exactly 20, in order: slots 1 to 5 are stage 1, 6 to 10 stage 2, and so on.',
      of: [
        defineArrayMember({
          name: 'slot',
          type: 'object',
          fields: [
            actionRef('action', 'What the user is dealt.'),
            actionRef('backup', 'What a swap puts here.'),
            actionRef('alternate', 'Used when the backup is already in the user\'s sequence from an earlier swap.'),
            defineField({
              name: 'borrowed',
              type: 'boolean',
              description: 'Internal. The backup comes from outside the program\'s two dimensions.',
              initialValue: false,
            }),
          ],
          preview: {
            select: {title: 'action.title', backup: 'backup.title'},
            prepare: ({title, backup}) => ({title, subtitle: `Swap: ${backup}`}),
          },
        }),
      ],
      validation: (rule) =>
        rule
          .required()
          .length(20)
          .custom((slots) => {
            const ids = ((slots as {action?: {_ref?: string}}[] | undefined) ?? []).map((s) => s.action?._ref)
            return new Set(ids).size === ids.length || 'An action appears twice in this sequence'
          }),
    }),
  ],
  preview: {
    select: {name: 'program.name', programId: 'program.programId', profile: 'profile'},
    prepare: ({name, programId, profile}) => ({
      title: `${programId}. ${name}`,
      subtitle: SEQUENCE_PROFILES.find((p) => p.value === profile)?.title ?? profile,
    }),
  },
  orderings: [
    {title: 'Program, then profile', name: 'program', by: [{field: '_id', direction: 'asc'}]},
  ],
})
