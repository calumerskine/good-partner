export const appConfigQuery = /* groq */ `
  *[_type == "config"][0] {
    _id,
    title,
    dimensions[] {
      "id": id.current,
      name,
      description,
      color
    }
  }
`
