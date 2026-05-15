import {onboardingQuestion} from './onboardingQuestion'
import {onboardingFlow} from './onboardingFlow'
import {quizStep} from './quizStep'
import {accountCreationStep} from './accountCreationStep'
import {spiderGraphStep} from './spiderGraphStep'
import {programGenerationStep} from './programGenerationStep'
import {programDisplayStep} from './programDisplayStep'
import {commitmentContractStep} from './commitmentContractStep'
import {paywallStep} from './paywallStep'

export const schemaTypes = [
  onboardingFlow,
  onboardingQuestion,
  quizStep,
  accountCreationStep,
  spiderGraphStep,
  programGenerationStep,
  programDisplayStep,
  commitmentContractStep,
  paywallStep,
]
