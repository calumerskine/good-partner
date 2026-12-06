export const onboardingQuery = /* groq */ `
  *[_id == "onboardingFlow"][0]{
    "questions": steps[_type == "quizStep"][0].questions[]{
      key, title, type, dimension, isBlindSpot, isOpenText,
      options[]{ value, label, score, mapsToDimension }
    }
  }
`
