import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { PaywallTimeline } from "@/components/paywall/paywall-timeline";
import { ThemedText } from "@/components/themed-text";
import { Copy } from "@/constants/copy";
import { Motion } from "@/constants/motion";
import { fill } from "@/utils/fill";
import { TRIAL_DAYS } from "@/utils/paywall/access";
import { useCallback, useState } from "react";
import { View } from "react-native";
import type { StepScreenProps } from "../step-types";

/**
 * The trial promise. It sells nothing.
 *
 * The first week is free for every account — `resolveAccess` grants it on
 * account age alone — so there is no purchase to make here and no state to
 * carry. All this screen owes the user is what the week covers and when they
 * would be asked for money, laid out so the seventh day is visible from the
 * first. The screen that takes money is `PaywallScreen`, after week one.
 */
export function PaywallStepScreen({
  step,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  const [visible, setVisible] = useState(true);

  const advance = useCallback(() => {
    setVisible(false);
    setTimeout(onNext, Motion.duration.base);
  }, [onNext]);

  const handleBack = useCallback(() => {
    if (!onBack) return;
    setVisible(false);
    setTimeout(onBack, Motion.duration.base);
  }, [onBack]);

  // Hooks must run before any early return, or the hook order changes between
  // renders when the step type does.
  if (step._type !== "paywallStep") return null;
  const s = step;

  // The CMS field is copy; `TRIAL_DAYS` is the rule. They should agree, and if
  // an editor changes one the screen must not start contradicting the gate — so
  // the number the user reads comes from the code when the field is unset.
  const vars = { days: s.trialDays ?? TRIAL_DAYS };
  const timeline = s.timeline?.length ? s.timeline : Copy.trial.timeline;

  return (
    <ScreenShell
      onNext={advance}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
      nextLabel={s.ctaLabel ?? Copy.trial.ctaLabel}
      controlsConfig={s.controlsConfig}
    >
      <FadeIn visible={visible}>
        <ThemedText type="display">{s.title ?? Copy.trial.title}</ThemedText>
      </FadeIn>
      <FadeIn visible={visible} delay={Motion.stagger.base}>
        <ThemedText
          type="body"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {fill(s.subtitle ?? Copy.trial.subtitle, vars)}
        </ThemedText>
      </FadeIn>
      <FadeIn visible={visible} delay={Motion.stagger.base * 2}>
        <PaywallTimeline entries={timeline} vars={vars} />
      </FadeIn>
      {s.features?.length ? (
        <FadeIn visible={visible} delay={Motion.stagger.base * 3}>
          {/* Features as a ruled list, not ticks: the checkmark column was the
              one place `success` appeared outside a completion. */}
          <View className="border-t border-border dark:border-border-dark">
            {s.features.map((feature, index) => (
              <View
                key={index}
                className="border-b border-border dark:border-border-dark py-4"
              >
                <ThemedText type="body">{feature}</ThemedText>
              </View>
            ))}
          </View>
        </FadeIn>
      ) : null}
      <FadeIn visible={visible} delay={Motion.stagger.base * 4}>
        <ThemedText
          type="caption"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {fill(s.footnote, vars)}
        </ThemedText>
      </FadeIn>
    </ScreenShell>
  );
}
