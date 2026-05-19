import {appConfigSchemaTypes} from './appConfig'
import {onboardingSchemaTypes} from './onboarding'
import {programSchemaTypes} from './program'
import {actionSchemaTypes} from './action'

export const schemaTypes = [
  ...appConfigSchemaTypes,
  ...onboardingSchemaTypes,
  ...programSchemaTypes,
  ...actionSchemaTypes,
]
