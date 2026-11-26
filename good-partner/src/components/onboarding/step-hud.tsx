import {
  createContext,
  use,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { TrayState } from "./rounds";
import { useStepInert } from "./step-motion";

/**
 * What a step asks of the HUD: the top row (the back icon, the tray), the
 * one footer button, and whether the table is at night. The step decides; the
 * onboarding scene draws it outside the camera, so the chrome stays still
 * while the step under it changes (onboarding flow §2, "persistent chrome").
 *
 * `footer.link` is the one addition to the brief's shape: welcome's "Already
 * have an account? Sign in" sits under its button in the reference footer.
 */
export type StepHud = {
  showBack: boolean;
  /** The token tray is on the top row (every quiz screen). What it holds is
   *  the wizard's, through the host (`useTrayWriter`), not the step's. */
  showTray: boolean;
  /** The tray is leaving (`table-flow`: the scores card is drawn): the top row
   *  keeps its room, so the card lands where the questions did, and the pill
   *  fades and lifts away once its tokens have gone (`Tray` `leaving`). */
  trayLeaves?: boolean;
  /** The step's own back: the back icon and Android's hardware back run it
   *  instead of the wizard's. Compared by presence only, so a fresh closure
   *  each render does not re-publish. */
  onBack?: () => void;
  footer: {
    label: string;
    /** `dimmed` still presses: the step runs its validation (PAT-3). */
    state: "ready" | "dimmed" | "loading";
    onPress: () => void;
    /** The button's press-in haptic. Default `tap`; the bridge's commit is `press`. */
    haptic?: "tap" | "press";
    link?: { label: string; onPress: () => void };
    /** The footer rides above the keyboard (`keyboardPlan`): only a step
     *  whose body turns its own keyboard insets off (`ScreenShell`'s
     *  `footerRidesKeyboard`) asks for it — the note. Without it the footer
     *  stays where it is and the keyboard covers it, as it always has. */
    liftWithKeyboard?: boolean;
  } | null;
  night: boolean;
};

/** What reaches the scene: the HUD, and which step instance published it. */
export type PublishedHud = StepHud & { owner: string };

/**
 * What the tray holds: the wizard's `TrayState` for the step on screen, and
 * the socket a round's token is landing in (it pops as it shows), or null.
 */
export type HostTray = TrayState & { landing: number | null };

const EMPTY_TRAY: HostTray = { filled: 0, now: null, landing: null };

/**
 * What the tray holds, kept outside React state: the wizard writes it at
 * every step change and at a round's end, mid-move, and only the tray that
 * draws it (`useHostTray`) re-renders — not the scene, the wizard and the
 * step, as a state on the host would.
 */
export type TrayStore = {
  get: () => HostTray;
  /** An unchanged tray notifies no one. */
  set: (tray: HostTray) => void;
  subscribe: (onChange: () => void) => () => void;
};

function createTrayStore(): TrayStore {
  let tray = EMPTY_TRAY;
  const listeners = new Set<() => void>();
  return {
    get: () => tray,
    set: (next) => {
      if (tray.filled === next.filled && tray.now === next.now && tray.landing === next.landing) return;
      tray = next;
      for (const l of listeners) l();
    },
    subscribe: (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
  };
}

/** The tray, for the one component that draws it. */
export function useHostTray(store: TrayStore): HostTray {
  return useSyncExternalStore(store.subscribe, store.get);
}

/**
 * The scene's side of the contract: the HUD the active step published, the
 * back handler the wizard registered, and what the tray holds.
 */
export type StepHudHost = {
  hud: PublishedHud | null;
  publish: (hud: PublishedHud) => void;
  /** Takes the HUD down only if `owner` still holds it: an outgoing step
   *  leaving after the incoming one has published must not clear it. */
  unpublish: (owner: string) => void;
  /** Runs the wizard's back. A no-op until the wizard registers one. */
  back: () => void;
  setBack: (back: (() => void) | null) => void;
  /** What the tray holds; read with `useHostTray`. */
  tray: TrayStore;
  /** The wizard is the only writer (`tray.set`). Stable. */
  setTray: (tray: HostTray) => void;
};

const HostCtx = createContext<StepHudHost | null>(null);

/** Owned by the onboarding scene, which reads `hud` to draw the stage's HUD. */
export function useStepHudHost(): StepHudHost {
  const [hud, setHud] = useState<PublishedHud | null>(null);
  const backRef = useRef<(() => void) | null>(null);
  const [tray] = useState(createTrayStore);
  return {
    hud,
    publish: setHud,
    unpublish: (owner) => setHud((h) => (h?.owner === owner ? null : h)),
    back: () => backRef.current?.(),
    setBack: (back) => {
      backRef.current = back;
    },
    tray,
    setTray: tray.set,
  };
}

/** Puts the host in reach of the wizard and its steps. */
export function StepHudProvider({ host, children }: { host: StepHudHost; children: ReactNode }) {
  return <HostCtx value={host}>{children}</HostCtx>;
}

/**
 * A step reports its HUD. Called unconditionally, before any early return.
 *
 * Only the HUD's values are compared, so a step re-rendering with a fresh
 * `onPress` closure does not re-publish (which would re-render the scene, the
 * wizard and the step again): the press goes through a ref that always holds
 * the latest handler. Layout effects, so the HUD is in place on the step's
 * first painted frame, and the outgoing step's `null` lands in the same commit
 * as the incoming step's HUD.
 */
export function useStepHud(hud: StepHud): void {
  const host = use(HostCtx);
  // An outgoing step on the table (mid-throw, mid-pan) is drawn but is not the
  // wizard's any more: it publishes nothing.
  const inert = useStepInert();
  const publish = inert ? undefined : host?.publish;
  const unpublish = host?.unpublish;
  // One per step instance: the wizard keys each step, so a new step is a new
  // owner, and the scene can tell a new step from a step updating its HUD.
  const owner = useId();
  const pressRef = useRef<(() => void) | undefined>(undefined);
  const linkRef = useRef<(() => void) | undefined>(undefined);
  const backRef = useRef<(() => void) | undefined>(undefined);

  useLayoutEffect(() => {
    pressRef.current = hud.footer?.onPress;
    linkRef.current = hud.footer?.link?.onPress;
    backRef.current = hud.onBack;
  });

  const { showBack, showTray, night, footer } = hud;
  const trayLeaves = hud.trayLeaves === true;
  const hasOnBack = hud.onBack !== undefined;
  const hasFooter = footer !== null;
  const label = footer?.label;
  const state = footer?.state;
  const haptic = footer?.haptic;
  const linkLabel = footer?.link?.label;
  const liftWithKeyboard = footer?.liftWithKeyboard === true;

  useLayoutEffect(() => {
    if (!publish) return;
    publish({
      owner,
      showBack,
      showTray,
      trayLeaves,
      onBack: hasOnBack ? () => backRef.current?.() : undefined,
      night,
      footer:
        hasFooter && label !== undefined && state !== undefined
          ? {
              label,
              state,
              haptic,
              liftWithKeyboard: liftWithKeyboard || undefined,
              onPress: () => pressRef.current?.(),
              link:
                linkLabel !== undefined
                  ? { label: linkLabel, onPress: () => linkRef.current?.() }
                  : undefined,
            }
          : null,
    });
  }, [
    publish,
    owner,
    showBack,
    showTray,
    trayLeaves,
    hasOnBack,
    night,
    hasFooter,
    label,
    state,
    haptic,
    linkLabel,
    liftWithKeyboard,
  ]);

  useLayoutEffect(() => {
    if (!unpublish) return;
    return () => unpublish(owner);
  }, [unpublish, owner]);
}

/** The wizard registers its back handler with the host the scene owns. */
export function useRegisterBack(back: () => void): void {
  const host = use(HostCtx);
  const setBack = host?.setBack;
  const backRef = useRef(back);
  useLayoutEffect(() => {
    backRef.current = back;
  });
  useLayoutEffect(() => {
    if (!setBack) return;
    setBack(() => backRef.current());
    return () => setBack(null);
  }, [setBack]);
}

/** The wizard writes the tray: the step on screen's `TrayState`, and a round's landing. */
export function useTrayWriter(): (tray: HostTray) => void {
  const host = use(HostCtx);
  if (!host) throw new Error("useTrayWriter must be used inside a StepHudProvider");
  return host.setTray;
}
