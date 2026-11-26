export const appConfigQuery = /* groq */ `
  *[_type == "config"][0] {
    _id,
    title,
    dimensions[] {
      "id": id.current,
      name,
      description,
      summary,
      scoreBands[] {
        min,
        max,
        label,
        copy
      }
    },
    chrome {
      todayTabLabel,
      profileTabLabel,
      retryCta,
      loadingLabel,
      genericErrorState { heading, body, cta },
      programWeeksLabel,
      programActionsLabel,
      effortLabels { easy, moderate, vulnerable },
      continueCta,
      finishCta,
      backCta,
      closeCta
    }
  }
`
