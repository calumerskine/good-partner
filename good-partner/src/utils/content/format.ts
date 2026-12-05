// The two composed lines of D §5: nothing else in the app builds either string.
import type { Copy } from '@/constants/copy'
import type { Action } from '@/utils/sanity/types/action'
import { fill } from '../fill.ts'

/** "Stage N · Theme": the one place it is composed. n is 1 to 4. */
export function stageTitle(copy: Copy, n: number, theme: string): string {
  return fill(copy.formats.stageLine, { n, theme })
}

/** The card's meta row: the minutes and the moment word, before the intensity bars. */
export function actionMeta(copy: Copy, a: Action): string {
  return fill(copy.formats.meta, { minutes: a.estimatedMinutes, moment: copy.today.moments[a.moment] })
}
