export const onboardingFlowQuery = /* groq */ `
  *[_type == "onboardingFlow"][0] {
    _id,
    title,
    steps[] {
      _type,
      _key,
      title,
      subtitle,
      // WelcomeStep
      ctaText,
      // QuizStep
      preamble { title, subtitle, estimatedTime, ctaText },
      showPreamble,
      showProgressBar,
      questions[] {
        _key, key, title, type, dimension, isBlindSpot, isOpenText,
        subtext, placeholder,
        options[] { value, label, score, mapsToDimension }
      },
      // ResultsStep
      aiAnalysisEnabled,
      programCards[] { _key, ctaLabel },
      // ProgramOverviewStep
      tagline,
      freeWeekCta,
      backCtaLabel,
      firstActionPreview,
      // ControlsConfig (all step types)
      controlsConfig { showControls, showBack, backLabel, ctaLabel },
      // AccountCreationStep (no new fields)
      // PaywallStep
      useRevenueCatPaywall,
      offeringId,
      features,
      packages[] { _key, rcPackageId, title, badge, subtitle, features },
      ctaLabel,
      body,
      // BridgeStep
      contextLabel,
      insight,
      actionEyebrow
    }
  }
`
