export const appConfigQuery = /* groq */ `
  *[_type == "config"][0] {
    _id,
    title,
    dimensions[] {
      "id": id.current,
      name,
      description,
      color,
      scoreBands[] {
        min,
        max,
        label,
        copy
      }
    },
    badgeStyles[] { value, label, tone, variant, uppercase },
    progressStyle,
    chrome {
      todayTabLabel,
      profileTabLabel,
      retryCta,
      loadingLabel,
      genericErrorState { heading, body, cta },
      programLengthLabel,
      continueCta,
      finishCta,
      backCta
    }
  }
`
