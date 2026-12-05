import { useLayoutEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DevPanel } from "@/components/dev/dev-panel";
import { DevTimeScaleButton } from "@/components/dev/time-scale";
import { UiCapture } from "@/components/dev/ui-capture";
import { useHomeScene } from "@/components/scenes/home-scene";
import { useOnboardingScene } from "@/components/scenes/onboarding-scene";
import { Stage, useStageController } from "@/components/stage/stage";
import { StateView } from "@/components/state-view";
import { ThemedText } from "@/components/themed-text";
import { useAppConfig } from "@/hooks/use-app-config";
import { useAuth } from "@/hooks/use-auth";
import { useCopy } from "@/hooks/use-copy";
import { NavProvider } from "./nav";

type Scene = "onboarding" | "home";

/**
 * The app: the gates, then one stage holding both scenes for the app's life.
 * Every hook is above the first return.
 */
export function AppShell() {
  const { isLoading: authLoading, session } = useAuth();
  const config = useAppConfig();
  const chrome = useCopy().chrome;
  const [gallery, setGallery] = useState(false);
  const [devPanel, setDevPanel] = useState(false);

  if (authLoading || config.isLoading) return null;

  if (config.isError || !config.data) {
    return (
      <View className="flex-1 justify-center bg-canvas px-6 dark:bg-canvas-dark">
        <StateView
          kind="error"
          heading={chrome.genericErrorState.heading}
          body={chrome.genericErrorState.body}
          action={{ label: chrome.retryCta, onPress: () => void config.refetch() }}
        />
      </View>
    );
  }

  if (__DEV__ && gallery) return <UiCapture onClose={() => setGallery(false)} />;

  const scene: Scene = session ? "home" : "onboarding";

  return (
    <View className="flex-1">
      <AppStage scene={scene} devPanel={devPanel} onCloseDevPanel={() => setDevPanel(false)} />
      {__DEV__ ? (
        <DevChips onGallery={() => setGallery(true)} onDevPanel={() => setDevPanel((v) => !v)} />
      ) : null}
    </View>
  );
}

function AppStage({
  scene,
  devPanel,
  onCloseDevPanel,
}: {
  scene: Scene;
  devPanel: boolean;
  onCloseDevPanel(): void;
}) {
  const controller = useStageController(scene === "home" ? "today" : "wizard");
  const [fresh, setFresh] = useState(false);
  const onboarding = useOnboardingScene({ controller, onComplete: () => setFresh(true) });
  const home = useHomeScene({ controller, fresh, onArrived: () => setFresh(false) });

  // A scene change cuts the camera (before paint, so no frame shows the wrong region).
  const onWizard = controller.region === "wizard";
  useLayoutEffect(() => {
    if (scene === "home" && onWizard) {
      controller.snap();
      controller.go("today");
      controller.setNight(false);
    } else if (scene === "onboarding" && !onWizard) {
      controller.snap();
      controller.go("wizard");
    }
  }, [scene, onWizard, controller]);

  // The HUD follows the camera: until the cut lands the wizard keeps its own.
  const hud = onWizard ? onboarding.hud : home.hud;
  const overlay = (
    <>
      {hud.overlay}
      {__DEV__ ? <DevPanel open={devPanel} onClose={onCloseDevPanel} home={!onWizard} /> : null}
    </>
  );

  return (
    <NavProvider controller={controller}>
      <Stage controller={controller} {...hud} overlay={overlay}>
        {onboarding.regions}
        {home.regions}
      </Stage>
    </NavProvider>
  );
}

/** Dev builds: top right under the safe area, above everything, on both scenes. */
function DevChips({ onGallery, onDevPanel }: { onGallery(): void; onDevPanel(): void }) {
  const insets = useSafeAreaInsets();
  return (
    <>
      <Pressable
        accessibilityLabel="Open UI capture"
        testID="open-ui-capture"
        onPress={onGallery}
        className="absolute right-3 z-50 rounded-sm bg-content px-2 py-1 dark:bg-content-dark"
        style={{ top: insets.top + 4 }}
      >
        <ThemedText type="overline" className="text-canvas dark:text-canvas-dark">
          UI
        </ThemedText>
      </Pressable>
      {/* Under the UI chip: the time-scale chip sits to its left. */}
      <Pressable
        accessibilityLabel="Open dev panel"
        testID="open-dev-panel"
        onPress={onDevPanel}
        className="absolute right-3 z-50 rounded-sm bg-content px-2 py-1 dark:bg-content-dark"
        style={{ top: insets.top + 36 }}
      >
        <ThemedText type="overline" className="text-canvas dark:text-canvas-dark">
          Dev
        </ThemedText>
      </Pressable>
      <DevTimeScaleButton />
    </>
  );
}
