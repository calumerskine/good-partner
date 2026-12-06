/** `Surname (yyyy)`: a citation's short form ends at its first four-digit year. */
const YEAR = /\(\d{4}\)/;

/**
 * The short forms of an action's `sources`, a `;`-separated list of citations.
 * Each segment is cut after its first "(yyyy)", else before its first comma,
 * else kept whole. Blank segments are dropped, so missing or empty `sources`
 * give `[]`.
 */
export function sourceShortForms(sources: string | null | undefined): string[] {
  if (!sources) return [];
  const forms: string[] = [];
  for (const raw of sources.split(";")) {
    const segment = raw.trim();
    if (segment === "") continue;
    const year = YEAR.exec(segment);
    const comma = segment.indexOf(",");
    const form = year
      ? segment.slice(0, year.index + year[0].length)
      : comma >= 0
        ? segment.slice(0, comma)
        : segment;
    const trimmed = form.trim();
    if (trimmed !== "") forms.push(trimmed);
  }
  return forms;
}

/** Every citation in full, trimmed, for the kept-day sheet. */
export function sourceCitations(sources: string | null | undefined): string[] {
  return (sources ?? "")
    .split(";")
    .map((segment) => segment.trim())
    .filter((segment) => segment !== "");
}

/**
 * The card back's sources line, as the lab draws it (`actionCardR1`): the first citation whole (it wraps), then
 * " +{n}" when there are more, kept apart so the card can set the count in bold. `undefined` when there is nothing
 * to cite, so no caller ever draws "From " on its own. Copy templates are `{source}` and `{n}`.
 */
export function sourcesLine(
  sources: string | null | undefined,
  copy: { line: string; more: string },
): { line: string; more: string | undefined } | undefined {
  const [first, ...rest] = sourceCitations(sources);
  if (first === undefined) return undefined;
  // A function replacer: a citation is inserted as written (a string one
  // would read its `$&`, `$'` and the like as patterns).
  const line = copy.line.replace("{source}", () => first);
  return {
    line,
    more: rest.length === 0 ? undefined : copy.more.replace("{n}", () => String(rest.length)),
  };
}
