export const appConfigQuery = /* groq */ `
  *[_type == "config"][0] {
    _id,
    title,
    dimensions[] {
      "id": id.current,
      name,
      description,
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
      programLengthLabel,
      continueCta,
      finishCta,
      backCta,
      closeCta
    }
  }
`
