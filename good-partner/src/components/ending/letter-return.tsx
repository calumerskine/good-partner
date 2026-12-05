import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from "react-native-reanimated";
import { longDate } from "@/components/me/me-model";
import { FullScreenFrame } from "@/components/shell/full-screen-frame";
import { useClip } from "@/components/stage/use-clip";
import { arrivePose, openCues, openPose } from "@/components/table/note-pose";
import { riseAt } from "@/components/table/program-pose";
import { objectType, ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Envelope } from "@/components/ui/envelope";
import { Icon } from "@/components/ui/icon";
import { OnNavyProvider } from "@/components/ui/navy";
import { Notice } from "@/components/ui/notice";
import { Motion } from "@/constants/motion";
import { useCopy } from "@/hooks/use-copy";
import { useLetter } from "@/hooks/use-letter";
import { useProfile } from "@/hooks/use-profile";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors } from "@/theme";
import type { Instant } from "@/types/domain";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { BACK, OPEN, OPEN_HEAD } from "./motion";
import { NotePaper } from "./note-paper";

/** The paper on the night ground keeps its light values in both themes (the ground is the same in both). */
const PAPER = Colors.light;

type Phase = "back" | "opening" | "open";

/**
 * The sealed letter, back at the end of the program (14 §4.3), on the night ground: the envelope the user sealed,
 * which they open themselves (the button or a press on it); the note comes out under the day it was written and
 * the question it answered. It is stamped opened, and from then on it is the Me tab's to show.
 */
export function LetterReturn({ onContinue }: { onContinue(): void }): ReactNode {
  return <LetterReturnContent onContinue={onContinue} />;
}

/**
 * The letter's screen. `initialPhase` (the gallery) opens it opened. `onContinue` is called once: after
 * `markOpened` has succeeded, or at once when there was no letter when it first read.
 */
export function LetterReturnContent({
  onContinue,
  initialPhase = "back",
}: {
  onContinue(): void;
  initialPhase?: "back" | "open";
}): ReactNode {
  const letter = useLetter();
  const profile = useProfile();
  const copy = useCopy();
  const sl = copy.paywall.sealedLetter;
  const pe = copy.today.programEnd;
  const reduced = useReduceMotion();

  // Read once, the first time the profile answers: `markOpened` sets `openedAt` and refetches, which must not
  // jump the scene to its end or hand back twice.
  const [start, setStart] = useState<{ text: string | null; sealedAt: Instant | null } | null>(null);
  const [phase, setPhase] = useState<Phase>(initialPhase === "open" ? "open" : "back");
  const [footShown, setFootShown] = useState(initialPhase === "open");
  if (start === null && (profile.data !== undefined || profile.isError)) {
    setStart({ text: letter.text, sealedAt: letter.sealedAt });
    if (letter.openedAt !== null) {
      setPhase("open");
      setFootShown(true);
    }
  }
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handed = useRef(false);
  const marking = useRef<Promise<void> | null>(null);
  const arrived = useRef(false);
  const envelopeButton = useRef<View>(null);
  const dateLine = useRef<Text>(null);
  /** 1 once the opening has begun: the envelope then follows the opening's clock. */
  const opening = useSharedValue(initialPhase === "open" ? 1 : 0);
  /** Reduce Motion's cross-fade to the opened rest. */
  const reveal = useSharedValue(1);
  /** The scene's height and the note's middle in it: the envelope sits at the scene's middle, the note rests in the
   *  stack under the title, so the note comes out from the envelope's place and rises into the stack. */
  const sceneH = useSharedValue(0);
  const noteMid = useSharedValue(0);

  const arrive = useClip({ duration: BACK.at + BACK.ms, startAtEnd: initialPhase === "open" });
  const open = useClip({
    duration: OPEN.end,
    cues: openCues(OPEN),
    startAtEnd: initialPhase === "open",
    onCue: (id) => {
      if (id !== "foot") return;
      setFootShown(true);
    },
    onEnd: () => {
      // A skip and Reduce Motion fire no `foot`: the end brings Continue too.
      setPhase("open");
      setFootShown(true);
    },
  });

  const text = start?.text ?? null;
  const hasLetter = start !== null && text !== null;

  // No letter when it first read: on at once, drawing nothing.
  useEffect(() => {
    if (start === null || start.text !== null || handed.current) return;
    handed.current = true;
    onContinue();
  }, [start, onContinue]);

  // The envelope lands once, and a screen reader starts on it.
  useEffect(() => {
    if (!hasLetter || phase !== "back" || arrived.current) return;
    arrived.current = true;
    arrive.play();
    if (envelopeButton.current) AccessibilityInfo.sendAccessibilityEvent(envelopeButton.current, "focus");
  }, [hasLetter, phase, arrive]);

  // Focus goes to the date line once the letter is open, however it got there: the end of the scene, a skip, Reduce
  // Motion's fade (which fires no `foot`), or a letter already opened. The phase is the path that always runs.
  const focusedOpen = useRef(false);
  useEffect(() => {
    if (phase !== "open" || focusedOpen.current || !dateLine.current) return;
    focusedOpen.current = true;
    AccessibilityInfo.sendAccessibilityEvent(dateLine.current, "focus");
  });

  // Opened before this screen first read (or opened in the gallery): at rest, no scene.
  const rested = useRef(initialPhase === "open");
  useEffect(() => {
    if (phase !== "open" || rested.current) return;
    rested.current = true;
    opening.set(1);
    if (!open.playing) open.skip();
  }, [phase, open, opening]);

  const envelope = useDerivedValue(() =>
    opening.get() >= 1 ? openPose(open.t.get(), OPEN, Motion.spring.bounce).envelope : arrivePose(arrive.t.get(), BACK),
  );
  const noteStyle = useAnimatedStyle(() => {
    const n = openPose(open.t.get(), OPEN, Motion.spring.bounce).note;
    // The pose's rise (`note.y` px to 0) carries the extra travel from the envelope's middle to the note's rest.
    const travel = sceneH.get() > 0 ? sceneH.get() / 2 - noteMid.get() : 0;
    return {
      opacity: n.opacity * reveal.get(),
      transform: [{ translateY: n.y + travel * (n.y / OPEN.note.y) }, { rotateZ: `${n.rz}deg` }, { scale: n.scale }],
    };
  });
  const headStyle = useAnimatedStyle(() => {
    const p = riseAt(open.t.get(), OPEN.head, OPEN_HEAD.ms, OPEN_HEAD.rise, Motion.bezier.out);
    return { opacity: p.opacity * reveal.get(), transform: [{ translateY: p.y }] };
  });

  const openIt = () => {
    if (phase !== "back" || !hasLetter) return;
    // Kept: Continue awaits it.
    const p = letter.markOpened();
    p.catch(() => undefined);
    marking.current = p;
    setPhase("opening");
    opening.set(1);
    if (reduced) {
      reveal.set(0);
      reveal.set(withTiming(1, { duration: Motion.reduce.fade }));
    }
    open.play();
  };

  const next = async () => {
    if (busy || handed.current) return;
    setBusy(true);
    setNotice(null);
    try {
      try {
        await (marking.current ?? letter.markOpened());
      } catch {
        // Once more before telling the user.
        marking.current = letter.markOpened();
        await marking.current;
      }
      handed.current = true;
      onContinue();
    } catch {
      haptics.warn();
      setNotice(pe.continueError);
    } finally {
      setBusy(false);
    }
  };

  /** A press during the opening lands it at rest. */
  const pressScene = () => {
    if (phase === "opening" && open.playing) open.skip();
  };

  if (start === null) return <FullScreenFrame night>{null}</FullScreenFrame>;
  if (!hasLetter) return null;

  const back = phase === "back";
  const foot = (
    <OnNavyProvider value>
      <View className="gap-[12px]">
        {notice ? <Notice text={notice} /> : null}
        <Button
          onPress={footShown ? () => void next() : openIt}
          loading={busy}
          labelKey={footShown ? "continue" : "open"}
        >
          {footShown ? pe.continueCta : pe.openLetterCta}
        </Button>
      </View>
    </OnNavyProvider>
  );

  return (
    <FullScreenFrame night footer={foot}>
      <OnNavyProvider value>
        {/* The lab's `letterOpenR1`: the date and title, the note card and the lock line stacked from the top, 20
            apart (`.endscene`). The envelope (`letterBackR1`, `mid`) sits at the scene's middle. */}
        <Pressable
          accessible={false}
          onPress={pressScene}
          className="flex-1 gap-[20px] px-5 pb-[8px]"
          onLayout={(e) => sceneH.set(e.nativeEvent.layout.height)}
        >
          <Animated.View
            style={headStyle}
            className="gap-[8px]"
            importantForAccessibility={back ? "no-hide-descendants" : undefined}
            accessibilityElementsHidden={back}
          >
            <ThemedText ref={dateLine} type="overline">
              {start.sealedAt ? fill(pe.letterDate, { date: longDate(start.sealedAt) }) : ""}
            </ThemedText>
            <ThemedText type="display" accessibilityRole="header">
              {sl.title}
            </ThemedText>
          </Animated.View>
          <View
            onLayout={(e) => noteMid.set(e.nativeEvent.layout.y + e.nativeEvent.layout.height / 2)}
          >
            <Animated.View
              style={noteStyle}
              accessible={!back}
              accessibilityLabel={text}
              importantForAccessibility={back ? "no-hide-descendants" : undefined}
              accessibilityElementsHidden={back}
            >
              <NotePaper onNight read>
                <Text className={objectType.letter} style={{ color: PAPER.content }}>
                  {text}
                </Text>
              </NotePaper>
            </Animated.View>
          </View>
          <Animated.View
            style={headStyle}
            className="flex-row items-center gap-[6px] px-[4px]"
            importantForAccessibility={back ? "no-hide-descendants" : undefined}
            accessibilityElementsHidden={back}
          >
            <Icon name="lock" size={14} color={PAPER.navyMuted} />
            <ThemedText type="meta" className="shrink">
              {sl.privacy}
            </ThemedText>
          </Animated.View>
          <View
            pointerEvents={back ? "box-none" : "none"}
            className="items-center justify-center"
            style={StyleSheet.absoluteFill}
            importantForAccessibility={back ? undefined : "no-hide-descendants"}
            accessibilityElementsHidden={!back}
          >
            <Pressable
              ref={envelopeButton}
              onPress={() => {
                if (!back) return;
                haptics.tap();
                openIt();
              }}
              accessibilityRole="button"
              accessibilityLabel={pe.openLetterCta}
              style={{ transform: [{ scale: BACK.scale }] }}
            >
              <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <Envelope pose={envelope} label={sl.envelope} scheme="light" />
              </View>
            </Pressable>
          </View>
        </Pressable>
      </OnNavyProvider>
    </FullScreenFrame>
  );
}
