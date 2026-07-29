/** Where a just-authenticated user goes from the account step. */
export type PostAuthRoute = "complete" | "next" | "restart";

export function postAuthRoute(opts: {
  alreadyOnboarded: boolean;
  hasQuizData: boolean;
  isLast: boolean;
}): PostAuthRoute {
  if (!opts.alreadyOnboarded && !opts.hasQuizData) return "restart";
  return opts.isLast ? "complete" : "next";
}
