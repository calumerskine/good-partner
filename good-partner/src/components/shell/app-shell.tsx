import { useQueryClient } from "@tanstack/react-query";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AppState, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DevPanel } from "@/components/dev/dev-panel";
import { DevTimeScaleButton } from "@/components/dev/time-scale";
import { UiCapture } from "@/components/dev/ui-capture";
import { useHomeScene } from "@/components/scenes/home-scene";
import { useOnboardingScene } from "@/components/scenes/onboarding-scene";
import { Stage, useStageController } from "@/components/stage/stage";
import { StateView } from "@/components/state-view";
import { ThemedText } from "@/components/themed-text";
import { useAuth } from "@/contexts/auth-context";
import { accountOf } from "@/hooks/account-of";
import { useAppConfig } from "@/hooks/use-app-config";
import { useAuthLink } from "@/hooks/use-auth-link";
import { useCopy } from "@/hooks/use-copy";
import { useEntitlementsMirror } from "@/hooks/use-entitlements";
import { useProfile, useRuns } from "@/hooks/use-profile";
import { localTeardown } from "@/hooks/use-sign-out";
import { track } from "@/utils/analytics";
import { bumpClock, nowDate } from "@/utils/local/clock";
import { nukeLocalDatabase } from "@/utils/sqlite/client";
import { adoptConfirmedClaim, claimInFlight, onClaimSettled } from "@/utils/supabase/api/auth";
import { fetchProfile, profileQueryKey, updateProfile } from "@/utils/supabase/api/profile";
import type { RunRow } from "@/utils/supabase/api/runs";
import { supabase } from "@/utils/supabase/client";
import { releaseHandOff, useHandOff } from "./hand-off";
import { MilestoneReplay, NavProvider } from "./nav";
import { planDeadSession } from "./nav-rules";
import { noteTouch } from "./touch";

type Scene = "onboarding" | "home";

const anyRunOf = (runs: RunRow[]) => runs.some((r) => r.status !== "abandoned");

/** Users whose missing onboarding stamp has been written this launch. */
const healed = new Set<string>();

/**
 * The app: the gates, then one stage holding both scenes for the app's life
 * (06 §4.1). Every hook is above the first return.
 */
export function AppShell() {
  const { isLoading: authLoading, session } = useAuth();
  const config = useAppConfig();
  const chrome = useCopy().chrome;
  const profile = useProfile();
  const runs = useRuns();
  const handOff = useHandOff();
  const [gallery, setGallery] = useState(false);
  const [devPanel, setDevPanel] = useState(false);
  // Gate 3 holds only until the stage has mounted once: after that a session
  // that appears or changes never unmounts it.
  const [stageMounted, setStageMounted] = useState(false);

  // The scene, kept as it last was while a session's profile or runs load.
  const [scene, setScene] = useState<Scene>("onboarding");
  const known = profile.data !== undefined && runs.data !== undefined;
  const anyRun = runs.data ? anyRunOf(runs.data) : false;
  const target: Scene = !session ? "onboarding" : !known ? scene : anyRun && !handOff.held ? "home" : "onboarding";
  if (target !== scene) setScene(target);

  // `fresh`: Today arrives from onboarding. Set on the render the hold is released.
  const [fresh, setFresh] = useState(false);
  const [releases, setReleases] = useState(handOff.releases);
  if (releases !== handOff.releases) {
    setReleases(handOff.releases);
    setFresh(true);
  }

  useShellEffects({ anyRun, held: handOff.held });

  if (authLoading || config.isLoading) return null;

  // On data, not status: a failed background refetch keeps the config it had, and must not unmount the stage.
  if (!config.data) {
    if (!config.isError) return null;
    return (
      <ErrorState
        heading={chrome.genericErrorState.heading}
        body={chrome.genericErrorState.body}
        retry={chrome.retryCta}
        onRetry={() => void config.refetch()}
      />
    );
  }

  if (!stageMounted && session) {
    if ((profile.isError && profile.data === undefined) || (runs.isError && runs.data === undefined)) {
      return (
        <ErrorState
          heading={chrome.genericErrorState.heading}
          body={chrome.genericErrorState.body}
          retry={chrome.retryCta}
          onRetry={() => {
            void profile.refetch();
            void runs.refetch();
          }}
        />
      );
    }
    if (!known) return null;
  }

  if (__DEV__ && gallery) return <UiCapture onClose={() => setGallery(false)} />;

  return (
    <View className="flex-1" onTouchStart={noteTouch}>
      <AppStage
        scene={target}
        fresh={fresh}
        onArrived={() => setFresh(false)}
        onMounted={setStageMounted}
        devPanel={devPanel}
        onCloseDevPanel={() => setDevPanel(false)}
      />
      {__DEV__ ? <DevChips onGallery={() => setGallery(true)} onDevPanel={() => setDevPanel((v) => !v)} /> : null}
    </View>
  );
}

function ErrorState(p: { heading: string; body: string; retry: string; onRetry(): void }) {
  return (
    <View className="flex-1 justify-center bg-canvas px-6 dark:bg-canvas-dark">
      <StateView kind="error" heading={p.heading} body={p.body} action={{ label: p.retry, onPress: p.onRetry }} />
    </View>
  );
}

/**
 * What the shell keeps running for the app's life: the clock, the foreground
 * refresh, the entitlements mirror, the deep link, the healed stamp and the
 * dead session.
 */
function useShellEffects({ anyRun, held }: { anyRun: boolean; held: boolean }) {
  const qc = useQueryClient();
  const db = useSQLiteContext();
  const { session, user, userId } = useAuth();
  const profile = useProfile();

  useAuthLink();
  useEntitlementsMirror(qc);

  // The clock: a bump at each minute boundary.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      bumpClock();
      const now = nowDate();
      timer = setTimeout(tick, 60_000 - (now.getSeconds() * 1000 + now.getMilliseconds()) + 50);
    };
    tick();
    return () => clearTimeout(timer);
  }, []);

  // Foreground: a new reading, fresh rows and entitlements, and a link confirmed in another app shows on Me.
  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  });
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s !== "active") return;
      bumpClock();
      // A claim confirmed while the answer was lost is adopted first, so the reads below carry its session.
      void adoptConfirmedClaim().finally(() => void qc.invalidateQueries({ queryKey: ["db"] }));
      void qc.invalidateQueries({ queryKey: ["revenuecat"] });
      const account = accountOf(userRef.current);
      if (account?.via === "email" && !account.confirmed) void supabase.auth.refreshSession().catch(() => null);
    });
    return () => sub.remove();
  }, [qc]);

  // The stamp, healed: a run with no onboarding stamp (a failed last write) is written once per user per launch.
  const missingStamp =
    !!userId && anyRun && !held && !!profile.data && profile.data.onboardingCompletedAt === null;
  useEffect(() => {
    if (!missingStamp || !userId || healed.has(userId)) return;
    healed.add(userId);
    updateProfile(userId, { onboardingCompletedAt: nowDate().toISOString() })
      .then((row) => qc.setQueryData(profileQueryKey(userId), row))
      .catch(() => track("stamp_failed", { field: "onboarding_completed_at" }));
  }, [missingStamp, userId, qc]);

  // A dead session: the profile reads as no row. The account was deleted on another device, or this session was
  // ended (a claim confirmed elsewhere, "Sign out of other devices": the database answers an ended session with no
  // rows at all, review 18-I1). Sign this device out and wipe it as sign-out does, SQLite included, so that account's
  // answers cannot carry into the next onboarding here. The read is made again first: one sent with a session just
  // replaced (a claim confirmed here adopts a new session for the same user) must not sign out the new one.
  // A claim being confirmed here makes the effect stand down (review 19 I1): the server ends the guest's old session at
  // the moment it confirms, before the verify answer brings the new one, and a read in that gap is empty. The reads are
  // made again when the claim settles, and the sign-out needs the session to be the one the empty read was made with.
  const dead = !!session && profile.isSuccess && profile.data === null;
  const deadAt = dead ? profile.dataUpdatedAt : 0;
  useEffect(() => onClaimSettled(() => void qc.invalidateQueries({ queryKey: ["db"] })), [qc]);
  useEffect(() => {
    if (!deadAt || !userId || claimInFlight()) return;
    void (async () => {
      if (await adoptConfirmedClaim()) return void qc.invalidateQueries({ queryKey: ["db"] });
      const tokenNow = async () => (await supabase.auth.getSession()).data.session?.access_token ?? null;
      const readWith = await tokenNow();
      const again = await fetchProfile(userId).catch(() => undefined);
      const plan = planDeadSession({
        claimInFlight: claimInFlight(),
        read: again === undefined ? "failed" : again === null ? "empty" : "row",
        readWith,
        current: await tokenNow(),
      });
      if (plan === "wait") return;
      if (plan === "recheck") return void qc.invalidateQueries({ queryKey: ["db"] });
      if (plan === "keep") {
        if (again) qc.setQueryData(profileQueryKey(userId), again);
        return;
      }
      if (plan === "signOut") await supabase.auth.signOut({ scope: "local" }).catch(() => null);
      await localTeardown(userId);
      await nukeLocalDatabase(db);
    })();
  }, [deadAt, userId, db, qc]);
}

function AppStage({
  scene,
  fresh,
  onArrived,
  onMounted,
  devPanel,
  onCloseDevPanel,
}: {
  scene: Scene;
  fresh: boolean;
  onArrived(): void;
  onMounted(v: true): void;
  devPanel: boolean;
  onCloseDevPanel(): void;
}) {
  const controller = useStageController(scene === "home" ? "today" : "wizard");
  const onboarding = useOnboardingScene({ controller, onComplete: releaseHandOff });
  const home = useHomeScene({ controller, fresh, onArrived });

  useEffect(() => {
    onMounted(true);
  }, [onMounted]);

  // A scene change cuts the camera, before paint, so no frame shows the wrong region.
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
    <NavProvider controller={controller} home={scene === "home" && !onWizard}>
      <MilestoneReplay home={scene === "home" && !onWizard} />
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
