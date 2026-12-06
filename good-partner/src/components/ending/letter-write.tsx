import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from "react-native-reanimated";
import { FullScreenFrame } from "@/components/shell/full-screen-frame";
import { useClip } from "@/components/stage/use-clip";
import { sealCues, sealPose } from "@/components/table/note-pose";
import { sealView } from "@/components/table/seal-view";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Envelope } from "@/components/ui/envelope";
import { Icon } from "@/components/ui/icon";
import { Link, LinkRow } from "@/components/ui/link";
import { Notice } from "@/components/ui/notice";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useCopy } from "@/hooks/use-copy";
import { useLetter } from "@/hooks/use-letter";
import { useProfile } from "@/hooks/use-profile";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors } from "@/theme";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { letterLimit, letterOk } from "@/utils/loop/paywall";
import { LetterField, useNoteLean } from "./letter-field";
import { GUARD, LEAN, SEAL } from "./motion";
import { NotePaper } from "./note-paper";
import { letterLength } from "./rules";

const CUES = sealCues(SEAL);

type Phase = "writing" | "sealing" | "sealed";

/**
 * The sealed letter (14 §4.1), right after the first purchase a user ever makes: write up to the limit on the note
 * card and Seal it, or Skip. Either way it is never asked again. No way back: hardware back does nothing (the host
 * swallows it and the frame has no close).
 */
export function LetterWrite({ onDone }: { onDone(): void }): ReactNode {
  return <LetterWriteContent onDone={onDone} />;
}

/**
 * The letter's screen. `initialText` and `initialPhase` (the gallery) open it written or sealed. `onDone` is called
 * once: after a successful seal or skip, or at once when the letter had already been asked when it first read.
 */
export function LetterWriteContent({
  onDone,
  initialText,
  initialPhase = "writing",
}: {
  onDone(): void;
  initialText?: string;
  initialPhase?: "writing" | "sealed";
}): ReactNode {
  const letter = useLetter();
  const profile = useProfile();
  const sl = useCopy().paywall.sealedLetter;
  const continueCta = useCopy().chrome.continueCta;
  const reduced = useReduceMotion();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const limit = letterLimit(sl.limit);

  const [text, setText] = useState(initialText ?? "");
  const [phase, setPhase] = useState<Phase>(initialPhase);
  const [focused, setFocused] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [skipping, setSkipping] = useState(false);
  // Read once, the first time the profile answers: a seal or a skip sets it and refetches, which must not cut the
  // scene short or hand back twice (review 4).
  const [askedAtStart, setAskedAtStart] = useState<boolean | null>(null);
  const loaded = profile.data !== undefined || profile.isError;
  if (askedAtStart === null && loaded) setAskedAtStart(letter.asked);

  const lean = useNoteLean(focused);
  const mix = useSharedValue(initialPhase === "sealed" ? 1 : 0);
  const write = useRef<Promise<void> | null>(null);
  /** Which seal the callbacks belong to: a failure of an earlier one is ignored. */
  const run = useRef(0);
  const handed = useRef(false);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scene = useRef<View>(null);
  const scroll = useRef<ScrollView>(null);
  const body = useRef<View>(null);
  const cardBox = useRef<View>(null);
  const { height: screenH } = useWindowDimensions();
  /** The sealed envelope rests at the middle of the screen (spec 14 §4.1, the lab's `full bare` `mid`, which has no
   *  foot): `shift` moves it there from the body's middle (the footer keeps its room, faded), and `travel` is how far
   *  the folding card goes from its own middle to it. `SEAL.fold.y` until measured. */
  const shift = useSharedValue(0);
  const travel = useSharedValue(SEAL.fold.y);
  /** Measures both: on the body's layout (the keyboard going down moves it), and at the press. */
  const aim = () => {
    body.current?.measureInWindow((_bx, by, _bw, bh) => {
      if (bh > 0) shift.set(screenH / 2 - (by + bh / 2));
    });
    cardBox.current?.measureInWindow((_cx, cy, _cw, ch) => {
      if (ch > 0) travel.set(screenH / 2 - (cy + ch / 2));
    });
  };
  const envelopeLayer = useAnimatedStyle(() => ({ transform: [{ translateY: shift.get() }] }));

  // The keyboard up over a field with focus: the card's end and the count come into view above it (the frame has
  // already lifted the foot and shrunk the body).
  useEffect(() => {
    if (!focused) return;
    const sub = Keyboard.addListener("keyboardDidShow", () => scroll.current?.scrollToEnd({ animated: true }));
    return () => sub.remove();
  }, [focused]);

  const clearHold = () => {
    if (hold.current) clearTimeout(hold.current);
    hold.current = null;
  };
  useEffect(() => clearHold, []);

  const done = () => {
    if (handed.current) return;
    handed.current = true;
    onDone();
  };

  /** The write, then on. A failed write is `fail`'s, from the write's own rejection. */
  const finish = async () => {
    const mine = run.current;
    clearHold();
    try {
      await write.current;
    } catch {
      return;
    }
    if (mine === run.current) done();
  };

  const clip = useClip({
    duration: SEAL.go,
    cues: CUES.cues,
    freezes: CUES.freezes,
    peaks: ["seal"],
    guardMs: GUARD,
    startAtEnd: initialPhase === "sealed",
    onCue: (id) => {
      if (id === "seal") {
        haptics.thud();
        setPhase((p) => (p === "sealing" ? "sealed" : p));
        AccessibilityInfo.announceForAccessibility(sl.envelope);
      } else if (id === "go") void finish();
    },
  });
  const t = clip.t;

  // The sealed scene takes focus once it is mounted: under Reduce Motion the `seal` cue fires inside the press,
  // before the scene's button exists, so the cue cannot move it.
  useEffect(() => {
    if (phase === "sealed" && scene.current) AccessibilityInfo.sendAccessibilityEvent(scene.current, "focus");
  }, [phase]);

  // Already asked when it first read: on at once, drawing nothing.
  useEffect(() => {
    if (askedAtStart !== true || handed.current) return;
    handed.current = true;
    onDone();
  }, [askedAtStart, onDone]);

  const fail = (mine: number) => {
    if (mine !== run.current) return;
    run.current += 1;
    clearHold();
    clip.halt();
    mix.set(withTiming(0, { duration: SEAL.back, easing: Motion.easing.out }));
    haptics.warn();
    setNotice(sl.sealError);
    setPhase("writing");
  };

  const ok = letterOk(text, limit);

  const seal = () => {
    if (phase !== "writing" || skipping || !ok) return;
    aim();
    Keyboard.dismiss();
    run.current += 1;
    const mine = run.current;
    setNotice(null);
    setPhase("sealing");
    const w = letter.seal(text.trim());
    write.current = w;
    w.catch(() => fail(mine));
    if (reduced) {
      // Reduce Motion: a cross-fade to the sealed rest, `thud` at the peak, held, then on.
      mix.set(withTiming(1, { duration: Motion.reduce.fade }));
      hold.current = setTimeout(() => void finish(), Motion.reduce.fade + SEAL.reducedHold);
    } else mix.set(1);
    clip.play();
  };

  const skip = async () => {
    if (phase !== "writing" || skipping) return;
    setSkipping(true);
    setNotice(null);
    try {
      await letter.skip();
      done();
    } catch {
      haptics.warn();
      setNotice(sl.skipError);
    } finally {
      setSkipping(false);
    }
  };

  /** A press on the sealed scene goes on at once, past the guard; an unfired `seal` fires first. */
  const pressScene = () => {
    if (phase === "writing") return;
    if (clip.playing) {
      if (clip.guarded()) return;
      clip.skip();
    }
    void finish();
  };

  const cardStyle = useAnimatedStyle(() => {
    const m = mix.get();
    const pose = sealPose(t.get(), SEAL);
    const v = sealView(m, pose, lean.get(), LEAN);
    return {
      opacity: v.card.opacity,
      // The pose folds the card `fold.y` down; scaled, it ends at the body's middle, on the envelope.
      transform: [
        { translateY: m >= 1 ? pose.card.y * (travel.get() / SEAL.fold.y) : 0 },
        { rotateZ: `${v.card.rz}deg` },
        { scale: v.card.scale },
      ],
    };
  });
  const chromeStyle = useAnimatedStyle(() => ({
    opacity: sealView(mix.get(), sealPose(t.get(), SEAL), lean.get(), LEAN).heading.opacity,
  }));
  const envelope = useDerivedValue(() => sealView(mix.get(), sealPose(t.get(), SEAL), lean.get(), LEAN).envelope);

  const writing = phase === "writing";
  const hidden = writing ? undefined : ("no-hide-descendants" as const);

  if (askedAtStart === true) return null;
  // The profile has not answered yet: the paper, empty.
  if (askedAtStart === null) return <FullScreenFrame>{null}</FullScreenFrame>;

  const foot = (
    <Animated.View
      style={chromeStyle}
      pointerEvents={writing ? "auto" : "none"}
      importantForAccessibility={hidden}
      accessibilityElementsHidden={!writing}
      className="gap-[4px]"
    >
      <Button onPress={seal} haptic="press" disabled={!ok || skipping}>
        {sl.cta}
      </Button>
      <LinkRow>
        <Link tone="quiet" onPress={() => void skip()}>
          {sl.skip}
        </Link>
      </LinkRow>
    </Animated.View>
  );

  return (
    // Sealing and sealed are the lab's `full bare`: no foot, so no rule above the faded one (review 17 M1).
    <FullScreenFrame footer={foot} footerRule={writing}>
      <View
        ref={body}
        className="flex-1"
        onLayout={aim}
      >
        <ScrollView
          ref={scroll}
          scrollEnabled={writing}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          contentContainerClassName="gap-[24px] px-5 pb-6"
          importantForAccessibility={hidden}
          accessibilityElementsHidden={!writing}
        >
          <Animated.View style={chromeStyle} className="gap-[8px]">
            <ThemedText type="display" accessibilityRole="header">
              {sl.title}
            </ThemedText>
            <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
              {sl.body}
            </ThemedText>
          </Animated.View>
          <View ref={cardBox} collapsable={false}>
            <Animated.View style={cardStyle}>
              <NotePaper>
                <LetterField
                  value={text}
                  onChange={setText}
                  limit={limit}
                  editable={writing}
                  onFocusChange={setFocused}
                  accessibilityLabel={sl.title}
                />
              </NotePaper>
            </Animated.View>
          </View>
          <Animated.View style={chromeStyle} className="gap-[12px]">
            <View className="flex-row items-center justify-between px-[4px]">
              <View className="shrink flex-row items-center gap-[6px]">
                <Icon name="lock" size={14} color={Colors[scheme].contentMuted} />
                <ThemedText type="meta" className="shrink">
                  {sl.privacy}
                </ThemedText>
              </View>
              <ThemedText type="meta" accessibilityLiveRegion="polite">
                {fill(sl.count, { count: letterLength(text), limit })}
              </ThemedText>
            </View>
            {notice ? <Notice text={notice} /> : null}
          </Animated.View>
        </ScrollView>
        {/* The envelope rests at the middle of the screen, where the folded card ends. */}
        <Animated.View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="items-center justify-center"
          style={[StyleSheet.absoluteFill, envelopeLayer]}
        >
          <Envelope pose={envelope} label={sl.envelope} />
        </Animated.View>
        {writing ? null : (
          <Pressable
            ref={scene}
            onPress={pressScene}
            accessibilityRole="button"
            accessibilityLabel={sl.envelope}
            accessibilityHint={continueCta}
            style={StyleSheet.absoluteFill}
          />
        )}
      </View>
    </FullScreenFrame>
  );
}
