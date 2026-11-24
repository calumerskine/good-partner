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
      signInPrompt,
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
      loadingLabel,
      scoresLabel,
      scoreA11yLabel,
      whereToStartLabel,
      scoreSentence,
      whereToStartBody,
      programsLabel,
      bestMatchLabel,
      alternativeLabel,
      chooseCta,
      previewCta,
      matchReasonWeakest,
      matchReasonDefault,
      programTitle,
      programSubtitle,
      alternativesLabel,
      seeProgramCta,
      // ProgramOverviewStep
      tagline,
      freeWeekCta,
      backCtaLabel,
      firstActionPreview,
      firstActionLabel,
      // ControlsConfig (all step types)
      controlsConfig { showControls, showBack, backLabel, ctaLabel },
      // AccountCreationStep
      dividerLabel,
      emailSignUpCta,
      emailSignInCta,
      emailPlaceholder,
      passwordPlaceholder,
      createAccountCta,
      signInCta,
      toSignInLink,
      toSignUpLink,
      googleCta,
      connectionError,
      syncFailedMessage,
      retryFailedMessage,
      saveFailedMessage,
      confirmEmailState { heading, body },
      // PaywallStep — the trial promise. Nothing purchasable: see paywallPage.
      trialDays,
      timeline[] { _key, label, title, body },
      features,
      ctaLabel,
      footnote,
      // BridgeStep
      contextLabel,
      insight,
      actionEyebrow,
      insightLabel
    },
    quizMessages { selectOneError, selectManyError, numberError, textError, numberPlaceholder }
  }
`
