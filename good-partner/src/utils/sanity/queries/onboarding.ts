export const onboardingFlowQuery = /* groq */ `
  *[_type == "onboardingFlow"][0] {
    _id,
    title,
    steps[] {
      _type,
      _key,
      title,
      subtitle,
      questions[] {
        _key,
        key,
        title,
        type,
        dimension,
        isBlindSpot,
        isOpenText,
        subtext,
        placeholder,
        options[] { value, label, score, mapsToDimension }
      },
      dimensions[] { key, label },
      loadingMessages,
      testimonials[] { quote, author },
      body,
      ctaLabel,
      features
    }
  }
`
