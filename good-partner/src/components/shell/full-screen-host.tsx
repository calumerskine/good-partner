import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { LetterReturn } from "@/components/ending/letter-return";
import { LetterWrite } from "@/components/ending/letter-write";
import { ProgramMoment } from "@/components/ending/program-moment";
import { PaywallScreen } from "@/components/paywall/paywall-screen";
import { useCoverHud, useModalOverlay } from "@/components/stage/stage";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { useStoreOffer } from "@/hooks/use-store-offer";
import { paywallVariant } from "@/utils/loop/paywall";
import type { PaywallTrigger, PaywallVariant } from "@/utils/loop/types";
import { FULL_SCREEN } from "./motion";
import { useAppNav, useNavInternal, type FullScreen } from "./nav";

type Layer = { id: number; full: FullScreen; leaving: boolean };

const isOver = (f: FullScreen) => f.screen === "paywall" && f.presentation === "over";

/**
 * Raises `nav.full` in the home scene's overlay. It draws no frame: each screen
 * draws its own `FullScreenFrame`. A screen rises in (opacity and `rise`), a
 * replacing one rises over the one below, which goes when the entrance ends,
 * and the last one leaves by the reverse. The soft offer (`over`) is mounted
 * bare: the screen draws its scrim, panel and motion, and it goes the moment
 * `full` changes. While anything is up the HUD is covered, the world is out of
 * the screen reader, and Android's back is swallowed (a screen's own handler,
 * registered later, wins).
 */
export function FullScreenHost() {
  const nav = useAppNav();
  const full = nav.full;
  const [layers, setLayers] = useState<Layer[]>([]);
  const [seen, setSeen] = useState<FullScreen | null>(null);
  const [count, setCount] = useState(0);

  // Render-phase sync from `full` to the layers: the new screen is in the tree on
  // the frame `full` changes.
  if (full !== seen) {
    setSeen(full);
    const kept = layers.filter((l) => !l.leaving && !isOver(l.full));
    if (full === null) {
      setLayers(kept.map((l) => ({ ...l, leaving: true })));
    } else {
      setCount(count + 1);
      setLayers([...kept, { id: count + 1, full, leaving: false }]);
    }
  }

  const up = layers.length > 0;
  useCoverHud(up);
  useModalOverlay(up);
  // A layout effect: every layout effect of a commit runs before any passive one, so the swallow is registered
  // before the screen's own handler (the frame's, or the screen's) even on the commit that raises the first
  // screen, and that later handler wins.
  useLayoutEffect(() => {
    if (!up) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => sub.remove();
  }, [up]);

  if (!up) return null;

  const entered = (id: number) => setLayers((ls) => ls.filter((l) => l.id >= id || l.leaving));
  const left = (id: number) => setLayers((ls) => ls.filter((l) => l.id !== id));

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {layers.map((l) =>
        isOver(l.full) ? (
          <View key={l.id} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
            <Screen full={l.full} />
          </View>
        ) : (
          <Rise key={l.id} leaving={l.leaving} onEntered={() => entered(l.id)} onLeft={() => left(l.id)}>
            <Screen full={l.full} />
          </Rise>
        ),
      )}
    </View>
  );
}

function Rise({
  leaving,
  onEntered,
  onLeft,
  children,
}: {
  leaving: boolean;
  onEntered(): void;
  onLeft(): void;
  children: React.ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const u = useSharedValue(0);
  const done = useRef({ onEntered, onLeft });
  useEffect(() => {
    done.current = { onEntered, onLeft };
  });
  useEffect(() => {
    const end = () => (leaving ? done.current.onLeft() : done.current.onEntered());
    const finish = (finished?: boolean) => {
      "worklet";
      if (finished) scheduleOnRN(end);
    };
    const ms = reduceMotion ? Motion.reduce.fade : leaving ? FULL_SCREEN.outMs : FULL_SCREEN.inMs;
    u.set(
      withTiming(leaving ? 0 : 1, { duration: ms, easing: leaving ? Motion.easing.in : Motion.easing.out }, finish),
    );
  }, [leaving, reduceMotion, u]);
  const style = useAnimatedStyle(() => ({
    opacity: u.get(),
    transform: [{ translateY: reduceMotion ? 0 : (1 - u.get()) * FULL_SCREEN.rise }],
  }));
  return (
    <Animated.View pointerEvents={leaving ? "none" : "auto"} style={[StyleSheet.absoluteFill, style]}>
      {children}
    </Animated.View>
  );
}

/** One screen, wired to the nav. */
function Screen({ full }: { full: FullScreen }) {
  const nav = useAppNav();
  const internal = useNavInternal();
  switch (full.screen) {
    case "paywall":
      return (
        <Paywall
          variant={full.variant}
          trigger={full.trigger}
          presentation={full.presentation}
          onClose={() => nav.closePaywall()}
          onPurchased={() => nav.purchased()}
        />
      );
    case "letterWrite":
      return <LetterWrite onDone={() => nav.closeLetter()} />;
    case "moment":
      return (
        <ProgramMoment
          runId={full.runId}
          onContinue={() => {
            internal.momentSeen(full.runId);
            nav.openEnding();
          }}
        />
      );
    case "letterReturn":
      return (
        <LetterReturn
          onContinue={() => {
            internal.letterOpened();
            nav.openEnding();
          }}
        />
      );
  }
}

/**
 * The paywall with its variant re-read (06 §4.5). The nav fixed the variant at
 * open with the store's `launch` of that moment. When that was `launch` or
 * `standard` while the store offer was still loading, the variant follows the
 * offer, on the facts the nav opened with, and freezes once the offer is
 * `ready` or `none`. The stamp decision stays at open.
 */
function Paywall(p: {
  variant: PaywallVariant;
  trigger: PaywallTrigger;
  presentation: "full" | "over";
  onClose(): void;
  onPurchased(): void;
}) {
  const store = useStoreOffer();
  const facts = useNavInternal().paywallFacts;
  const [follows] = useState(
    () => store.status === "loading" && (p.variant === "launch" || p.variant === "standard") && facts !== null,
  );
  const [frozen, setFrozen] = useState<PaywallVariant | null>(null);
  let variant = p.variant;
  if (follows && facts) {
    const now = paywallVariant({ trigger: p.trigger, launch: store.launch, firstSeenOn: facts.firstSeenOn, key: facts.key });
    if (store.status !== "loading" && frozen === null) setFrozen(now);
    variant = frozen ?? now;
  }
  return (
    <PaywallScreen variant={variant} presentation={p.presentation} onClose={p.onClose} onPurchased={p.onPurchased} />
  );
}
