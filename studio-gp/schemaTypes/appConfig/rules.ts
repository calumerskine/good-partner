import {defineField} from 'sanity'
import {copy} from '../shared/copy'

/** v1 revision: values the owner can change without a build (design §2). */
export const configRulesGroup = {name: 'rules', title: 'v1: Rules'}

export const configRuleFields = [
  defineField({
    name: 'scoreSteps',
    description:
      'How far the spider graph moves. A placeholder for an open decision: change it here, no build needed.',
    type: 'object',
    group: 'rules',
    fields: [
      defineField({
        name: 'perAction',
        description: "Added to the action's dimension by each Did it.",
        type: 'number',
        initialValue: 1,
        validation: (rule) => rule.required().min(0).max(10),
      }),
      defineField({
        name: 'completionBonus',
        description: "Added to the program's primary dimension when all 20 are done.",
        type: 'number',
        initialValue: 5,
        validation: (rule) => rule.required().min(0).max(30),
      }),
    ],
  }),
  defineField({
    name: 'formats',
    title: 'Shared formats',
    description: 'One format per level, wherever it appears (FB 8).',
    type: 'object',
    group: 'rules',
    fields: [
      copy('stageLine', 'Stage {n} · {theme}', 'Variables: {n}, {theme}'),
      copy('meta', '{minutes} min · {moment}', "An action's meta row, before the intensity bars. Variables: {minutes}, {moment}"),
    ],
  }),
]
