import { Button } from "../ui/button";
import { Screen } from "@/components/screen";
import type { ControlsConfig } from "@/utils/sanity/types/onboarding";
import { useChrome } from "@/hooks/use-app-config";

type ScreenShellProps = {
  children: React.ReactNode;
  onNext: () => void;
  onBack?: () => void;
  isFirst?: boolean;
  isLast?: boolean;
  nextLabel?: string;
  nextLoading?: boolean;
  /** The Next button's haptic, fired on press-in. A step that commits (the
   *  bridge) passes `press`; everything else keeps `tap`. */
  nextHaptic?: "tap" | "press" | "none";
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
  nextHaptic = "tap",
  backLabel,
  background,
  controlsConfig,
  showCta = true,
}: ScreenShellProps) {
  const chrome = useChrome();
  const showControls = controlsConfig?.showControls ?? true;
  const showBackBtn = controlsConfig?.showBack === true ? !!onBack : false;
  const ctaLabel = controlsConfig?.ctaLabel ?? nextLabel ?? (isLast ? chrome.finishCta : chrome.continueCta);
  const backBtnLabel = controlsConfig?.backLabel ?? backLabel ?? chrome.backCta;

  const controls =
    showControls && (showBackBtn || showCta) ? (
      <>
        {showBackBtn ? (
          <Button onPress={onBack!} variant="text">
            {backBtnLabel}
          </Button>
        ) : null}
        {showCta ? (
          <Button
            onPress={onNext}
            variant="filled"
            intent="primary"
            loading={nextLoading}
            haptic={nextHaptic}
          >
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
