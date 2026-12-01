import {defineCliConfig} from 'sanity/cli'

// The Studio has no @types/node; the bundler and the CLI both fill SANITY_STUDIO_* in.
declare const process: {env: Record<string, string | undefined>}

export default defineCliConfig({
  api: {
    projectId: 'vc59pevj',
    dataset: process.env.SANITY_STUDIO_DATASET ?? 'revision',
  },
  deployment: {
    /**
     * Enable auto-updates for studios.
     * Learn more at https://www.sanity.io/docs/studio/latest-version-of-sanity#k47faf43faf56
     */
    autoUpdates: true,
  }
})
