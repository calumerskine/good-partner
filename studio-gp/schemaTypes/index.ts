import {objectSchemaTypes} from './objects'
import {appConfigSchemaTypes} from './appConfig'
import {onboardingSchemaTypes} from './onboarding'
import {programSchemaTypes} from './program'
import {actionSchemaTypes} from './action'
import {pagesSchemaTypes} from './pages'

export const schemaTypes = [
  ...objectSchemaTypes,
  ...appConfigSchemaTypes,
  ...onboardingSchemaTypes,
  ...programSchemaTypes,
  ...actionSchemaTypes,
  ...pagesSchemaTypes,
]
