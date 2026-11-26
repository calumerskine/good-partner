import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AccessibilityInfo, PixelRatio, useWindowDimensions, View, type Text } from "react-native";
import { Rise } from "@/components/animation";
import { MetaChip } from "@/components/onboarding/program-meta";
import { RoundPlate } from "@/components/onboarding/round-plate";
import { plateCompact, plateLabel, withDone } from "@/components/onboarding/rounds";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useStepHud } from "@/components/onboarding/step-hud";
import { stepTakesPick, useStepMotion, useStepSettled } from "@/components/onboarding/step-motion";
import { Deck } from "@/components/table/deck";
import { QuestionCard } from "@/components/table/question-card";
import { ThemedText } from "@/components/themed-text";
import { Card } from "@/components/ui/card";
import { DimensionToken } from "@/components/ui/dimension-token";
import { Icon } from "@/components/ui/icon";
import { Copy } from "@/constants/copy";
import { Motion } from "@/constants/motion";
import { useChrome } from "@/hooks/use-app-config";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useOnboardingFlow } from "@/hooks/use-onboarding-steps";
import { useScreenReader } from "@/hooks/use-screen-reader";
import { Colors } from "@/theme";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { SelectOneInput } from "../inputs/select-one-input";
import { SelectManyInput } from "../inputs/select-many-input";
import { NumberInput } from "../inputs/number-input";
import { TextInput } from "../inputs/text-input";
import type { StepScreenProps } from "../step-types";
import { NoteStepScreen } from "./note-step";
import type { OnboardingQuestion } from "@/utils/sanity/types/onboarding";

type QuizMessages = {
  selectOneError: string;
  selectManyError: string;
  numberError: string;
  textError: string;
};

function validateAnswer(
  question: OnboardingQuestion,
  value: any,
  messages: QuizMessages,
): string | null {
  // The note is optional (Decision 1): "Skip" is a way on, never an error.
  if (question.isOpenText) return null;
  switch (question.type) {
    case "select_one":
      return typeof value === "string" && value.length > 0
        ? null
        : messages.selectOneError;
    case "select_many":
      return Array.isArray(value) && value.length > 0
        ? null
        : messages.selectManyError;
    case "number":
      return typeof value === "number" && isFinite(value)
        ? null
        : messages.numberError;
    case "text":
      return typeof value === "string" && value.trim().length > 0
        ? null
        : messages.textError;
    default:
      return null;
  }
}

function QuestionInput({
  question,
  value,
  onChange,
  numberPlaceholder,
  error,
}: {
  question: OnboardingQuestion;
  value: any;
  onChange: (v: any) => void;
  numberPlaceholder: string;
  error: string | null;
}) {
  switch (question.type) {
    case "select_one":
      return (
        <SelectOneInput
          options={question.options ?? []}
          value={value}
          onChange={onChange}
        />
      );
    case "select_many":
      return (
        <SelectManyInput
          options={question.options ?? []}
          value={value ?? []}
          onChange={onChange}
        />
      );
    case "number":
      return (
        <NumberInput
          value={value}
          onChange={onChange}
          placeholder={question.placeholder ?? numberPlaceholder}
          error={error ?? undefined}
        />
      );
    case "text":
      return (
        <TextInput
          value={value}
          onChange={onChange}
          placeholder={question.placeholder}
          error={error ?? undefined}
        />
      );
    default:
      return null;
  }
}

/** `field-error` for an option group: the warning glyph and the message, under the answers. */
function OptionsError({ message }: { message: string }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View className="flex-row items-center gap-[6px]">
      <Icon name="warn" size={16} color={Colors[scheme].danger} />
      <ThemedText
        type="caption"
        role="alert"
        className="shrink text-danger dark:text-danger-dark"
      >
        {message}
      </ThemedText>
    </View>
  );
}

/**
 * A quiz screen: the preamble, or one question drawn as a card on the table
 * with the program's deck at the top-right edge. The back icon and the bar
 * are the HUD's; so is Continue, which stays in the footer, dimmed until the
 * question is answered.
 *
 * `select_one` moves on by itself `Motion.delay.advance` after a pick that
 * changed the answer (`quiz-auto-advance`), unless a screen reader is on:
 * then Continue is the only way on.
 *
 * A round's card (§4) sits under its plate, in a hand: card 1 with card 2
 * peeking behind it, and the pips. Its last card is thrown quickly (§6.3), the
 * plate's token flying to the tray as it goes (the wizard's carry).
 *
 * The open-text question is the note (§6.5), a screen of its own
 * (`NoteStepScreen`): lined paper, its own footer, and the seal.
 */
export function QuizStepScreen(props: StepScreenProps) {
  const { step } = props;
  const question =
    step._type === "quizStep" && step.part !== "preamble" ? step.questions[0] : undefined;
  return question?.isOpenText ? <NoteStepScreen {...props} /> : <QuizCardScreen {...props} />;
}

function QuizCardScreen({
  step,
  answers,
  onAnswer,
  onNext,
  isFirst,
  dimensions,
  questionsLeft = 0,
  doneName,
}: StepScreenProps) {
  const chrome = useChrome();
  // Flow-level, not per step: the same strings on every quiz screen.
  const quizCopy = useOnboardingFlow().data?.quizMessages;
  const screenReader = useScreenReader();
  const motion = useStepMotion();
  const settled = useStepSettled();

  // Aliased so every hook below stays unconditional — an early return before
  // them would change the hook order between renders.
  const quiz = step._type === "quizStep" ? step : undefined;
  const isPreamble = quiz?.part === "preamble";
  const question = quiz && !isPreamble ? quiz.questions[0] : undefined;
  const value = question ? answers[question.key] : undefined;
  const round = question ? step.round : undefined;
  const dimension = round ? dimensions.find((d) => d.id === round.dimension) : undefined;
  const lastOfRound = round !== undefined && round.card === round.of - 1;

  // One line on a short screen or at large type (§7): decided once, at mount,
  // so the plate never jumps.
  const screen = useWindowDimensions();
  const [compact] = useState(() => plateCompact(screen, PixelRatio.getFontScale()));
  const doneCopy = { done: quizCopy?.trayDone ?? Copy.quiz.trayDone };

  // With a screen reader on, a round's first card sends focus to its plate
  // (which says which round just ended), then the question follows; card 2,
  // and the blind spot after round 6, to the question (§5, §6.1–6.2). Once
  // the move that brought the card has ended.
  const plateRef = useRef<View>(null);
  const headingRef = useRef<Text>(null);
  const focused = useRef(false);
  const takesFocus = round !== undefined || doneName !== undefined;
  const toPlate = round?.card === 0 && dimension !== undefined;
  useEffect(() => {
    if (!settled || !screenReader || !takesFocus || focused.current) return;
    focused.current = true;
    const node = toPlate ? plateRef.current : headingRef.current;
    if (node) AccessibilityInfo.sendAccessibilityEvent(node, "focus");
  }, [settled, screenReader, takesFocus, toPlate]);

  const [error, setError] = useState<string | null>(null);
  // The deck's centre: the question card is drawn from it and goes back to it.
  const deckRef = useRef<View>(null);

  // The auto-advance timer, and the guard that stops a timer and a Continue
  // (or two timers) both moving the wizard on.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const advanced = useRef(false);
  // The wizard's `onNext` reads the answers it closed over, so the timer must
  // call the one from the render after the pick, not the one it was set in.
  const onNextRef = useRef(onNext);
  useLayoutEffect(() => {
    onNextRef.current = onNext;
  });
  // Unmount (a back press, or any other way off this step) clears the timer.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const messages: QuizMessages = {
    selectOneError: quizCopy?.selectOneError ?? Copy.quiz.selectOneError,
    selectManyError: quizCopy?.selectManyError ?? Copy.quiz.selectManyError,
    numberError: quizCopy?.numberError ?? Copy.quiz.numberError,
    textError: quizCopy?.textError ?? Copy.quiz.textError,
  };
  const invalid = question ? validateAnswer(question, value, messages) : null;

  const advance = () => {
    if (advanced.current) return;
    advanced.current = true;
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    onNextRef.current();
  };

  const handleAnswer = (next: any) => {
    if (!question) return;
    // A touch on an incoming card before it is halfway in only snaps the
    // move (§6 input rule): the pick does not land.
    const pick = question.type === "select_one" || question.type === "select_many";
    if (pick && !stepTakesPick(motion)) return;
    const changed = next !== value;
    onAnswer(question.key, next);
    setError(null);
    // A pick of the answer already chosen (say, after coming back) starts no
    // timer: Continue is the way on from there.
    if (question.type !== "select_one" || !changed || screenReader) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(advance, Motion.delay.advance);
  };

  // A dimmed Continue still presses (PAT-3): it shows why, and warns.
  const handleContinue = () => {
    if (invalid) {
      setError(invalid);
      haptics.warn();
      AccessibilityInfo.announceForAccessibility(invalid);
      return;
    }
    advance();
  };

  useStepHud({
    showBack: !isFirst,
    // Every quiz screen, preamble and relationship cards included: the tray
    // never changes shape mid-quiz (§5). `quiz.showProgressBar` is no longer read.
    showTray: true,
    night: false,
    footer: quiz
      ? isPreamble
        ? {
            label: quiz.preamble?.ctaText || chrome.continueCta,
            state: "ready",
            onPress: advance,
          }
        : {
            label: quiz.controlsConfig?.ctaLabel || chrome.continueCta,
            state: invalid ? "dimmed" : "ready",
            onPress: handleContinue,
          }
      : null,
  });

  if (!quiz) return null;

  const deck = <Deck count={questionsLeft} anchorRef={deckRef} />;

  if (isPreamble) {
    const preamble = quiz.preamble;
    return (
      <ScreenShell deck={deck}>
        <Rise index={0}>
          <View className="gap-[8px]">
            <ThemedText type="display">{preamble?.title ?? quiz.title}</ThemedText>
            {preamble?.subtitle ? (
              <ThemedText
                type="body"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {preamble.subtitle}
              </ThemedText>
            ) : null}
          </View>
        </Rise>
        <Rise index={1}>
          <View className="flex-row flex-wrap gap-[14px]">
            {preamble?.estimatedTime ? (
              <MetaChip
                icon="clock"
                muted={false}
                label={fill(quizCopy?.preambleTimeLabel ?? Copy.quiz.preambleTimeLabel, {
                  time: preamble.estimatedTime,
                })}
              />
            ) : null}
            <MetaChip
              icon="check"
              muted={false}
              label={quizCopy?.preambleNote ?? Copy.quiz.preambleNote}
            />
          </View>
        </Rise>
        {dimensions.length > 0 ? (
          <Rise index={2}>
            {/* The six things the quiz scores: static tokens, flat. */}
            <Card className="flex-row flex-wrap gap-y-[14px]">
              {dimensions.map((d) => (
                <View key={d.id} className="w-1/3 items-center gap-[6px]">
                  <DimensionToken dimensionId={d.id} size={44} />
                  <ThemedText className="text-center text-[14px] leading-[18px] font-gabarito-semi-bold">
                    {d.name}
                  </ThemedText>
                </View>
              ))}
            </Card>
          </Rise>
        ) : null}
      </ScreenShell>
    );
  }

  if (!question) return null;

  return (
    <ScreenShell deck={deck}>
      {round && dimension ? (
        <RoundPlate
          ref={plateRef}
          dimension={dimension}
          compact={compact}
          label={plateLabel(
            { done: doneName ?? null, name: dimension.name, summary: dimension.summary ?? "" },
            doneCopy,
          )}
          motion={motion}
        />
      ) : null}
      <QuestionCard
        deckRef={deckRef}
        // A hand of one (a content error, §6.9) has no peek and no pips.
        peek={round !== undefined && round.card < round.of - 1}
        pips={round ? { n: round.card + 1, of: round.of } : undefined}
        // The round's end throw only: the card applies it to `throw`, not `unthrow`.
        throwMs={lastOfRound ? Motion.table.round.throwMs : undefined}
      >
        <View className="gap-[4px]">
          <ThemedText
            ref={headingRef}
            type="heading"
            accessibilityRole="header"
            // The blind spot, first after round 6, says the round is done (§5).
            accessibilityLabel={
              !round && doneName !== undefined
                ? withDone(doneName, question.title, doneCopy)
                : undefined
            }
          >
            {question.title}
          </ThemedText>
          {question.subtext ? (
            <ThemedText
              type="caption"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {question.subtext}
            </ThemedText>
          ) : null}
        </View>
        <View className="gap-[8px]">
          <QuestionInput
            question={question}
            value={value}
            onChange={handleAnswer}
            numberPlaceholder={quizCopy?.numberPlaceholder ?? Copy.quiz.numberPlaceholder}
            // Shown only after a press that failed, never before the user has tried.
            error={question.type === "number" || question.type === "text" ? error : null}
          />
          {error && (question.type === "select_one" || question.type === "select_many") ? (
            <OptionsError message={error} />
          ) : null}
        </View>
      </QuestionCard>
    </ScreenShell>
  );
}
