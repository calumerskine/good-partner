import {onboardingQuestion} from './onboardingQuestion'
import {onboardingFlow} from './onboardingFlow'
import {welcomeStep} from './welcomeStep'
import {quizStep} from './quizStep'
import {dimensionsStep} from './dimensionsStep'
import {accountCreationStep} from './accountCreationStep'
import {spiderGraphStep} from './spiderGraphStep'
import {programGenerationStep} from './programGenerationStep'
import {programDisplayStep} from './programDisplayStep'
import {commitmentContractStep} from './commitmentContractStep'
import {paywallStep} from './paywallStep'
import {completionStep} from './completionStep'

export const onboardingSchemaTypes = [
  onboardingFlow,
  onboardingQuestion,
  welcomeStep,
  quizStep,
  dimensionsStep,
  accountCreationStep,
  spiderGraphStep,
  programGenerationStep,
  programDisplayStep,
  commitmentContractStep,
  paywallStep,
  completionStep,
]
