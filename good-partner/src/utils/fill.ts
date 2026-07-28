/**
 * Substitutes `{name}` placeholders in CMS-authored copy.
 *
 * An unknown key is left in place rather than blanked — a visible `{oops}`
 * tells an editor they mistyped a variable; a silent gap does not.
 */
export function fill(
  template: string | undefined,
  vars: Record<string, string | number>,
): string {
  if (!template) return "";
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
}
