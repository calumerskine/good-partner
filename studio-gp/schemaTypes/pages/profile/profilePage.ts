import {defineType} from 'sanity'
import {profileMeFields, profileMeGroup} from './me'

/** The Me tab: every line in the v1 sections (`./me.ts`), the build's own kept lines included. */
export const profilePage = defineType({
  name: 'profilePage',
  title: 'Profile Page',
  type: 'document',
  groups: [{...profileMeGroup, default: true}],
  fields: [...profileMeFields],
  preview: {prepare: () => ({title: 'Profile Page'})},
})
