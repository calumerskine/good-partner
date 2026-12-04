import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {schemaTypes} from './schemaTypes'
import {singletonTypes, structure} from './structure'

// The Studio has no @types/node; the bundler and the CLI both fill SANITY_STUDIO_* in.
declare const process: {env: Record<string, string | undefined>}

export default defineConfig({
  name: 'default',
  title: 'Sanity - Good Partner',

  projectId: 'vc59pevj',
  // The v1 revision changes the content model. It is built in a copy (`revision`) and production is
  // left alone until the release build is cut over. SANITY_STUDIO_DATASET=production opens the old one.
  dataset: process.env.SANITY_STUDIO_DATASET ?? 'revision',

  plugins: [structureTool({structure}), visionTool()],

  schema: {
    types: schemaTypes,
    templates: (templates) => templates.filter(({schemaType}) => !singletonTypes.has(schemaType)),
  },

  document: {
    actions: (input, {schemaType}) =>
      singletonTypes.has(schemaType)
        ? input.filter(({action}) => action && ['publish', 'discardChanges', 'restore'].includes(action))
        : input,
  },
})
