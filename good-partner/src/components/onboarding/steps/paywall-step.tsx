import { View } from "react-native";
import { Rise } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ProgramDeck } from "@/components/table/program-deck";
import { useStepHud } from "@/components/onboarding/step-hud";
import { PaywallTimeline } from "@/components/paywall/paywall-timeline";
import { ThemedText } from "@/components/themed-text";
import { Copy } from "@/constants/copy";
import { fill } from "@/utils/fill";
import { TRIAL_DAYS } from "@/utils/paywall/access";
import type { StepScreenProps } from "../step-types";

/**
 * The trial promise. It sells nothing.
 *
 * The first week is free for every account — `resolveAccess` grants it on
 * account age alone — so there is no purchase to make here and no state to
 * carry. All this screen owes the user is what the week covers and when they
 * would be asked for money, laid out so the seventh day is visible from the
 * first. The screen that takes money is `PaywallScreen`, after week one.
 *
 * The trial frame is the title, the line under it and the week; the step's
 * `features` list is not drawn (a list of what you get is the paywall's job).
 */
export function PaywallStepScreen({ step, answers, onNext, isFirst }: StepScreenProps) {
  const s = step._type === "paywallStep" ? step : undefined;

  // Every hook runs before the early return below. `tap`, not `press`: no
  // record changes here (onboarding flow §4.9).
  useStepHud({
    showBack: !isFirst,
    showTray: false,
    night: false,
    footer: s
      ? {
          label: s.controlsConfig?.ctaLabel || s.ctaLabel || Copy.trial.ctaLabel,
          state: "ready",
          onPress: onNext,
        }
      : null,
  });

  if (!s) return null;

  // The CMS field is copy; `TRIAL_DAYS` is the rule. They should agree, and if
  // an editor changes one the screen must not start contradicting the gate — so
  // the number the user reads comes from the code when the field is unset.
  const vars = { days: s.trialDays ?? TRIAL_DAYS };
  const timeline = s.timeline?.length ? s.timeline : Copy.trial.timeline;
  const footnote = fill(s.footnote ?? Copy.trial.footnote, vars);

  return (
    <ScreenShell deck={<ProgramDeck answers={answers} />}>
      <Rise index={0}>
        <View className="gap-[8px]">
          <ThemedText type="display" accessibilityRole="header">
            {s.title ?? Copy.trial.title}
          </ThemedText>
          <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
            {fill(s.subtitle ?? Copy.trial.subtitle, vars)}
          </ThemedText>
        </View>
      </Rise>
      <Rise index={1}>
        <View className="gap-[12px]">
          <PaywallTimeline entries={timeline} vars={vars} />
          {footnote ? (
            <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
              {footnote}
            </ThemedText>
          ) : null}
        </View>
      </Rise>
    </ScreenShell>
  );
}
