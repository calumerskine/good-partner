export const appConfigQuery = /* groq */ `
  *[_id == "config"][0]{
    "dimensions": dimensions[]{
      "id": id.current, name, description,
      "bands": scoreBands[]{ min, max, label, copy }
    },
    scoreSteps{ perAction, completionBonus }
  }
`
