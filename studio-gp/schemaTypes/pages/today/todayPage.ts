import {defineType} from 'sanity'
import {todayLoopFields, todayLoopGroup} from './loop'

/** Today, the program screen and what follows a program: every line in the v1 sections
 *  (`./loop.ts`). The 26 November build's fields left with it; the ones a v1 screen still shows
 *  moved into Card Back, Next Program Screen, and Empty And Failed States. */
export const todayPage = defineType({
  name: 'todayPage',
  title: 'Today Page',
  type: 'document',
  groups: [{...todayLoopGroup, default: true}],
  fields: [...todayLoopFields],
  preview: {prepare: () => ({title: 'Today Page'})},
})
