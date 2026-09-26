import { cn } from "@/utils/cn";

/**
 * The one box for anything you choose or type into: quiz options, paywall
 * plans, program cards, text fields. `active` means selected or focused — the
 * same signal either way, so "this one" looks alike whether tapped or typed in.
 *
 * Active thickens the border to 2px in the accent. The padding drops by the
 * same 1px so the content doesn't shift when it toggles; callers overriding
 * padding must do the same.
 */
export function cardClasses(active: boolean) {
  return cn(
    "rounded-card bg-card dark:bg-card-dark",
    active
      ? "border-2 border-accent dark:border-accent-dark p-[15px]"
      : "border border-border dark:border-border-dark p-4",
  );
}
