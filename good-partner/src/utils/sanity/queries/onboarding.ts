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
      layout,
      dimension,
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
      scoreSentence,
      startHereLabel,
      bestMatchLabel,
      chooseCta,
      previewCta,
      matchReasonWeakest,
      matchReasonDefault,
      programTitle,
      programSubtitle,
      programSubtitleOne,
      programSubtitleNone,
      alternativesLabel,
      seeProgramCta,
      // ProgramOverviewStep
      tagline,
      freeWeekCta,
      backCtaLabel,
      // ControlsConfig (all step types)
      controlsConfig { showControls, showBack, backLabel, ctaLabel },
      // AccountCreationStep
      dividerLabel,
      emailSignUpCta,
      emailSignInCta,
      emailPlaceholder,
      passwordPlaceholder,
      emailError,
      passwordError,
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
      insightLabel,
      weekCaption,
      tileLabel,
      todayTileLabel,
      cardFlipHint,
      cardBackHint,
      minutesUnit,
      deckLabel,
      deckA11yLabel
    },
    quizMessages {
      selectOneError, selectManyError, numberError, textError, numberPlaceholder,
      preambleTimeLabel, preambleNote,
      noteSkip, noteSeal, noteCounter, noteSealedTitle, noteEnvelope, noteNext,
      trayA11y, trayDone
    }
  }
`
