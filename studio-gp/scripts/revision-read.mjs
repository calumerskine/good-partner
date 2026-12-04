// Reads the owner's files from docs/product/content and hands them to the pure parsers.
// Kept apart from revision-sources.mjs so that file needs no filesystem and stays checkable offline.
import {readFileSync} from 'node:fs'
import {parseLibrary, parseSequences, parseStageThemes} from './revision-sources.mjs'

export function readSources(root = new URL('../../docs/product/content/', import.meta.url)) {
  const file = (name) => readFileSync(new URL(name, root), 'utf8')
  const library = parseLibrary(file('csv/action_library_v4__all-actions.csv'))
  const sequences = parseSequences(file('csv/program_swaps_v1__backups.csv'), library.actions.map((a) => a.title))
  const stages = parseStageThemes(file('program_sequences_v3.md'))
  return {
    actions: library.actions,
    sequences: sequences.sequences,
    themes: stages.themes,
    errors: [...library.errors, ...sequences.errors, ...stages.errors],
  }
}
