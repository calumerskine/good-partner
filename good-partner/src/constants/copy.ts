// Every UI line is `useCopy()` (hooks/use-copy.ts): the CMS's copy merged over these fallbacks. They are generated
// from the Studio schema (studio-gp/scripts/export-app-copy.ts), so they equal the CMS's first values.
export type { Copy } from './copy/generated'
export type { Bounds } from './copy/generated'
export { COPY_BOUNDS, COPY_FALLBACK, COPY_LISTS, CONFIG_BOUNDS, CONFIG_FALLBACK } from './copy/generated'
