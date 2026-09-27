import type {StructureResolver} from 'sanity/structure'

/** One document each, pinned to `_id === type`. The app reads `*[_type == x][0]`,
 *  so a second copy would be silently ignored — the Studio must not allow one. */
export const SINGLETONS = [
  {type: 'config', title: 'App Config'},
  {type: 'onboardingFlow', title: 'Onboarding Flow'},
  {type: 'todayPage', title: 'Today Page'},
  {type: 'profilePage', title: 'Profile Page'},
  {type: 'paywallPage', title: 'Paywall Page'},
]
export const singletonTypes = new Set(SINGLETONS.map((s) => s.type))

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      ...SINGLETONS.map(({type, title}) =>
        S.listItem().title(title).id(type).child(S.document().schemaType(type).documentId(type)),
      ),
      S.divider(),
      ...S.documentTypeListItems().filter((item) => !singletonTypes.has(item.getId() ?? '')),
    ])
