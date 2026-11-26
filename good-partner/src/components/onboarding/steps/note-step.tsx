import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import {
  AccessibilityInfo,
  Keyboard,
  PixelRatio,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Rise } from "@/components/animation";
import { NoteCard, useNoteLean } from "@/components/onboarding/note-card";
import { plateCompact } from "@/components/onboarding/rounds";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useStepHud } from "@/components/onboarding/step-hud";
import { useStepMotion } from "@/components/onboarding/step-motion";
import { useClip } from "@/components/stage/use-clip";
import { Deck, DECK_CARD } from "@/components/table/deck";
import { exchangePose, headingLeave, sealPose } from "@/components/table/note-pose";
import { QuestionCard } from "@/components/table/question-card";
import { sealView } from "@/components/table/seal-view";
import { ThemedText } from "@/components/themed-text";
import { Envelope, ENVELOPE } from "@/components/ui/envelope";
import { Copy } from "@/constants/copy";
import { Motion } from "@/constants/motion";
import { useOnboardingFlow } from "@/hooks/use-onboarding-steps";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { fill } from "@/utils/fill";
import { NOTE_AT_KEY, noteCounter, noteFooter } from "@/utils/onboarding/note";
import type { StepScreenProps } from "../step-types";

const NOTE = Motion.note;
const SEAL = NOTE.seal;
const EXCHANGE = NOTE.exchange;
/** Where the exchange aims before its deck is measured: where the envelope is. */
const IN_PLACE = { dx: 0, dy: 0, scale: 1 };
/** An off-card piece that is not leaving. */
const STAYS = { opacity: 1, x: 0 };

type Box = { x: number; y: number; w: number; h: number };

const measure = (ref: RefObject<View | null>) =>
  new Promise<Box | null>((resolve) => {
    const node = ref.current;
    if (!node) {
      resolve(null);
      return;
    }
    node.measureInWindow((x, y, w, h) => resolve(w > 0 && h > 0 ? { x, y, w, h } : null));
  });
const TITLE_CUE = "title";
/** The note's footer rides the keyboard; its body leaves its own keyboard insets off (`keyboardPlan`). */
const RIDES_KEYBOARD = true;

/**
 * "Sealed" (§6.5 at `titleAt`): `content-rise` from the moment it mounts —
 * 12 px low, up over `duration.base`, ease-out. Reduce Motion: the Fade form.
 */
function SealedTitle({ text }: { text: string }) {
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(
      withTiming(1, {
        duration: reduceMotion ? Motion.reduce.fade : Motion.duration.base,
        easing: Motion.easing.out,
      }),
    );
  }, [reduceMotion, progress]);
  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: reduceMotion ? 0 : (1 - progress.get()) * Motion.distance.rise }],
  }));
  return (
    <Animated.View style={style}>
      <ThemedText type="heading" accessibilityRole="header">
        {text}
      </ThemedText>
    </Animated.View>
  );
}

/**
 * The quiz's open-text question, as the note (§6.5): lined card stock the
 * player may write on — optional (Decision 1). The footer says "Skip" until
 * the field holds non-space text, then "Seal it" (`noteFooter`).
 *
 * **Skip** clears the note and its seal time and goes on. **Seal it**
 * dismisses the keyboard, stamps the seal time (`openTextAt`, Decision 4),
 * makes the field read-only and relabels the footer "See what we found" on
 * the same render; then the seal plays on its own clip (`sealPose`, 860 ms):
 * the heading leaves, the card folds into the envelope, the flap shuts, the
 * disc presses in and stays down, and "Sealed" rises. A footer press before
 * the end snaps the seal and goes on. No haptic of its own: the `tap` is the
 * footer's, and the disc's contact is an arrival.
 *
 * **Back while sealed** is the step's (Decision 9: `StepHud.onBack`, published
 * only while sealed): a cross-fade to the writing state with the text intact.
 * Back again is the wizard's. The sealed flag is never stored, so a relaunch,
 * or back from the results, arrives writing (§6.9, Decision 3).
 *
 * Reduce Motion: the seal is a 100 ms cross-fade to the sealed envelope with
 * the disc pressed in (§6.8); back is the same fade the other way.
 *
 * **The exchange** (§6.6): leaving sealed for the scores (`StepMotion.exchange`),
 * the card is not thrown. The envelope flies to this step's own deck on the
 * wizard's clock (`exchangePose`), shrinking to a deck card and turning to its
 * 9°, gone by `exchange.ms` (Decision 7: into the deck's centre, fading over
 * its last part); "Sealed" goes with it. The scores' deck gives as it takes
 * it. Reduce Motion: the whole outgoing note fades as the scores fade in
 * (`StepLayer`).
 *
 * Privacy: the note is never logged or reported.
 */
export function NoteStepScreen({
  step,
  answers,
  onAnswer,
  onNext,
  isFirst,
  questionsLeft = 0,
  capture,
}: StepScreenProps) {
  const quizCopy = useOnboardingFlow().data?.quizMessages;
  const copy = {
    skip: quizCopy?.noteSkip ?? Copy.quiz.noteSkip,
    seal: quizCopy?.noteSeal ?? Copy.quiz.noteSeal,
    next: quizCopy?.noteNext ?? Copy.quiz.noteNext,
    counter: quizCopy?.noteCounter ?? Copy.quiz.noteCounter,
    sealed: quizCopy?.noteSealedTitle ?? Copy.quiz.noteSealedTitle,
    envelope: quizCopy?.noteEnvelope ?? Copy.quiz.noteEnvelope,
  };

  const quiz = step._type === "quizStep" ? step : undefined;
  const question = quiz && quiz.part !== "preamble" ? quiz.questions[0] : undefined;
  const key = question?.key;
  const raw = key ? answers[key] : undefined;
  const text = typeof raw === "string" ? raw : "";

  // A short screen or large type (§7): the smaller card, decided once at mount.
  const screen = useWindowDimensions();
  const [compact] = useState(() => plateCompact(screen, PixelRatio.getFontScale()));

  // The gallery can mount the step already sealed (`capture`): the seal at rest.
  const [atRest] = useState(() => capture?.sealed === true);
  const [sealed, setSealed] = useState(atRest);
  const [focused, setFocused] = useState(false);
  // "Sealed" is mounted from the seal's `titleAt` on (it rises as it mounts).
  const [titled, setTitled] = useState(atRest);
  const deckRef = useRef<View>(null);
  const envelopeBox = useRef<View>(null);

  // Leaving sealed for the scores: the envelope trades into the deck.
  const motion = useStepMotion();
  const exchanging =
    sealed && motion?.role === "out" && motion.exchange === true && !motion.reduced;
  const notMoving = useSharedValue(0);
  const moveT = motion?.t ?? notMoving;
  // Thrown or undrawn (Skip, back to the blind spot), the outgoing note is
  // drawn above the incoming step at full opacity, so what sits off the card
  // (heading, counter, "Sealed") leaves with it: the seal's heading exit leg,
  // on the move's clock. Reduce Motion: the layer cuts or fades the step.
  const leaves = motion?.role === "out" && !exchanging && !motion.reduced;
  const offCard = useDerivedValue(() => (leaves ? headingLeave(moveT.get(), SEAL) : STAYS));
  // The deck's centre, size and angle as seen from the envelope, once measured.
  const toDeck = useSharedValue<{ dx: number; dy: number; scale: number } | null>(null);

  // The wizard's `onNext`, from the latest render; and the guard that stops a
  // double press moving the wizard on twice.
  const advanced = useRef(false);
  const onNextRef = useRef(onNext);
  useLayoutEffect(() => {
    onNextRef.current = onNext;
  });

  const clip = useClip({
    duration: SEAL.end,
    startAtEnd: atRest,
    cues: [{ at: SEAL.titleAt, id: TITLE_CUE }],
    // A snapped seal, and Reduce Motion's, still show the title.
    peaks: [TITLE_CUE],
    onCue: (id) => {
      if (id === TITLE_CUE) setTitled(true);
    },
  });
  // 1 while the seal is shown, 0 while writing; between, the cross-fade
  // (Reduce Motion's seal, and back from sealed) — `sealView`.
  const mix = useSharedValue(atRest ? 1 : 0);
  const lean = useNoteLean(focused && !sealed);
  const view = useDerivedValue(() =>
    sealView(mix.get(), sealPose(clip.t.get(), SEAL), lean.get(), NOTE.tilt),
  );
  const fold = useDerivedValue(() => view.get().card);
  const envelope = useDerivedValue(() =>
    exchanging
      ? exchangePose(moveT.get(), EXCHANGE, toDeck.get() ?? IN_PLACE)
      : view.get().envelope,
  );
  const headingStyle = useAnimatedStyle(() => {
    const h = view.get().heading;
    const l = offCard.get();
    return { opacity: h.opacity * l.opacity, transform: [{ translateX: h.x + l.x }] };
  });
  // "Sealed" goes as the envelope does: it names what is leaving.
  const titleStyle = useAnimatedStyle(() => {
    const l = offCard.get();
    return {
      opacity: view.get().title * (exchanging ? envelope.get().opacity : 1) * l.opacity,
      transform: [{ translateX: l.x }],
    };
  });

  // Measured as the move starts (the envelope has rested since the seal), as
  // a card going back to the deck is (`QuestionCard`): the deck's anchor is
  // its stack's centre, unturned; a deck card is `DECK_CARD.w` wide.
  useEffect(() => {
    if (!exchanging) return;
    void Promise.all([measure(envelopeBox), measure(deckRef)]).then(([env, deck]) => {
      if (!env || !deck) return;
      toDeck.set({
        dx: deck.x + deck.w / 2 - (env.x + env.w / 2),
        dy: deck.y + deck.h / 2 - (env.y + env.h / 2),
        scale: DECK_CARD.w / ENVELOPE.w,
      });
    });
  }, [exchanging, toDeck]);
  // The counter goes with the card's words.
  const counterStyle = useAnimatedStyle(() => {
    const c = view.get().card;
    const l = offCard.get();
    return { opacity: c.text * c.opacity * l.opacity, transform: [{ translateX: l.x }] };
  });

  const skip = () => {
    if (advanced.current || !key) return;
    advanced.current = true;
    Keyboard.dismiss();
    onAnswer(key, "");
    onAnswer(NOTE_AT_KEY, null);
    onNextRef.current();
  };

  const seal = () => {
    Keyboard.dismiss();
    onAnswer(NOTE_AT_KEY, new Date().toISOString());
    setSealed(true);
    setTitled(false);
    setFocused(false);
    cancelAnimation(mix);
    // `play` puts the clock at 0 first (at the end at once under Reduce
    // Motion), so the pose is the writing state the frame the seal shows.
    clip.play();
    mix.set(clip.reduced ? withTiming(1, { duration: Motion.reduce.fade }) : 1);
    AccessibilityInfo.announceForAccessibility(copy.sealed);
  };

  const next = () => {
    if (advanced.current) return;
    advanced.current = true;
    // Input never waits on the seal: it lands at its end and the wizard goes on.
    clip.skip();
    cancelAnimation(mix);
    mix.set(1);
    onNextRef.current();
  };

  const unseal = () => {
    setSealed(false);
    clip.skip();
    cancelAnimation(mix);
    mix.set(
      withTiming(0, { duration: clip.reduced ? Motion.reduce.fade : Motion.duration.fast }),
    );
  };

  const action = noteFooter(text, sealed);

  useStepHud({
    showBack: !isFirst,
    showTray: true,
    night: false,
    onBack: sealed ? unseal : undefined,
    footer: question
      ? {
          label: action === "skip" ? copy.skip : action === "seal" ? copy.seal : copy.next,
          state: "ready",
          onPress: action === "skip" ? skip : action === "seal" ? seal : next,
          liftWithKeyboard: RIDES_KEYBOARD,
        }
      : null,
  });

  if (!question || !key) return null;

  const left = noteCounter(text, NOTE.max, NOTE.counterAt);

  return (
    <ScreenShell
      deck={<Deck count={questionsLeft} anchorRef={deckRef} />}
      keepEndInView={focused && !sealed}
      footerRidesKeyboard={RIDES_KEYBOARD}
    >
      {/* The heading is off the card (the card holds the field): it arrives as
          content, while the card is drawn. */}
      <Rise index={0}>
        <Animated.View
          style={headingStyle}
          accessibilityElementsHidden={sealed}
          importantForAccessibility={sealed ? "no-hide-descendants" : "auto"}
        >
          <View className="gap-[4px]">
            <ThemedText type="heading" accessibilityRole="header">
              {question.title}
            </ThemedText>
            {question.subtext ? (
              <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
                {question.subtext}
              </ThemedText>
            ) : null}
          </View>
        </Animated.View>
        {titled ? (
          <Animated.View
            pointerEvents="none"
            className="absolute inset-x-0 top-0"
            style={titleStyle}
            accessibilityElementsHidden={!sealed}
            importantForAccessibility={sealed ? "auto" : "no-hide-descendants"}
          >
            <SealedTitle text={copy.sealed} />
          </Animated.View>
        ) : null}
      </Rise>
      <View>
        <QuestionCard
          deckRef={deckRef}
          stock="note"
          focused={focused && !sealed}
          fold={fold}
          still={exchanging}
        >
          <NoteCard
            value={text}
            onChange={(v) => onAnswer(key, v)}
            placeholder={question.placeholder}
            editable={!sealed}
            onFocusChange={setFocused}
            compact={compact}
            accessibilityLabel={question.title}
          />
        </QuestionCard>
        {/* The envelope takes the card's place: centred on it, where it folds to. */}
        <View
          ref={envelopeBox}
          collapsable={false}
          pointerEvents="none"
          className="absolute inset-0 items-center justify-center"
          accessibilityElementsHidden={!sealed}
          importantForAccessibility={sealed ? "auto" : "no-hide-descendants"}
        >
          <Envelope pose={envelope} label={copy.envelope} />
        </View>
      </View>
      {left !== null ? (
        <Animated.View
          style={counterStyle}
          className="self-end"
          accessibilityElementsHidden={sealed}
          importantForAccessibility={sealed ? "no-hide-descendants" : "auto"}
        >
          <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
            {fill(copy.counter, { n: left })}
          </ThemedText>
        </Animated.View>
      ) : null}
    </ScreenShell>
  );
}
