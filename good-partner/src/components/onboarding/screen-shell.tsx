import { Button } from "../ui/button";
import { Screen } from "@/components/screen";
import type { ControlsConfig } from "@/utils/sanity/types/onboarding";

type ScreenShellProps = {
  children: React.ReactNode;
  onNext: () => void;
  onBack?: () => void;
  isFirst?: boolean;
  isLast?: boolean;
  nextLabel?: string;
  nextLoading?: boolean;
  backLabel?: string;
  background?: React.ReactNode;
  controlsConfig?: ControlsConfig;
  /**
   * Screens whose only way forward is an action inside the screen (signing in)
   * opt out of the CTA — otherwise it advances past them.
   */
  showCta?: boolean;
};

export function ScreenShell({
  children,
  onNext,
  onBack,
  isFirst = false,
  isLast = false,
  nextLabel,
  nextLoading = false,
  backLabel,
  background,
  controlsConfig,
  showCta = true,
}: ScreenShellProps) {
  const showControls = controlsConfig?.showControls ?? true;
  const showBackBtn = controlsConfig?.showBack === true ? !!onBack : false;
  const ctaLabel = controlsConfig?.ctaLabel ?? nextLabel ?? (isLast ? "Get Started" : "Continue");
  const backBtnLabel = controlsConfig?.backLabel ?? backLabel ?? "Back";

  const controls =
    showControls && (showBackBtn || showCta) ? (
      <>
        {showBackBtn ? (
          <Button onPress={onBack!} variant="text">
            {backBtnLabel}
          </Button>
        ) : null}
        {showCta ? (
          <Button onPress={onNext} variant="filled" intent="primary" loading={nextLoading}>
            {ctaLabel}
          </Button>
        ) : null}
      </>
    ) : null;

  return (
    <Screen
      scroll
      background={background}
      padding={{ top: 32 }}
      contentContainerStyle={{ gap: 24, paddingBottom: 24 }}
      footer={controls}
    >
      {children}
    </Screen>
  );
}
