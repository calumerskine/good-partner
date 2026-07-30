import { cn } from "@/utils/cn";

/**
 * The one text-field box in the app. There were three — the quiz's text field
 * (`py-4`), its number field (`text-2xl py-6`, a 24px figure in a box half
 * again as tall as its neighbours) and the sign-up fields (`py-3.5`) — so the
 * field moved and resized as you walked through onboarding.
 *
 * Size and box live here; the caller supplies only the *face*, because that
 * genuinely differs: a figure is mono, everything else is sans. Nothing else
 * about a field is a per-screen decision.
 *
 * `focused` takes the border to ink — the same signal a selected option row
 * uses, so "this one is active" looks the same whether you tapped it or typed
 * in it.
 */
export function fieldClasses(focused: boolean, face: string) {
  return cn(
    face,
    "text-base leading-6 min-h-[56px] rounded-sm border px-4 py-4",
    "bg-canvas dark:bg-canvas-dark text-content dark:text-content-dark",
    focused
      ? "border-content dark:border-content-dark"
      : "border-border dark:border-border-dark",
  );
}
